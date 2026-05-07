import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';
import type { LoginRequest, LoginResponse } from '../models/claim.model';

export interface CurrentUser {
  userId: string;
  email: string;
  role: string;
  displayName: string;
  token: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly currentUser = signal<CurrentUser | null>(this.loadFromSession());

  constructor(private http: HttpClient, private router: Router) {}

  login(dto: LoginRequest) {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/api/auth/login`, dto).pipe(
      tap(resp => {
        const user: CurrentUser = {
          userId: resp.userId,
          email: resp.email,
          role: resp.role,
          displayName: resp.displayName,
          token: resp.token
        };
        sessionStorage.setItem('auth_user', JSON.stringify(user));
        this.currentUser.set(user);
      })
    );
  }

  logout(): void {
    sessionStorage.removeItem('auth_user');
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return this.currentUser()?.token ?? null;
  }

  isLoggedIn(): boolean {
    return this.currentUser() !== null;
  }

  isEmployee(): boolean {
    return this.currentUser()?.role === 'Employee';
  }

  isManager(): boolean {
    return this.currentUser()?.role === 'Manager';
  }

  private loadFromSession(): CurrentUser | null {
    try {
      const stored = sessionStorage.getItem('auth_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }
}
