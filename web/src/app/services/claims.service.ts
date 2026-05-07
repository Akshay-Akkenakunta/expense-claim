import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import type { Claim, CreateClaim, PagedResult } from '../models/claim.model';

@Injectable({ providedIn: 'root' })
export class ClaimsService {
  private readonly apiUrl = `${environment.apiUrl}/api/claims`;
  readonly claims$ = new BehaviorSubject<Claim[]>([]);

  constructor(private http: HttpClient) {}

  list(params?: { status?: string; fromDate?: string; toDate?: string; page?: number; pageSize?: number }) {
    let httpParams = new HttpParams();
    if (params?.status) httpParams = httpParams.set('status', params.status);
    if (params?.fromDate) httpParams = httpParams.set('fromDate', params.fromDate);
    if (params?.toDate) httpParams = httpParams.set('toDate', params.toDate);
    httpParams = httpParams.set('page', (params?.page ?? 1).toString());
    httpParams = httpParams.set('pageSize', (params?.pageSize ?? 20).toString());

    return this.http.get<PagedResult<Claim>>(this.apiUrl, { params: httpParams }).pipe(
      tap(r => this.claims$.next(r.items))
    );
  }

  getById(id: string) {
    return this.http.get<Claim>(`${this.apiUrl}/${id}`);
  }

  create(dto: CreateClaim) {
    return this.http.post<Claim>(this.apiUrl, dto);
  }

  update(id: string, dto: CreateClaim) {
    return this.http.put<Claim>(`${this.apiUrl}/${id}`, dto);
  }

  submit(id: string) {
    return this.http.post<Claim>(`${this.apiUrl}/${id}/submit`, {});
  }

  approve(id: string, comment?: string) {
    return this.http.post<Claim>(`${this.apiUrl}/${id}/approve`, { comment });
  }

  reject(id: string, comment: string) {
    return this.http.post<Claim>(`${this.apiUrl}/${id}/reject`, { comment });
  }
}
