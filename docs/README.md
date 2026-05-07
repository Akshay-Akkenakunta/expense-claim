# Expense Claim Module

## Stack
- **API:** ASP.NET Core (.NET 8), EF Core 8, SQL Server, JWT bearer auth, FluentValidation, Swagger
- **Web:** Angular 19 standalone components, Reactive Forms, plain CSS
- **DB:** SQL Server with raw SQL scripts in /db

---

## 1. Database Setup

Requires SQL Server (LocalDB, SQL Server Express, or Docker).

```bash
# Using sqlcmd (LocalDB)
sqlcmd -S "(localdb)\mssqllocaldb" -i db/create.sql
sqlcmd -S "(localdb)\mssqllocaldb" -d ExpenseClaim -i db/seed.sql
```

Using Docker:
```bash
docker run -e "ACCEPT_EULA=Y" -e "SA_PASSWORD=Passw0rd!" -p 1433:1433 -d mcr.microsoft.com/mssql/server:2022-latest
# then update the connection string to: Server=localhost;Database=ExpenseClaim;User Id=sa;Password=Passw0rd!;TrustServerCertificate=True
sqlcmd -S localhost -U sa -P Passw0rd! -i db/create.sql
sqlcmd -S localhost -U sa -P Passw0rd! -d ExpenseClaim -i db/seed.sql
```

### Seed Users (password: `Passw0rd!`)
| Email | Role |
|-------|------|
| manager@test.com | Manager |
| emp1@test.com | Employee |
| emp2@test.com | Employee |

---

## 2. API Setup

```bash
cd api/ExpenseClaim.Api
# Edit appsettings.json to update connection string if not using LocalDB
dotnet run
```

Swagger UI: http://localhost:5000/swagger

**JWT config** (appsettings.json):
- `Jwt:Key` — HS256 signing key (change in production)
- `Jwt:Issuer` — ExpenseClaim
- `Jwt:Audience` — ExpenseClaimUsers
- `Jwt:ExpiryMinutes` — 60

**Authentication flow:** POST `/api/auth/login` with `{ "email": "...", "password": "..." }` → returns JWT → paste as `Bearer <token>` in Swagger's Authorize dialog.

---

## 3. Angular App

```bash
cd web
npm install
ng serve
```

App runs at: http://localhost:4200  
Expects API at: http://localhost:5000 (configured in `src/environments/environment.ts`)

---

## 4. Running Tests

```bash
cd api
dotnet test ExpenseClaim.Tests/ExpenseClaim.Tests.csproj --verbosity normal
```

6 tests covering: total recomputation, state transitions (Draft→Submitted→Approved/Rejected), authorization (employee cannot view another's claim), comment requirement on rejection, atomic decision recording.

---

## 5. Assumptions

- **JWT signing key** is hardcoded in appsettings.json. In production this would come from a secrets store.
- **No password reset flow** — seed users only.
- **Currency** is stored per-claim but not validated against an FX service. The 5,000 limit is per-claim in the claim's own currency.
- **Manager queue** shows all non-draft claims globally. In a real system this would route by org hierarchy.
- **No soft delete** — deleting a claim is not exposed. ClaimDecisions are preserved even if a claim were deleted (no CASCADE on that FK).

## 6. If I Had More Time

- Receipt upload per line item (local disk storage abstraction)
- Soft delete + audit columns (CreatedBy, UpdatedBy, DeletedAt)
- CSV export of the manager queue
- Dashboard tile for manager (pending count + total)
- Better UX: toast notifications instead of inline banners
- Refresh token flow

## Hours Spent

~10 hours focused work over one day.
