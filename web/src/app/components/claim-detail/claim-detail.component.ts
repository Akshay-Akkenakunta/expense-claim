import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ClaimsService } from '../../services/claims.service';
import { AuthService } from '../../services/auth.service';
import type { Claim } from '../../models/claim.model';

@Component({
  selector: 'app-claim-detail',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterModule, FormsModule],
  templateUrl: './claim-detail.component.html',
  styleUrl: './claim-detail.component.scss'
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
