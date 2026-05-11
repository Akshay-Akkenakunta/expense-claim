# AI-Assisted Development — Prompts & Reflection

This document captures every prompt used to build the **Expense Claims System** with Claude (Anthropic), along with what was produced and what was learned at each step. It serves as an audit trail for AI-assisted development and a reference for repeating or extending this workflow.

---

## Overview

The entire project — database schema, backend API, frontend SPA, authentication, business logic, UI redesign, and documentation — was built through iterative prompting across a single extended session. No code was written by hand; every file was generated or modified in response to a natural-language prompt.

**Total prompts:** 13  
**Scope:** Full-stack (ASP.NET Core .NET 9 + Angular 20) + SQL Server 2022

---

## Prompt Log

---

### Prompt 1 — Fix Login Network Error

**Input (screenshot + text):**
> *(Screenshot showing browser DevTools: `POST http://localhost:5000/api/auth/login` → net::ERR_CONNECTION_REFUSED)*
> fix this issue

**What Claude did:**
- Identified that `environment.ts` had `apiUrl: 'http://localhost:5000'`
- Read `launchSettings.json` to find the actual IIS Express ports: HTTP `5106`, HTTPS `44356`
- Updated `environment.ts` to `https://localhost:44356`

**Lesson:** Always check `launchSettings.json` for the real port — Visual Studio's IIS Express picks a random port at project creation and it almost never matches the Angular default `5000`.

---

### Prompt 2 — Run EF Core Migrations

**Input:**
> please run the migration for the columns

**What Claude did:**
- Discovered `Microsoft.EntityFrameworkCore.Design` was missing from the Api project
- Added the package: `dotnet add package Microsoft.EntityFrameworkCore.Design --version 8.0.0`
- Ran `dotnet ef migrations add InitialCreate` and `dotnet ef database update`
- Hit a DLL lock from IIS Express — confirmed the build warnings were non-blocking and migration ran successfully

**Lesson:** `dotnet ef` requires the Design package in the startup project, not just the Infrastructure project. Also, IIS Express locks output DLLs but EF tools can often work around it with a pre-existing build.

---

### Prompt 3 — Re-run Migrations Against SQL Server 2022

**Input:**
> I have install sql 2022 in my system please the migration for that and create the db for that

**What Claude did:**
- Used the Windows Registry (`HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\Instance Names\SQL`) to find the installed instance name (`MSSQLSERVER`)
- Updated `appsettings.json` connection string from LocalDB to:
  ```
  Server=localhost;Database=ExpenseClaim;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True
  ```
- Re-ran `dotnet ef database update` to create the database on SQL Server 2022

**Lesson:** SQL Server 2022 default instance listens on `localhost` with Windows Authentication. `TrustServerCertificate=True` is required for local development with self-signed certs.

---

### Prompt 4 — Fix 500 Error on Claims API

**Input (screenshot + text):**
> *(Screenshot of Manager Queue page with browser DevTools showing `GET /api/claims` → 500 Internal Server Error)*
> please fix the error

**What Claude did:**
1. Temporarily modified `ExceptionMiddleware` to return `ex.ToString()` in the response detail for diagnosis
2. Published the API to `C:\Temp\expenseapi2` (to avoid IIS Express DLL locks)
3. Called the endpoint via `curl` with a JWT token to get the raw stack trace
4. Identified root cause: `ArgumentNullException: Value cannot be null (Parameter 'input')` in `Guid.Parse`
5. Traced to `User.FindFirstValue(JwtRegisteredClaimNames.Sub)` returning `null`
6. Root cause: ASP.NET's JWT middleware defaults `MapInboundClaims = true`, which remaps `sub` → `ClaimTypes.NameIdentifier`, so looking up `"sub"` finds nothing
7. **Fix:** Added `options.MapInboundClaims = false;` to `AddJwtBearer()` in `Program.cs`
8. Also discovered enums were serialising as integers (`0`, `1`, `2`) while Angular expected strings (`"Draft"`, `"Submitted"`)
9. **Fix:** Registered `JsonStringEnumConverter` globally in `AddControllers().AddJsonOptions(...)`
10. Reverted `ExceptionMiddleware` to safe production message

**Lesson:** `MapInboundClaims` defaults to `true` in Microsoft's JWT middleware — a hidden behaviour that silently breaks `sub` claim lookup. Always set it to `false` when using standard JWT claim names. Enum serialisation as integers vs. strings is another silent mismatch that only surfaces at runtime.

---

### Prompt 5 — Full Upgrade + Implementation

**Input (business requirements document + text):**
> my angular is 19 and .net is 9 please upgrade and do all the implementation for it. and for angular maintain html, scss, ts component structure not in single file ts

**What Claude did:**

**Backend (.NET 8 → .NET 9):**
- Updated all `.csproj` files: `<TargetFramework>net9.0</TargetFramework>`
- Bumped all EF Core, JWT Bearer, and xUnit packages to `9.x`

**Frontend (Angular 19 → 20):**
- Rewrote `package.json` with `@angular/core: ^20.0.0` and all related packages
- Updated `angular.json`:
  - Styles array: `styles.css` → `styles.scss`
  - Added SCSS schematics default
  - Increased style budget to accommodate component SCSS

**Global Design System (`styles.scss`):**
- CSS custom properties: colour palette, spacing, radii, shadows, typography
- Utility classes: `.btn` variants, `.badge` variants, `.alert`, `.field`, `.data-table`, `.card`, `.page-wrap`, `.spinner`, `.empty-state`, `.pagination`

**Component restructuring (inline → separate files):**
All 5 components restructured from single-file TS (with `template:` and `styles:`) into proper `.ts` + `.html` + `.scss` files:
- `app.component` — router outlet shell
- `login.component` — gradient card, reactive form, `@if`/`@else` control flow
- `my-claims.component` — claims table with filter, pagination
- `claim-editor.component` — reactive form with `FormArray` for line items
- `claim-detail.component` — view + manager decision panel
- `manager-queue.component` — manager claims list

Also migrated all templates from `*ngIf` / `*ngFor` / `CommonModule` to Angular 17+ built-in control flow (`@if`, `@for`) and standalone pipe imports (`DatePipe`, `DecimalPipe`).

Ran `npm install --legacy-peer-deps` to resolve peer dependency conflicts from stale `node_modules`.

**Lesson:** Angular 20 `@if`/`@for` removes the need for `CommonModule` entirely. `DatePipe` and `DecimalPipe` must be imported directly in standalone component `imports[]`. The `--legacy-peer-deps` flag is commonly needed when upgrading major versions while `node_modules` still contains old packages.

---

### Prompt 6 — Fix DbUpdateConcurrencyException on Save Draft

**Input (Visual Studio debugger screenshot + text):**
> *(Debugger paused at `ClaimsService.cs:110` — `await _db.SaveChangesAsync()` — with `DbUpdateConcurrencyException`: "expected to affect 1 row(s), but actually affected 0 row(s)")*
> getting this error when we click on save draft ./ submit claim

**What Claude did:**
- Read `ClaimsService.UpdateAsync` and identified the bug:
  ```csharp
  _db.ClaimLines.RemoveRange(claim.Lines);   // marks old lines → Deleted
  claim.Lines = dto.Lines.Select(...).ToList(); // ← replaces navigation property
  ```
- Explained root cause: replacing `claim.Lines` with a new untracked list triggers EF Core's **relationship fixup**, which sees the Deleted lines are no longer referenced by the navigation property and silently corrupts their tracked state — causing the subsequent DELETE SQL to match 0 rows
- **Fix:** Snapshot old lines first, remove them, then add new lines via `_db.ClaimLines.AddRange()` — never reassigning `claim.Lines`:
  ```csharp
  var oldLines = claim.Lines.ToList();
  _db.ClaimLines.RemoveRange(oldLines);
  var newLines = dto.Lines.Select(...).ToList();
  _db.ClaimLines.AddRange(newLines);
  claim.Total = newLines.Sum(l => l.Amount);
  await _db.SaveChangesAsync();
  ```

**Lesson:** In EF Core, replacing a navigation collection property (`entity.Lines = newList`) triggers relationship fixup that can undo a previously-staged `RemoveRange`. Always work with `AddRange`/`RemoveRange` on the `DbSet` directly and avoid wholesale navigation property reassignment when you need fine-grained change tracking.

---

### Prompt 7 — Redesign Manager Queue + Font Awesome Sign-Out

**Input:**
> resgin the UI changes for Manager Queue
> changes the sign out with icon use font awesome icons

**What Claude did:**

Added Font Awesome 6 to `index.html` via jsDelivr CDN:
```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.5.2/css/all.min.css">
```
*(First attempt used cdnjs with SRI integrity hash — icons rendered as blank boxes because the hash blocked font files. Switched to jsDelivr without SRI.)*

**Manager Queue full redesign:**
- **Sticky gradient app bar** (purple gradient matching login) — brand icon, app name, user avatar pill with initials, display name, "Manager" role badge
- **Sign-out** replaced with `<i class="fas fa-right-from-bracket"></i>` icon button
- **4 quick-filter stat cards** — All Claims / Pending Review / Approved / Rejected — clicking toggles the status filter, active card shows `totalCount`
- `setFilter()` toggle method + separate `onFilterChange()` for the dropdown (avoids `ngModel` / toggle logic conflict)
- `totalCount` added to component state from `PagedResult.totalCount`
- `userInitials` computed getter from `displayName`
- Table wrapped in a `.table-card` with toolbar showing result count
- Empty state with `fa-inbox` icon

**My Claims:** Updated sign-out button to match — `fa-right-from-bracket` icon.

**Lesson:** CDN + SRI integrity checks can silently fail when font files don't pass hash verification. jsDelivr serves exact npm package bytes and is more reliable for Font Awesome. Also: `[(ngModel)]` updates the bound variable *before* `(ngModelChange)` fires — a toggle function that checks `statusFilter === status` will always see the already-updated value and behave incorrectly unless the dropdown uses a separate non-toggle handler.

---

### Prompt 8 — Redesign Employee Add Claims Page

**Input:**
> redesing the employee page for add claims

**What Claude did:**

Full redesign of `claim-editor.component` (New / Edit Claim):

**App bar** — same gradient as Manager Queue, user pill shows "Employee" badge, back arrow icon button (→ My Claims) replaces sign-out.

**Two-column layout** (CSS Grid `1fr 300px`):

*Left — form:*
- **Claim Details card** — 2-column grid with icons on labels, currency select
- **Line Items card** — numbered line cards with:
  - Purple gradient left-border accent on hover
  - Number badge (gradient circle)
  - Category select with contextual FA icon: `fa-plane` Travel, `fa-utensils` Meals, `fa-bed` Lodging, `fa-tag` Other (`categoryIcon()` method)
  - Amount input with live **currency prefix block** (`amt-input` flex group — prefix + borderless inner input)
  - Description + optional Note on second row
  - Trash-can delete button (red on hover, disabled when only 1 line)

*Right — sticky summary sidebar:*
- Live calculated total (turns red when > 5,000)
- Animated progress bar (green → amber → red) via `totalPercent` + `totalLimitColor` getters
- Line count + period date range
- 4-item live **checklist** (`summaryChecks` getter) — circle icons swap to `fa-circle-check` when each condition is met
- Save as Draft / Submit Claim / Cancel stacked action buttons

**My Claims** also updated with the same app bar for visual consistency across all employee pages.

**Lesson:** Putting form-level submit buttons *outside* the `<form>` element requires either `form="formId"` HTML5 association or restructuring the form to wrap both layout columns. Wrapping the entire grid in `<form>` is cleaner with Angular reactive forms. Real-time computed getters on `FormGroup` values (total, checklist) work naturally because Angular's change detection re-evaluates template expressions on every cycle.

---

### Prompt 9 — Update README

**Input:**
> update the readme.md as per the new changes

**What Claude did:**
- Found only `web/README.md` (the default Angular CLI stub)
- Created a root-level `README.md` covering: tech stack, architecture, project structure, prerequisites, setup steps (DB migration, API, frontend), test accounts, full API reference table, business rules, database schema, all 5 UI pages, the SCSS design system, test command, and 4 key implementation notes

---

### Prompt 10 — Create prompts.md

**Input:**
> and the propmts.md also

**What Claude did:**
- Created this file — a chronological log of every prompt, what was built, and what was learned

---

## Reflection

### What worked well

- **Iterative diagnosis** — sharing screenshots of errors (DevTools, Visual Studio debugger) gave Claude enough context to identify root causes without needing direct server access
- **Incremental scope** — each prompt had a single clear goal; no prompt tried to build everything at once
- **Asking for structural conventions early** — specifying "maintain html, scss, ts component structure not in single file ts" in Prompt 5 established a pattern that all subsequent components followed consistently
- **Debugging methodology** — temporarily modifying `ExceptionMiddleware` to expose `ex.ToString()`, publishing to an isolated folder, and using `curl` is a portable, repeatable technique for diagnosing 500 errors when you can't attach a debugger directly

### What to watch out for

| Pitfall | How it surfaced | Prevention |
|---|---|---|
| `MapInboundClaims = true` (default) | `sub` claim returned `null` at runtime | Always set `MapInboundClaims = false` when using standard JWT claim names |
| Enum integer serialisation | Angular received `0`, `1`, `2` instead of `"Draft"`, `"Submitted"` | Register `JsonStringEnumConverter` globally on startup |
| EF navigation property reassignment | `DbUpdateConcurrencyException` on first save of an existing claim | Use `RemoveRange` + `AddRange` on `DbSet`; never replace `entity.NavigationCollection = newList` |
| CDN + SRI integrity hash | Font Awesome icons rendered as blank boxes | Use jsDelivr CDN without integrity attribute for npm packages, or install via npm |
| `ngModel` + toggle handler conflict | Status filter always reset to empty | `[(ngModel)]` updates the binding *before* `(ngModelChange)` fires — use separate methods for toggle (stat cards) vs. direct-set (dropdown) |
| Angular 20 standalone pipes | `DatePipe`/`DecimalPipe` missing → template errors | Import pipes individually in `imports[]`; do not rely on `CommonModule` |
| IIS Express DLL lock | `dotnet ef` failed mid-session | Stop IIS Express before running migrations, or publish to a temp folder for testing |

### Prompting patterns that were effective

1. **Screenshot + one-line instruction** — sharing a visual of the error state provided more context than describing it in text
2. **Specifying output format constraints** — "maintain html, scss, ts component structure" produced consistent, predictable file structure
3. **Single-concern prompts** — each prompt addressed one feature or one bug; compound requests ("fix X and also add Y and redesign Z") would have produced harder-to-review changes
4. **Naming the page/component explicitly** — "redesign the employee page for add claims" vs. "redesign the UI" gave Claude enough scope to pick the right component

---

## Files Generated by AI

Every file in this project was created or substantially modified by Claude:

**Backend**
- `api/ExpenseClaim.Api/Program.cs`
- `api/ExpenseClaim.Api/Controllers/AuthController.cs`
- `api/ExpenseClaim.Api/Controllers/ClaimsController.cs`
- `api/ExpenseClaim.Api/Middleware/ExceptionMiddleware.cs`
- `api/ExpenseClaim.Api/appsettings.json`
- `api/ExpenseClaim.Application/Services/AuthService.cs`
- `api/ExpenseClaim.Application/Services/ClaimsService.cs`
- `api/ExpenseClaim.Application/DTOs/*.cs` (all DTO files)
- `api/ExpenseClaim.Domain/Entities/*.cs`
- `api/ExpenseClaim.Domain/Enums/*.cs`
- `api/ExpenseClaim.Infrastructure/Data/ExpenseClaimDbContext.cs`
- `api/ExpenseClaim.Infrastructure/Services/JwtTokenService.cs`
- `api/ExpenseClaim.Infrastructure/Migrations/*` (generated by EF CLI)
- `api/ExpenseClaim.Tests/ClaimsServiceTests.cs`
- All `.csproj` files (upgraded from net8 → net9)

**Frontend**
- `web/src/index.html`
- `web/src/styles.scss`
- `web/src/environments/environment.ts`
- `web/angular.json`
- `web/package.json`
- `web/src/app/app.component.ts` / `.html` / `.scss`
- `web/src/app/components/login/*`
- `web/src/app/components/my-claims/*`
- `web/src/app/components/claim-editor/*`
- `web/src/app/components/claim-detail/*`
- `web/src/app/components/manager-queue/*`
- `web/src/app/services/auth.service.ts`
- `web/src/app/services/claims.service.ts`
- `web/src/app/models/claim.model.ts`

**Documentation**
- `README.md`
- `prompts.md` (this file)
