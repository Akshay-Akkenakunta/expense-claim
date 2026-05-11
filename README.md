# Expense Claims System

A full-stack expense claim management application built with **ASP.NET Core (.NET 9)** and **Angular 20**. Employees submit expense claims with line items; managers review, approve, or reject them.

---

## Tech Stack

| Layer | Technology |
|---|---|
| API Framework | ASP.NET Core 9 Web API |
| ORM | Entity Framework Core 9 (Code-First) |
| Database | SQL Server 2022 |
| Authentication | JWT Bearer (`MapInboundClaims = false`) |
| Validation | FluentValidation + manual guards |
| Tests | xUnit + EF Core InMemory |
| Frontend | Angular 20 (standalone components) |
| Styling | SCSS + CSS custom properties design system |
| Icons | Font Awesome 6 (CDN) |
| Forms | Angular Reactive Forms + FormArray |
| HTTP | Angular HttpClient + JWT interceptor |

---

## Architecture

The backend follows **Clean Architecture** with four layers:

```
ExpenseClaim.Domain          — Entities, Enums (no external dependencies)
ExpenseClaim.Application     — Services, DTOs, Interfaces
ExpenseClaim.Infrastructure  — EF Core DbContext, Migrations, JwtTokenService
ExpenseClaim.Api             — Controllers, Middleware, Program.cs
ExpenseClaim.Tests           — xUnit tests (InMemory DB)
```

The Angular frontend uses **standalone components** — no `NgModule` required. Each component is self-contained with its own `.ts` / `.html` / `.scss` files.

---

## Project Structure

```
expense-claim/
├── api/
│   ├── ExpenseClaim.Api/
│   │   ├── Controllers/
│   │   │   ├── AuthController.cs
│   │   │   └── ClaimsController.cs
│   │   ├── Middleware/
│   │   │   └── ExceptionMiddleware.cs
│   │   ├── appsettings.json
│   │   └── Program.cs
│   ├── ExpenseClaim.Application/
│   │   ├── DTOs/
│   │   └── Services/
│   │       ├── AuthService.cs
│   │       └── ClaimsService.cs
│   ├── ExpenseClaim.Domain/
│   │   ├── Entities/
│   │   │   ├── Claim.cs
│   │   │   ├── ClaimDecision.cs
│   │   │   ├── ClaimLine.cs
│   │   │   └── User.cs
│   │   └── Enums/
│   │       ├── ClaimStatus.cs
│   │       ├── ExpenseCategory.cs
│   │       └── UserRole.cs
│   ├── ExpenseClaim.Infrastructure/
│   │   ├── Data/
│   │   │   └── ExpenseClaimDbContext.cs
│   │   ├── Migrations/
│   │   └── Services/
│   │       └── JwtTokenService.cs
│   └── ExpenseClaim.Tests/
│       └── ClaimsServiceTests.cs
│
└── web/
    └── src/
        └── app/
            ├── components/
            │   ├── login/
            │   ├── my-claims/
            │   ├── claim-editor/
            │   ├── claim-detail/
            │   └── manager-queue/
            ├── guards/
            ├── interceptors/
            ├── models/
            │   └── claim.model.ts
            ├── services/
            │   ├── auth.service.ts
            │   └── claims.service.ts
            └── styles.scss          ← global design tokens + utilities
```

---

## Prerequisites

| Requirement | Version |
|---|---|
| .NET SDK | 9.0+ |
| SQL Server | 2022 (default instance `MSSQLSERVER`) |
| Node.js | 20+ |
| Angular CLI | 20 (`npm install -g @angular/cli`) |

---

## Getting Started

### 1. Database

Create the database and apply migrations from the `api/` directory:

```bash
cd api
dotnet ef database update --project ExpenseClaim.Infrastructure --startup-project ExpenseClaim.Api
```

Connection string (edit `api/ExpenseClaim.Api/appsettings.json` if needed):

```json
"DefaultConnection": "Server=localhost;Database=ExpenseClaim;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True"
```

Seed the test users by running this script against the `ExpenseClaim` database:

```sql
-- Password hashing is handled externally; insert hashed values here.
-- See seed data script for BCrypt hashes.
INSERT INTO Users (Id, Email, PasswordHash, Role, DisplayName) VALUES
  ('11111111-1111-1111-1111-111111111111', 'bob.employee@example.com',   '<hash>', 'Employee', 'Bob Employee'),
  ('22222222-2222-2222-2222-222222222222', 'alice.manager@example.com',  '<hash>', 'Manager',  'Alice Manager'),
  ('33333333-3333-3333-3333-333333333333', 'carol.employee@example.com', '<hash>', 'Employee', 'Carol Employee');
```

### 2. API

Open the solution in Visual Studio and run with **IIS Express**, or from the command line:

```bash
cd api/ExpenseClaim.Api
dotnet run
```

Default ports (from `launchSettings.json`):

| Profile | URL |
|---|---|
| IIS Express HTTP | `http://localhost:5106` |
| IIS Express HTTPS | `https://localhost:44356` |
| Kestrel | `https://localhost:7xxx` |

Swagger UI is available at `/swagger` in development.

> **JWT config** — `appsettings.json` ships with a development-only key. Replace `Jwt:Key` with a strong secret before any non-local deployment.

### 3. Frontend

```bash
cd web
npm install --legacy-peer-deps
npm start          # ng serve → http://localhost:4200
```

The API URL is configured in `web/src/environments/environment.ts`:

```typescript
export const environment = {
  production: false,
  apiUrl: 'https://localhost:44356'
};
```

Update `apiUrl` to match whichever API port you are using.

---

## Test Accounts

| Role | Email | Notes |
|---|---|---|
| Employee | `bob.employee@example.com` | Can create, edit, and submit claims |
| Employee | `carol.employee@example.com` | Secondary employee account |
| Manager | `alice.manager@example.com` | Can view all non-draft claims, approve/reject |

---

## API Reference

### Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | Returns JWT + user info |

**Request body:**
```json
{ "email": "bob.employee@example.com", "password": "Password123!" }
```

**Response:**
```json
{
  "token": "<jwt>",
  "email": "bob.employee@example.com",
  "role": "Employee",
  "displayName": "Bob Employee",
  "userId": "11111111-..."
}
```

### Claims

All endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Role | Description |
|---|---|---|---|
| `GET` | `/api/claims` | Any | Paginated list — employees see own, managers see all non-draft |
| `GET` | `/api/claims/{id}` | Any | Single claim with lines and decision history |
| `POST` | `/api/claims` | Employee | Create a draft claim |
| `PUT` | `/api/claims/{id}` | Employee | Update a draft claim (replaces line items) |
| `POST` | `/api/claims/{id}/submit` | Employee | Transition Draft → Submitted |
| `POST` | `/api/claims/{id}/approve` | Manager | Transition Submitted → Approved |
| `POST` | `/api/claims/{id}/reject` | Manager | Transition Submitted → Rejected (comment required) |

**Query parameters for `GET /api/claims`:**

| Param | Type | Description |
|---|---|---|
| `status` | string | Filter by `Draft`, `Submitted`, `Approved`, `Rejected` |
| `page` | int | Page number (default: 1) |
| `pageSize` | int | Items per page (default: 20) |
| `fromDate` | date | Filter claims where `PeriodFrom >= fromDate` |
| `toDate` | date | Filter claims where `PeriodTo <= toDate` |

---

## Business Rules

| Rule | Detail |
|---|---|
| Claim total limit | Total of all line item amounts must not exceed **5,000** to submit |
| State machine | `Draft → Submitted → Approved / Rejected` — no backwards transitions |
| Ownership | Employees can only edit/submit their own claims |
| Manager visibility | Managers see all claims **except** Draft status |
| Total computation | Server always recomputes `Total` from line items — client value is ignored |
| Category values | `Travel`, `Meals`, `Lodging`, `Other` |
| Currencies | `USD`, `EUR`, `GBP`, `INR` |

---

## Database Schema

```
Users
  Id (PK), Email (unique), PasswordHash, Role, DisplayName

Claims
  Id (PK), OwnerUserId (FK→Users), Title, PeriodFrom, PeriodTo,
  Currency, Status, Total, CreatedAt, UpdatedAt

ClaimLines
  Id (PK), ClaimId (FK→Claims, CASCADE), LineDate, Category,
  Description, Amount, Note

ClaimDecisions
  Id (PK), ClaimId (FK→Claims), DecidedByUserId (FK→Users),
  Decision, Comment, DecidedAt
```

Indexes: `IX_Claims_Status_UpdatedAt`, `IX_Claims_OwnerUserId`, `IX_Users_Email`

---

## UI Pages

### Login
Purple gradient full-page card. Email + password reactive form. On success, redirects to `/manager` (Manager role) or `/my-claims` (Employee role). Error banner shown on invalid credentials.

### My Claims — Employee
- Sticky gradient **app bar** with brand logo, user avatar pill (initials + "Employee" badge), sign-out icon (`fa-right-from-bracket`)
- Status filter dropdown
- Claims list in a table card — View / Edit action links with Font Awesome icons
- Empty state with quick "New Claim" CTA
- Pagination controls

### New / Edit Claim — Employee
Two-column layout:

**Left — form:**
- **Claim Details card** — title, period from/to (date pickers), currency select with icon prefix
- **Line Items card** — numbered line cards with:
  - Category select with contextual icon (✈ Travel, 🍴 Meals, 🛏 Lodging, 🏷 Other)
  - Amount input with live currency prefix block (`USD | 0.00`)
  - Description and optional Note fields
  - Trash-can remove button (hover → red, disabled when only 1 line remains)

**Right — sticky Summary Sidebar:**
- Live calculated total (turns red when > 5,000 limit)
- Animated progress bar (green → amber → red as the limit is approached)
- Line count + period date range
- 4-item live checklist (title filled / period set / lines added / valid amounts)
- **Save as Draft** and **Submit Claim** buttons; Cancel link

### Claim Detail
- Back navigation (→ My Claims for employees, → Manager Queue for managers)
- Claim header: title, owner, period, status badge, total amount
- Line items table
- Decision history timeline (approve/reject cards with colour coding)
- **Manager approve/reject panel** (visible only when `status === 'Submitted'` and current user is Manager) — textarea for comment, Approve / Reject buttons

### Manager Queue
- Sticky gradient **app bar** — brand, user pill (initials + "Manager" badge), sign-out icon
- **4 quick-filter stat cards** — All Claims / Pending Review / Approved / Rejected. Clicking a card toggles the status filter; the active card displays `totalCount`
- Table toolbar — status dropdown + result count
- Claims table with file-line icon per row, clickable rows → Claim Detail
- Empty state with inbox icon

---

## Design System

Global design tokens and utility classes live in `web/src/styles.scss`.

**CSS custom properties:**

```scss
--color-primary, --color-success, --color-danger
--bg-page, --bg-card, --bg-table-head
--border, --border-input
--text-primary, --text-secondary, --text-muted
--radius-sm / md / lg / pill
--shadow-card, --shadow-sm
```

**Global utility classes:**

| Class | Usage |
|---|---|
| `.btn`, `.btn-primary`, `.btn-success`, `.btn-danger`, `.btn-outline`, `.btn-ghost` | Buttons |
| `.badge`, `.badge-draft`, `.badge-submitted`, `.badge-approved`, `.badge-rejected` | Status pills |
| `.alert`, `.alert-error`, `.alert-success` | Banner messages |
| `.field`, `.field-error` | Form field wrapper + inline error |
| `.data-table` | Shared table with header, hover row, tfoot styles |
| `.card` | White bordered card with shadow |
| `.page-wrap` | Max-width centred page container |
| `.spinner-wrap`, `.spinner` | Loading indicator |
| `.empty-state` | Centred empty-page message |
| `.pagination` | Prev / page info / Next row |

Icons use **Font Awesome 6 Free** loaded via jsDelivr CDN (`index.html`).

---

## Running Tests

```bash
cd api
dotnet test
```

Tests use the **EF Core InMemory** provider and cover `ClaimsService` — create, update, submit, approve, reject, and list operations.

---

## Key Implementation Notes

- **`MapInboundClaims = false`** must be set on `AddJwtBearer` so that `sub` is not remapped to `ClaimTypes.NameIdentifier` by ASP.NET middleware. Without this, `User.FindFirstValue(JwtRegisteredClaimNames.Sub)` returns `null`.
- **`JsonStringEnumConverter`** is registered globally so enums serialise as `"Draft"` / `"Submitted"` etc., matching Angular's string union types.
- **UpdateAsync line-item replacement** snapshots the old `ClaimLine` list before calling `RemoveRange`, then adds new lines via `AddRange` — **without** reassigning `claim.Lines`. Replacing the navigation property triggers EF relationship fixup which corrupts the Deleted state and causes a `DbUpdateConcurrencyException`.
- **Angular standalone components** import `DatePipe` and `DecimalPipe` directly instead of `CommonModule`. Template control flow uses Angular 17+ built-in `@if` / `@for` / `@empty` syntax.
- **CORS** is locked to `http://localhost:4200` in development (`Program.cs`). Update `WithOrigins` for any other environment.
