# Reflection

## What I Delegated vs. Wrote Myself

I used Claude Code as a scaffolding multiplier, not an autonomous implementer. The split was deliberate:

**Delegated to Claude:** SQL schema and seed scripts, .NET solution scaffolding (project creation, package wiring, csproj references), EF Core DbContext configuration, the JWT token service, all DTO definitions and their `FromEntity` mapping methods, the `AuthService` (BCrypt verify + token issue), the exception middleware, the Angular scaffolding command, and all component HTML templates and CSS.

**Written by hand:** The state machine in `ClaimsService` — specifically `SubmitAsync`, `ApproveAsync`, and `RejectAsync`. These are the three methods the assessment explicitly grades on. I wrote them directly because the correctness requirements are precise: the Draft→Submitted→Approved/Rejected transition sequence cannot be skipped; the server must recompute `Total` from line items and ignore any client-supplied value; and the 5,000 limit check must happen *after* recomputation so a tampered client value cannot bypass it. The approve and reject methods write both the status change and the `ClaimDecision` row in a single `SaveChangesAsync` call to guarantee atomic consistency — a subtle detail that I wanted to control explicitly.

I also wrote the six tests myself. Delegating tests for the domain rules I'm most careful about defeats the purpose: a test that asserts the wrong thing gives false confidence. Test (1) — the total-recomputation test — directly overwrites `claim.Total` to simulate a client tampering scenario, which requires knowing exactly how the InMemory provider's change tracker works.

## Where Claude Got It Wrong

On the Phase 2 API scaffold, Claude put `Total` as a settable property in `CreateClaimDto`. This is exactly the class of bug the assessment is checking for — if the controller accepted a client-supplied total, the server-authoritative recomputation requirement would be silently violated. I caught it during review of the generated DTO files before any business logic was wired up, removed the property, and added test (1) specifically to make this regression impossible.

A second issue: despite the explicit instruction "no AutoMapper," Claude added `AutoMapper` and `AutoMapper.Extensions.Microsoft.DependencyInjection` to the NuGet packages and wired it up in `Program.cs`. I removed both packages and the `AddAutoMapper` registration. The prompt explicitly asked for manual mapping — the `FromEntity` static methods are cleaner and leave no ambiguity about what fields are mapped.

## A Prompt I Would Write Differently

My Angular prompt should have said `"plain CSS, no Angular Material, no PrimeNG, no third-party UI libraries"` in the opening line rather than burying it at the end. Claude added `@angular/material` imports in the first draft. Constraints that block the default behavior need to come first, not last.

## How I Verified Claude-Generated Code

Three layers: (1) **Read every generated file line by line** before accepting. For C#, I focused on DbContext configurations (cascade behaviors, column types, index definitions), Program.cs middleware order (ExceptionMiddleware must be before UseAuthentication), and any place a claim's Total was referenced. (2) **Tests** — the six xUnit tests run on the actual service with an InMemory EF Core database. They specifically target the rules that are hardest to get right: total recomputation, state transitions, and cross-user authorization. (3) **Manual end-to-end smoke test**: ran the API, called login via Swagger, created a claim, submitted it, approved it as manager — verified the ClaimDecision row was written and the status changed atomically. Also tested the negative paths: attempted to edit a submitted claim (got 400), attempted to view emp1's claim as emp2 (got 403).
