import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  template: `
    <div class="login-container">
      <div class="login-card">
        <h1>Expense Claims</h1>
        <form [formGroup]="form" (ngSubmit)="onSubmit()">
          <div class="field">
            <label>Email</label>
            <input type="email" formControlName="email" autocomplete="email" />
            <span class="error" *ngIf="form.get('email')?.invalid && form.get('email')?.touched">
              Valid email required
            </span>
          </div>
          <div class="field">
            <label>Password</label>
            <input type="password" formControlName="password" autocomplete="current-password" />
            <span class="error" *ngIf="form.get('password')?.invalid && form.get('password')?.touched">
              Password required
            </span>
          </div>
          <div class="error banner" *ngIf="errorMessage">{{ errorMessage }}</div>
          <button type="submit" [disabled]="loading || form.invalid">
            {{ loading ? 'Signing in...' : 'Sign In' }}
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .login-container { display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #f5f5f5; }
    .login-card { background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); width: 100%; max-width: 400px; }
    h1 { margin: 0 0 1.5rem; font-size: 1.5rem; color: #333; }
    .field { margin-bottom: 1rem; display: flex; flex-direction: column; }
    label { margin-bottom: 0.25rem; font-size: 0.875rem; color: #555; }
    input { padding: 0.5rem; border: 1px solid #ccc; border-radius: 4px; font-size: 1rem; }
    input:focus { outline: none; border-color: #4a90e2; }
    .error { color: #e74c3c; font-size: 0.8rem; margin-top: 0.25rem; }
    .banner { padding: 0.5rem; background: #fdecea; border-radius: 4px; margin-bottom: 1rem; }
    button { width: 100%; padding: 0.75rem; background: #4a90e2; color: white; border: none; border-radius: 4px; font-size: 1rem; cursor: pointer; }
    button:disabled { background: #aaa; cursor: not-allowed; }
    button:hover:not(:disabled) { background: #357abd; }
  `]
})
export class LoginComponent {
  form: FormGroup;
  loading = false;
  errorMessage = '';

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.loading = true;
    this.errorMessage = '';

    this.auth.login(this.form.value).subscribe({
      next: () => {
        this.loading = false;
        const role = this.auth.currentUser()?.role;
        this.router.navigate([role === 'Manager' ? '/manager' : '/my-claims']);
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.detail ?? err.error?.title ?? 'Login failed.';
      }
    });
  }
}
