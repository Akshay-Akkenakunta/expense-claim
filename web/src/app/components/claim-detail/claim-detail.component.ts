import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ClaimsService } from '../../services/claims.service';
import { AuthService } from '../../services/auth.service';
import type { Claim } from '../../models/claim.model';

@Component({
  selector: 'app-claim-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="page">
      <a [routerLink]="auth.isManager() ? '/manager' : '/my-claims'" class="back">&#8592; Back</a>

      <div class="loading" *ngIf="loading">Loading...</div>
      <div class="error banner" *ngIf="errorMessage">{{ errorMessage }}</div>

      <ng-container *ngIf="claim">
        <div class="claim-header">
          <div>
            <h2>{{ claim.title }}</h2>
            <small>By {{ claim.ownerName }} &nbsp;|&nbsp; {{ claim.periodFrom | date:'mediumDate' }} &#8211; {{ claim.periodTo | date:'mediumDate' }}</small>
          </div>
          <div class="header-right">
            <span class="badge" [class]="'badge-' + claim.status.toLowerCase()">{{ claim.status }}</span>
            <strong>{{ claim.currency }} {{ claim.total | number:'1.2-2' }}</strong>
          </div>
        </div>

        <div class="section">
          <h3>Line Items</h3>
          <table>
            <thead>
              <tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th><th>Note</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let line of claim.lines">
                <td>{{ line.lineDate | date:'mediumDate' }}</td>
                <td>{{ line.category }}</td>
                <td>{{ line.description }}</td>
                <td>{{ line.amount | number:'1.2-2' }}</td>
                <td>{{ line.note ?? '&#8212;' }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr><td colspan="3"><strong>Total</strong></td><td colspan="2"><strong>{{ claim.total | number:'1.2-2' }}</strong></td></tr>
            </tfoot>
          </table>
        </div>

        <div class="section" *ngIf="claim.decisions.length > 0">
          <h3>Decision History</h3>
          <div *ngFor="let d of claim.decisions" class="decision" [class]="'decision-' + d.decision.toLowerCase()">
            <strong>{{ d.decision }}</strong> by {{ d.decidedBy }} on {{ d.decidedAt | date:'medium' }}
            <p *ngIf="d.comment">{{ d.comment }}</p>
          </div>
        </div>

        <div class="actions-section">
          <a *ngIf="auth.isEmployee() && claim.status === 'Draft'" [routerLink]="['/claims', claim.id, 'edit']" class="btn-primary">Edit</a>

          <ng-container *ngIf="auth.isManager() && claim.status === 'Submitted'">
            <div class="decision-form">
              <textarea [(ngModel)]="decisionComment" rows="3" placeholder="Comment (required for rejection, optional for approval)"></textarea>
              <div class="decision-buttons">
                <button class="btn-success" (click)="onApprove()" [disabled]="actionPending">
                  {{ actionPending ? '...' : 'Approve' }}
                </button>
                <button class="btn-danger" (click)="onReject()" [disabled]="actionPending || !decisionComment.trim()">
                  {{ actionPending ? '...' : 'Reject' }}
                </button>
              </div>
            </div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
  styles: [`
    .page { max-width: 900px; margin: 0 auto; padding: 1.5rem; }
    .back { color: #4a90e2; text-decoration: none; font-size: 0.875rem; }
    .claim-header { display: flex; justify-content: space-between; align-items: flex-start; margin: 1rem 0 1.5rem; }
    .claim-header h2 { margin: 0 0 0.25rem; }
    .claim-header small { color: #888; }
    .header-right { display: flex; flex-direction: column; align-items: flex-end; gap: 0.5rem; }
    .section { background: white; border: 1px solid #e0e0e0; border-radius: 6px; padding: 1.5rem; margin-bottom: 1.5rem; }
    h3 { margin: 0 0 1rem; font-size: 1rem; color: #444; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 0.6rem 0.75rem; text-align: left; border-bottom: 1px solid #eee; font-size: 0.9rem; }
    th { background: #f5f5f5; font-weight: 600; }
    tfoot td { border-top: 2px solid #ccc; border-bottom: none; }
    .badge { padding: 0.25rem 0.5rem; border-radius: 12px; font-size: 0.75rem; font-weight: 600; }
    .badge-draft { background: #e8e8e8; color: #555; }
    .badge-submitted { background: #fff3cd; color: #856404; }
    .badge-approved { background: #d4edda; color: #155724; }
    .badge-rejected { background: #f8d7da; color: #721c24; }
    .decision { padding: 0.75rem; border-radius: 4px; margin-bottom: 0.5rem; }
    .decision p { margin: 0.5rem 0 0; color: #555; font-size: 0.9rem; }
    .decision-approved { background: #d4edda; }
    .decision-rejected { background: #f8d7da; }
    .actions-section { margin-top: 1rem; }
    .decision-form textarea { width: 100%; padding: 0.5rem; border: 1px solid #ccc; border-radius: 4px; resize: vertical; box-sizing: border-box; }
    .decision-buttons { display: flex; gap: 0.75rem; margin-top: 0.75rem; }
    .btn-primary { padding: 0.6rem 1.25rem; background: #4a90e2; color: white; border: none; border-radius: 4px; cursor: pointer; text-decoration: none; display: inline-block; }
    .btn-success { padding: 0.6rem 1.25rem; background: #27ae60; color: white; border: none; border-radius: 4px; cursor: pointer; }
    .btn-danger { padding: 0.6rem 1.25rem; background: #e74c3c; color: white; border: none; border-radius: 4px; cursor: pointer; }
    .btn-success:disabled, .btn-danger:disabled { background: #aaa; cursor: not-allowed; }
    .error { color: #e74c3c; }
    .banner { padding: 0.5rem 1rem; background: #fdecea; border-radius: 4px; margin-bottom: 1rem; }
    .loading { color: #888; padding: 1rem 0; }
  `]
})
export class ClaimDetailComponent implements OnInit {
  claim: Claim | null = null;
  loading = false;
  errorMessage = '';
  decisionComment = '';
  actionPending = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    public auth: AuthService,
    private claimsService: ClaimsService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.loading = true;
    this.claimsService.getById(id).subscribe({
      next: (claim) => { this.loading = false; this.claim = claim; },
      error: (err) => { this.loading = false; this.errorMessage = err.error?.detail ?? 'Failed to load claim.'; }
    });
  }

  onApprove(): void {
    if (!this.claim) return;
    this.actionPending = true;
    this.claimsService.approve(this.claim.id, this.decisionComment || undefined).subscribe({
      next: (updated) => { this.actionPending = false; this.claim = updated; },
      error: (err) => { this.actionPending = false; this.errorMessage = err.error?.detail ?? 'Failed to approve.'; }
    });
  }

  onReject(): void {
    if (!this.claim || !this.decisionComment.trim()) return;
    this.actionPending = true;
    this.claimsService.reject(this.claim.id, this.decisionComment).subscribe({
      next: (updated) => { this.actionPending = false; this.claim = updated; },
      error: (err) => { this.actionPending = false; this.errorMessage = err.error?.detail ?? 'Failed to reject.'; }
    });
  }
}
