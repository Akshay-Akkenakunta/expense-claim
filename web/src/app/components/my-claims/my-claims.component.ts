import { Component, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ClaimsService } from '../../services/claims.service';
import { AuthService } from '../../services/auth.service';
import type { Claim } from '../../models/claim.model';

@Component({
  selector: 'app-my-claims',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterModule, FormsModule],
  templateUrl: './my-claims.component.html',
  styleUrl: './my-claims.component.scss'
})
export class MyClaimsComponent implements OnInit {
  claims: Claim[] = [];
  loading = false;
  errorMessage = '';
  statusFilter = '';
  page = 1;
  totalPages = 1;

  constructor(public auth: AuthService, private claimsService: ClaimsService) {}

  get userInitials(): string {
    const name = this.auth.currentUser()?.displayName ?? '';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().substring(0, 2);
  }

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
