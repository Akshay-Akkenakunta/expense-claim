export type ClaimStatus = 'Draft' | 'Submitted' | 'Approved' | 'Rejected';
export type ExpenseCategory = 'Travel' | 'Meals' | 'Lodging' | 'Other';

export interface ClaimLine {
  id: string;
  lineDate: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  note?: string;
}

export interface ClaimDecision {
  id: string;
  decision: string;
  comment: string;
  decidedAt: string;
  decidedBy: string;
}

export interface Claim {
  id: string;
  ownerUserId: string;
  ownerName: string;
  title: string;
  periodFrom: string;
  periodTo: string;
  currency: string;
  status: ClaimStatus;
  total: number;
  createdAt: string;
  updatedAt: string;
  lines: ClaimLine[];
  decisions: ClaimDecision[];
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  email: string;
  role: string;
  displayName: string;
  userId: string;
}

export interface CreateClaimLine {
  lineDate: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  note?: string;
}

export interface CreateClaim {
  title: string;
  periodFrom: string;
  periodTo: string;
  currency: string;
  lines: CreateClaimLine[];
}
