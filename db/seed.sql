USE ExpenseClaim;
GO

-- ============================================================
-- Users (password hash = bcrypt of "Passw0rd!" with cost 11)
-- ============================================================
INSERT INTO Users (Id, Email, PasswordHash, Role, DisplayName) VALUES
('11111111-1111-1111-1111-111111111111', 'manager@test.com',
 '$2a$11$rBnNHL9d3ElFSrnX5JKrqeQkjBJp3I3X6WVJqp7FxcMJFaUJfKDXm', 'Manager', 'Alice Manager'),

('22222222-2222-2222-2222-222222222222', 'emp1@test.com',
 '$2a$11$rBnNHL9d3ElFSrnX5JKrqeQkjBJp3I3X6WVJqp7FxcMJFaUJfKDXm', 'Employee', 'Bob Employee'),

('33333333-3333-3333-3333-333333333333', 'emp2@test.com',
 '$2a$11$rBnNHL9d3ElFSrnX5JKrqeQkjBJp3I3X6WVJqp7FxcMJFaUJfKDXm', 'Employee', 'Carol Employee');
GO

-- ============================================================
-- Claim 1: Draft — emp1
-- ============================================================
INSERT INTO Claims (Id, OwnerUserId, Title, PeriodFrom, PeriodTo, Currency, Status, Total, CreatedAt, UpdatedAt) VALUES
('AAAA0001-0000-0000-0000-000000000001',
 '22222222-2222-2222-2222-222222222222',
 'Q2 Travel Expenses', '2026-04-01', '2026-04-30', 'USD', 'Draft',
 487.50, GETUTCDATE(), GETUTCDATE());

INSERT INTO ClaimLines (Id, ClaimId, LineDate, Category, Description, Amount, Note) VALUES
('BBBB0001-0000-0000-0000-000000000001',
 'AAAA0001-0000-0000-0000-000000000001',
 '2026-04-03', 'Travel', 'Train ticket to client site', 225.00, 'Round trip'),

('BBBB0001-0000-0000-0000-000000000002',
 'AAAA0001-0000-0000-0000-000000000001',
 '2026-04-03', 'Meals', 'Team lunch with client', 87.50, NULL),

('BBBB0001-0000-0000-0000-000000000003',
 'AAAA0001-0000-0000-0000-000000000001',
 '2026-04-04', 'Other', 'Conference registration fee', 175.00, 'Annual developer conference');
GO

-- ============================================================
-- Claim 2: Submitted — emp1
-- ============================================================
INSERT INTO Claims (Id, OwnerUserId, Title, PeriodFrom, PeriodTo, Currency, Status, Total, CreatedAt, UpdatedAt) VALUES
('AAAA0002-0000-0000-0000-000000000002',
 '22222222-2222-2222-2222-222222222222',
 'March Equipment Purchase', '2026-03-01', '2026-03-31', 'USD', 'Submitted',
 349.99, DATEADD(day, -10, GETUTCDATE()), DATEADD(day, -2, GETUTCDATE()));

INSERT INTO ClaimLines (Id, ClaimId, LineDate, Category, Description, Amount, Note) VALUES
('BBBB0002-0000-0000-0000-000000000001',
 'AAAA0002-0000-0000-0000-000000000002',
 '2026-03-12', 'Other', 'USB-C hub for laptop', 59.99, 'Required for external monitors'),

('BBBB0002-0000-0000-0000-000000000002',
 'AAAA0002-0000-0000-0000-000000000002',
 '2026-03-15', 'Other', 'Ergonomic keyboard', 149.00, NULL),

('BBBB0002-0000-0000-0000-000000000003',
 'AAAA0002-0000-0000-0000-000000000002',
 '2026-03-20', 'Other', 'Monitor stand', 141.00, 'Adjustable height stand');
GO

-- ============================================================
-- Claim 3: Approved — emp1 (with decision)
-- ============================================================
INSERT INTO Claims (Id, OwnerUserId, Title, PeriodFrom, PeriodTo, Currency, Status, Total, CreatedAt, UpdatedAt) VALUES
('AAAA0003-0000-0000-0000-000000000003',
 '22222222-2222-2222-2222-222222222222',
 'February Client Visit', '2026-02-10', '2026-02-12', 'USD', 'Approved',
 612.00, DATEADD(day, -30, GETUTCDATE()), DATEADD(day, -20, GETUTCDATE()));

INSERT INTO ClaimLines (Id, ClaimId, LineDate, Category, Description, Amount, Note) VALUES
('BBBB0003-0000-0000-0000-000000000001',
 'AAAA0003-0000-0000-0000-000000000003',
 '2026-02-10', 'Travel', 'Flight to NYC', 340.00, 'Economy class'),

('BBBB0003-0000-0000-0000-000000000002',
 'AAAA0003-0000-0000-0000-000000000003',
 '2026-02-10', 'Lodging', 'Hotel — 2 nights', 220.00, 'Hampton Inn midtown'),

('BBBB0003-0000-0000-0000-000000000003',
 'AAAA0003-0000-0000-0000-000000000003',
 '2026-02-11', 'Meals', 'Client dinner', 52.00, NULL);

INSERT INTO ClaimDecisions (Id, ClaimId, DecidedByUserId, Decision, Comment, DecidedAt) VALUES
('CCCC0003-0000-0000-0000-000000000001',
 'AAAA0003-0000-0000-0000-000000000003',
 '11111111-1111-1111-1111-111111111111',
 'Approved',
 'All receipts in order, approved as submitted.',
 DATEADD(day, -20, GETUTCDATE()));
GO

-- ============================================================
-- Claim 4: Rejected — emp2 (with decision)
-- ============================================================
INSERT INTO Claims (Id, OwnerUserId, Title, PeriodFrom, PeriodTo, Currency, Status, Total, CreatedAt, UpdatedAt) VALUES
('AAAA0004-0000-0000-0000-000000000004',
 '33333333-3333-3333-3333-333333333333',
 'January Team Offsite', '2026-01-15', '2026-01-17', 'USD', 'Rejected',
 890.00, DATEADD(day, -45, GETUTCDATE()), DATEADD(day, -35, GETUTCDATE()));

INSERT INTO ClaimLines (Id, ClaimId, LineDate, Category, Description, Amount, Note) VALUES
('BBBB0004-0000-0000-0000-000000000001',
 'AAAA0004-0000-0000-0000-000000000004',
 '2026-01-15', 'Travel', 'Rental car for offsite', 310.00, 'Full-size SUV'),

('BBBB0004-0000-0000-0000-000000000002',
 'AAAA0004-0000-0000-0000-000000000004',
 '2026-01-15', 'Lodging', 'Hotel — 2 nights', 380.00, 'Deluxe suite — exceeds policy'),

('BBBB0004-0000-0000-0000-000000000003',
 'AAAA0004-0000-0000-0000-000000000004',
 '2026-01-16', 'Meals', 'Team dinner', 200.00, 'Includes alcohol');

INSERT INTO ClaimDecisions (Id, ClaimId, DecidedByUserId, Decision, Comment, DecidedAt) VALUES
('CCCC0004-0000-0000-0000-000000000001',
 'AAAA0004-0000-0000-0000-000000000004',
 '11111111-1111-1111-1111-111111111111',
 'Rejected',
 'Hotel exceeds nightly policy limit of $150. Meals include alcohol which is not reimbursable. Please resubmit with policy-compliant receipts.',
 DATEADD(day, -35, GETUTCDATE()));
GO
