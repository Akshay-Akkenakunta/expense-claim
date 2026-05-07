import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ClaimsService } from '../../services/claims.service';
import type { CreateClaim } from '../../models/claim.model';

@Component({
  selector: 'app-claim-editor',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, RouterModule],
  template: `
    <div class="page">
      <a routerLink="/my-claims" class="back">&#8592; My Claims</a>
      <h2>{{ isEdit ? 'Edit Claim' : 'New Claim' }}</h2>

      <div class="error banner" *ngIf="errorMessage">{{ errorMessage }}</div>

      <form [formGroup]="form" (ngSubmit)="onSave()">
        <div class="section">
          <h3>Claim Details</h3>
          <div class="row">
            <div class="field">
              <label>Title *</label>
              <input formControlName="title" type="text" />
              <span class="error" *ngIf="form.get('title')?.invalid && form.get('title')?.touched">Title required</span>
            </div>
            <div class="field">
              <label>Currency *</label>
              <select formControlName="currency">
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="INR">INR</option>
              </select>
            </div>
          </div>
          <div class="row">
            <div class="field">
              <label>Period From *</label>
              <input formControlName="periodFrom" type="date" />
            </div>
            <div class="field">
              <label>Period To *</label>
              <input formControlName="periodTo" type="date" />
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-header">
            <h3>Line Items</h3>
            <button type="button" class="btn-outline" (click)="addLine()">+ Add Line</button>
          </div>
          <div *ngIf="lines.length === 0" class="empty">No line items. Click "Add Line" to start.</div>

          <div formArrayName="lines">
            <div *ngFor="let line of lines.controls; let i = index" [formGroupName]="i" class="line-item">
              <div class="line-row">
                <div class="field">
                  <label>Date *</label>
                  <input formControlName="lineDate" type="date" />
                </div>
                <div class="field">
                  <label>Category *</label>
                  <select formControlName="category">
                    <option value="Travel">Travel</option>
                    <option value="Meals">Meals</option>
                    <option value="Lodging">Lodging</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div class="field flex-2">
                  <label>Description *</label>
                  <input formControlName="description" type="text" />
                </div>
                <div class="field">
                  <label>Amount *</label>
                  <input formControlName="amount" type="number" step="0.01" min="0.01" />
                  <span class="error" *ngIf="line.get('amount')?.invalid && line.get('amount')?.touched">
                    Amount &gt; 0 required
                  </span>
                </div>
                <div class="field flex-2">
                  <label>Note</label>
                  <input formControlName="note" type="text" />
                </div>
                <button type="button" class="btn-danger" (click)="removeLine(i)" [disabled]="lines.length === 1">&#10005;</button>
              </div>
            </div>
          </div>

          <div class="total-row">
            <strong>Calculated Total: {{ calculatedTotal | number:'1.2-2' }} {{ form.get('currency')?.value }}</strong>
            <small *ngIf="calculatedTotal > 5000" class="error"> (exceeds 5,000 limit)</small>
          </div>
        </div>

        <div class="form-actions">
          <button type="submit" class="btn-primary" [disabled]="savePending || form.invalid">
            {{ savePending ? 'Saving...' : 'Save Draft' }}
          </button>
          <button *ngIf="isEdit && claimId" type="button" class="btn-success" (click)="onSubmitClaim()"
            [disabled]="submitPending || form.invalid || calculatedTotal > 5000">
            {{ submitPending ? 'Submitting...' : 'Submit Claim' }}
          </button>
          <a routerLink="/my-claims" class="btn-cancel">Cancel</a>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .page { max-width: 900px; margin: 0 auto; padding: 1.5rem; }
    .back { color: #4a90e2; text-decoration: none; font-size: 0.875rem; }
    h2 { margin: 0.5rem 0 1.5rem; }
    h3 { margin: 0 0 1rem; font-size: 1rem; color: #444; }
    .section { background: white; border: 1px solid #e0e0e0; border-radius: 6px; padding: 1.5rem; margin-bottom: 1.5rem; }
    .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .section-header h3 { margin: 0; }
    .row { display: flex; gap: 1rem; flex-wrap: wrap; }
    .field { display: flex; flex-direction: column; flex: 1; min-width: 150px; margin-bottom: 0.75rem; }
    .flex-2 { flex: 2; }
    label { font-size: 0.8rem; color: #555; margin-bottom: 0.25rem; }
    input, select { padding: 0.5rem; border: 1px solid #ccc; border-radius: 4px; font-size: 0.9rem; }
    .error { color: #e74c3c; font-size: 0.75rem; }
    .banner { padding: 0.5rem 1rem; background: #fdecea; border-radius: 4px; margin-bottom: 1rem; }
    .line-item { border: 1px solid #eee; border-radius: 4px; padding: 0.75rem; margin-bottom: 0.75rem; background: #fafafa; }
    .line-row { display: flex; gap: 0.75rem; align-items: flex-end; flex-wrap: wrap; }
    .btn-danger { padding: 0.4rem 0.6rem; background: #e74c3c; color: white; border: none; border-radius: 4px; cursor: pointer; align-self: flex-end; margin-bottom: 0.75rem; }
    .btn-danger:disabled { background: #ccc; cursor: not-allowed; }
    .btn-primary { padding: 0.6rem 1.25rem; background: #4a90e2; color: white; border: none; border-radius: 4px; cursor: pointer; }
    .btn-primary:disabled { background: #aaa; cursor: not-allowed; }
    .btn-success { padding: 0.6rem 1.25rem; background: #27ae60; color: white; border: none; border-radius: 4px; cursor: pointer; }
    .btn-success:disabled { background: #aaa; cursor: not-allowed; }
    .btn-outline { padding: 0.4rem 0.8rem; border: 1px solid #4a90e2; color: #4a90e2; background: white; border-radius: 4px; cursor: pointer; }
    .btn-cancel { padding: 0.6rem 1.25rem; color: #888; text-decoration: none; }
    .form-actions { display: flex; gap: 0.75rem; align-items: center; }
    .total-row { margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid #eee; }
    .empty { color: #888; font-size: 0.9rem; padding: 0.5rem 0; }
  `]
})
export class ClaimEditorComponent implements OnInit {
  form: FormGroup;
  claimId: string | null = null;
  isEdit = false;
  savePending = false;
  submitPending = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private claimsService: ClaimsService
  ) {
    this.form = this.fb.group({
      title: ['', Validators.required],
      periodFrom: ['', Validators.required],
      periodTo: ['', Validators.required],
      currency: ['USD', Validators.required],
      lines: this.fb.array([])
    });
  }

  get lines(): FormArray {
    return this.form.get('lines') as FormArray;
  }

  get calculatedTotal(): number {
    return this.lines.controls.reduce((sum, ctrl) => sum + (Number(ctrl.get('amount')?.value) || 0), 0);
  }

  ngOnInit(): void {
    this.claimId = this.route.snapshot.paramMap.get('id');
    this.isEdit = !!this.claimId;

    if (this.isEdit && this.claimId) {
      this.claimsService.getById(this.claimId).subscribe({
        next: (claim) => {
          this.form.patchValue({
            title: claim.title,
            periodFrom: claim.periodFrom.substring(0, 10),
            periodTo: claim.periodTo.substring(0, 10),
            currency: claim.currency
          });
          claim.lines.forEach(l => this.lines.push(this.makeLineGroup(l)));
        },
        error: () => { this.errorMessage = 'Failed to load claim.'; }
      });
    } else {
      this.addLine();
    }
  }

  private makeLineGroup(data?: Partial<{ lineDate: string; category: string; description: string; amount: number; note: string }>): FormGroup {
    return this.fb.group({
      lineDate: [data?.lineDate?.substring(0, 10) ?? '', Validators.required],
      category: [data?.category ?? 'Travel', Validators.required],
      description: [data?.description ?? '', Validators.required],
      amount: [data?.amount ?? '', [Validators.required, Validators.min(0.01)]],
      note: [data?.note ?? '']
    });
  }

  addLine(): void {
    this.lines.push(this.makeLineGroup());
  }

  removeLine(index: number): void {
    this.lines.removeAt(index);
  }

  private buildDto(): CreateClaim {
    const v = this.form.value;
    return {
      title: v.title,
      periodFrom: v.periodFrom,
      periodTo: v.periodTo,
      currency: v.currency,
      lines: v.lines.map((l: { lineDate: string; category: string; description: string; amount: string | number; note: string }) => ({
        lineDate: l.lineDate,
        category: l.category,
        description: l.description,
        amount: Number(l.amount),
        note: l.note || undefined
      }))
    };
  }

  onSave(): void {
    if (this.form.invalid) return;
    this.savePending = true;
    this.errorMessage = '';

    const dto = this.buildDto();
    const req = this.isEdit && this.claimId
      ? this.claimsService.update(this.claimId, dto)
      : this.claimsService.create(dto);

    req.subscribe({
      next: (claim) => {
        this.savePending = false;
        this.router.navigate(['/claims', claim.id]);
      },
      error: (err) => {
        this.savePending = false;
        this.errorMessage = err.error?.detail ?? 'Failed to save claim.';
      }
    });
  }

  onSubmitClaim(): void {
    if (!this.claimId || this.form.invalid) return;
    this.submitPending = true;
    this.errorMessage = '';

    const updateReq = this.claimsService.update(this.claimId, this.buildDto());
    updateReq.subscribe({
      next: () => {
        this.claimsService.submit(this.claimId!).subscribe({
          next: () => { this.submitPending = false; this.router.navigate(['/my-claims']); },
          error: (err) => { this.submitPending = false; this.errorMessage = err.error?.detail ?? 'Failed to submit.'; }
        });
      },
      error: (err) => { this.submitPending = false; this.errorMessage = err.error?.detail ?? 'Failed to save.'; }
    });
  }
}
