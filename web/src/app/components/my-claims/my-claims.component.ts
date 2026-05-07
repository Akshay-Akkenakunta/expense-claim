import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ClaimsService } from '../../services/claims.service';
import { AuthService } from '../../services/auth.service';
import type { Claim } from '../../models/claim.model';

@Component({
  selector: 'app-my-claims',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="page">
      <header>
        <h2>My Claims</h2>
        <div class="header-actions">
          <span>{{ auth.currentUser()?.displayName }}</span>
          <button (click)="auth.logout()" class="btn-outline">Sign Out</button>
        </div>
      </header>

      <div class="toolbar">
        <select [(ngModel)]="statusFilter" (ngModelChange)="load()">
          <option value="">All Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Submitted">Submitted</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>
        <button class="btn-primary" routerLink="/claims/new">+ New Claim</button>
      </div>

      <div class="error banner" *ngIf="errorMessage">{{ errorMessage }}</div>
      <div class="loading" *ngIf="loading">Loading...</div>

      <table *ngIf="!loading && claims.length > 0">
        <thead>
          <tr>
            <th>Title</th>
            <th>Period</th>
            <th>Currency</th>
            <th>Total</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let claim of claims">
            <td>{{ claim.title }}</td>
            <td>{{ claim.periodFrom | date:'mediumDate' }} &#8211; {{ claim.periodTo | date:'mediumDate' }}</td>
            <td>{{ claim.currency }}</td>
            <td>{{ claim.total | number:'1.2-2' }}</td>
            <td><span class="badge" [class]="'badge-' + claim.status.toLowerCase()">{{ claim.status }}</span></td>
            <td class="actions">
              <a [routerLink]="['/claims', claim.id]">View</a>
              <a *ngIf="claim.status === 'Draft'" [routerLink]="['/claims', claim.id, 'edit']">Edit</a>
            </td>
          </tr>
        </tbody>
      </table>

      <p *ngIf="!loading && claims.length === 0" class="empty">No claims found.</p>

      <div class="pagination" *ngIf="totalPages > 1">
        <button [disabled]="page === 1" (click)="goPage(page - 1)">Prev</button>
        <span>Page {{ page }} of {{ totalPages }}</span>
        <button [disabled]="page === totalPages" (click)="goPage(page + 1)">Next</button>
      </div>
    </div>
  `,
  styles: [`
    .page { max-width: 1000px; margin: 0 auto; padding: 1.5rem; }
    header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    h2 { margin: 0; }
    .header-actions { display: flex; gap: 0.75rem; align-items: center; }
    .toolbar { display: flex; justify-content: space-between; margin-bottom: 1rem; }
    select { padding: 0.5rem; border: 1px solid #ccc; border-radius: 4px; }
    .btn-primary { padding: 0.5rem 1rem; background: #4a90e2; color: white; border: none; border-radius: 4px; cursor: pointer; }
    .btn-outline { padding: 0.4rem 0.8rem; border: 1px solid #ccc; background: white; border-radius: 4px; cursor: pointer; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 0.75rem; text-align: left; border-bottom: 1px solid #eee; }
    th { background: #f5f5f5; font-weight: 600; }
    .actions a { margin-right: 0.5rem; color: #4a90e2; cursor: pointer; text-decoration: none; }
    .badge { padding: 0.25rem 0.5rem; border-radius: 12px; font-size: 0.75rem; font-weight: 600; }
    .badge-draft { background: #e8e8e8; color: #555; }
    .badge-submitted { background: #fff3cd; color: #856404; }
    .badge-approved { background: #d4edda; color: #155724; }
    .badge-rejected { background: #f8d7da; color: #721c24; }
    .error { color: #e74c3c; }
    .banner { padding: 0.5rem; background: #fdecea; border-radius: 4px; margin-bottom: 1rem; }
    .loading, .empty { color: #888; padding: 1rem 0; }
    .pagination { display: flex; gap: 1rem; align-items: center; margin-top: 1rem; justify-content: center; }
    .pagination button { padding: 0.4rem 0.8rem; border: 1px solid #ccc; border-radius: 4px; cursor: pointer; }
    .pagination button:disabled { color: #aaa; cursor: not-allowed; }
  `]
})
export class MyClaimsComponent implements OnInit {
  claims: Claim[] = [];
  loading = false;
  errorMessage = '';
  statusFilter = '';
  page = 1;
  totalPages = 1;

  constructor(public auth: AuthService, private claimsService: ClaimsService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';
    this.claimsService.list({ status: this.statusFilter || undefined, page: this.page }).subscribe({
      next: (result) => {
        this.loading = false;
        this.claims = result.items;
        this.totalPages = result.totalPages;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.detail ?? 'Failed to load claims.';
      }
    });
  }

  goPage(p: number): void {
    this.page = p;
    this.load();
  }
}
