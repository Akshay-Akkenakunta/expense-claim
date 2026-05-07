# Claude Code Prompt Log

Chronological log of meaningful prompts. Format: **[Phase] Prompt summary** → outcome + 1-line note.

---

## Phase 1 — Database Schema

**Prompt:** Create db/create.sql and db/seed.sql for an Expense Claim module. SQL Server. Schema: Users (Id, Email, PasswordHash, Role, DisplayName), Claims (Id, OwnerUserId FK, Title, PeriodFrom, PeriodTo, Currency, Status, Total decimal(18,2), timestamps), ClaimLines (Id, ClaimId FK CASCADE, LineDate, Category, Amount decimal(18,2), Description, Note nullable), ClaimDecisions (Id, ClaimId FK NO CASCADE, DecidedByUserId FK, Decision, Comment, DecidedAt). Add indexes: IX_Claims_Status_UpdatedAt (Status, UpdatedAt DESC) for manager queue, IX_Claims_OwnerUserId for employee lookups. Seed: 1 manager + 2 employees with fixed GUIDs and bcrypt hash for "Passw0rd!". 4 sample claims spanning all statuses.

**Outcome:** Accepted with one edit. Claude initially added ON DELETE CASCADE to ClaimDecisions. I removed it — ClaimDecisions must preserve history even if a claim were ever deleted. Kept CASCADE on ClaimLines only.

---

## Phase 2 — API Scaffold

**Prompt:** Create an ASP.NET Core Web API (.NET 8) at /api with a layered solution: ExpenseClaim.Api (Controllers, Middleware, Program.cs), ExpenseClaim.Application (Services, DTOs), ExpenseClaim.Domain (Entities, Enums), ExpenseClaim.Infrastructure (DbContext, JwtTokenService), ExpenseClaim.Tests (xUnit). Setup EF Core with SQL Server mapped to the schema from db/create.sql (entity-first, no migrations). JWT bearer auth with Employee and Manager roles. FluentValidation. Swagger with JWT auth button. Global exception middleware returning RFC 7807 ProblemDetails for ValidationException→400, UnauthorizedAccessException→403, KeyNotFoundException→404, Exception→500. Manual DTO mapping (no AutoMapper). Scaffold endpoint signatures with [Authorize] attributes but return NotImplemented from bodies.

**Outcome:** Accepted with two edits. (1) Claude added a `Total` property to `CreateClaimDto` as a settable field — I deleted it immediately. The server must never accept a client-supplied total. (2) Claude added AutoMapper despite the explicit instruction. Removed it and kept the manual `FromEntity` static methods I specified.

---

## Phase 3 — Domain Logic

**Prompt:** In ExpenseClaim.Application/Services/ClaimsService.cs, I've already written SubmitAsync, ApproveAsync, and RejectAsync. Now implement: CreateAsync (create Draft, recompute Total server-side from lines, validate title/period/lines/amounts), UpdateAsync (Draft only + ownership check, delete-then-insert lines in same transaction, recompute Total), GetByIdAsync (Employee sees own only — throw UnauthorizedAccessException not KeyNotFoundException for cross-user access), ListAsync (paged, Employee sees own, Manager sees non-draft, default sort UpdatedAt desc). Use the same patterns as my existing methods. DO NOT change SubmitAsync/ApproveAsync/RejectAsync.

**Outcome:** Accepted with one review edit. Verified that UpdateAsync called `_db.ClaimLines.RemoveRange(claim.Lines)` and then added new lines before a single `SaveChangesAsync` — correct. Added a null guard on `dto.Lines` Claude had missed.

---

## Phase 4 — Tests

**Prompt:** In ExpenseClaim.Tests, write 6 xUnit tests using EF Core InMemory provider: (1) SubmitAsync_RecomputesTotalIgnoringClient — create claim with lines summing to 200, overwrite Total to 999 directly, assert server resets to 200 after submit. (2) SubmitAsync_RejectsWhenTotalExceeds5000. (3) SubmitAsync_RejectsNonDraft — already submitted, expect ValidationException, status unchanged. (4) ApproveAsync_RecordsDecisionAtomically — approve submitted claim, assert Status=Approved AND ClaimDecision row exists with manager ID. (5) RejectAsync_RequiresComment — null/empty/whitespace all throw. (6) GetByIdAsync_BlocksCrossUserAccess — emp2 cannot read emp1's claim. Use a per-test in-memory DB seeded with 3 users. Under 20 lines each.

**Outcome:** Accepted. All 6 tests passed on first run. Minor note: I manually checked test (3) asserts the status stays Submitted after the second submit attempt throws — important because if the service threw before saving, status should be unchanged. Verified this is what the test checks.

---

## Phase 5 — Angular App

**Prompt:** Create an Angular 17+ app at /web with standalone components and strict TypeScript. Routes: /login (anonymous), /my-claims (employeeGuard), /claims/new (employeeGuard), /claims/:id/edit (employeeGuard), /claims/:id (authGuard, role-aware), /manager (managerGuard). Auth: token stored in sessionStorage (NOT localStorage), HTTP interceptor attaches Bearer and handles 401 redirects. Two guards: employeeGuard, managerGuard. AuthService uses signal() for currentUser. ClaimsService uses BehaviorSubject for claims list. Reactive Forms with FormArray for line items (add/remove, per-line validation). Loading states on all async calls. Error banners from ProblemDetails.detail. Plain CSS — no Angular Material, no PrimeNG. Environment: apiUrl = 'http://localhost:5000'. Token must be in sessionStorage.

**Outcome:** Accepted with two edits. (1) The generated AuthService used localStorage — changed to sessionStorage immediately. (2) The ClaimEditorComponent did not disable the Submit Claim button when calculatedTotal > 5000 — added client-side guard (server enforces the limit too, but UX should signal the error early).
