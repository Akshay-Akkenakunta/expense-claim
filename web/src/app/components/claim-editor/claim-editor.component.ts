import { Component, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ClaimsService } from '../../services/claims.service';
import { AuthService } from '../../services/auth.service';
import type { CreateClaim } from '../../models/claim.model';

@Component({
  selector: 'app-claim-editor',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe, RouterModule],
  templateUrl: './claim-editor.component.html',
  styleUrl: './claim-editor.component.scss'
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
    private claimsService: ClaimsService,
    public auth: AuthService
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

  get userInitials(): string {
    const name = this.auth.currentUser()?.displayName ?? '';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().substring(0, 2);
  }

  get totalPercent(): number {
    return Math.min((this.calculatedTotal / 5000) * 100, 100);
  }

  get totalLimitColor(): string {
    const p = this.totalPercent;
    if (p >= 100) return 'danger';
    if (p >= 80) return 'warning';
    return 'ok';
  }

  get summaryChecks() {
    return {
      title: (this.form.get('title')?.value ?? '').trim().length > 0,
      period: !!(this.form.get('periodFrom')?.value) && !!(this.form.get('periodTo')?.value),
      lines: this.lines.length > 0,
      amounts: this.lines.length > 0 && this.lines.controls.every(c => {
        const v = Number(c.get('amount')?.value);
        return !isNaN(v) && v > 0;
      })
    };
  }

  categoryIcon(category: string): string {
    const map: Record<string, string> = {
      Travel: 'fa-plane',
      Meals: 'fa-utensils',
      Lodging: 'fa-bed',
      Other: 'fa-tag'
    };
    return map[category] ?? 'fa-receipt';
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

    this.claimsService.update(this.claimId, this.buildDto()).subscribe({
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
