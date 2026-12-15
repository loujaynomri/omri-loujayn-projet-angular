import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { apiErrorMessages } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { ReportTarget } from '../core/models';
import { ReportService } from '../core/report.service';
import { ToastService } from '../core/toast.service';
import { REPORT_CATEGORIES } from './report-categories';

// A small "Report" button. It opens a dialog: pick a reason in a list, add a few words, send.
// Only readers see it (administrators moderate, they do not report). Put it next to a board, a picture, a comment or a collection.
//   <app-report-button targetType="board_comment" [targetId]="c.id" what="comment" />
@Component({
  selector: 'app-report-button',
  imports: [ReactiveFormsModule],
  template: `
    @if (visible()) {
      <button type="button" class="open" (click)="open()" [attr.aria-label]="'Report this ' + what()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4" /><path d="M6 5h11l-2.5 4L17 13H6" /></svg>
        <span>Report</span>
      </button>

      <dialog #dlg class="dlg" (close)="reset()" aria-labelledby="rep-title">
        <form [formGroup]="form" (ngSubmit)="send()" novalidate>
          <h2 id="rep-title">Report this {{ what() }}</h2>
          <p class="muted">Tell us what is wrong. A moderator will look at it. The person is not told who reported.</p>

          <div class="field">
            <label for="rep-cat">Reason</label>
            <select id="rep-cat" class="input" formControlName="category" [class.invalid]="form.controls.category.touched && form.controls.category.invalid">
              <option value="" disabled>Choose a reason…</option>
              @for (c of categories; track c.value) { <option [value]="c.value">{{ c.label }}</option> }
            </select>
            @if (form.controls.category.touched && form.controls.category.invalid) { <p class="error-text">Please choose a reason.</p> }
          </div>

          <div class="field">
            <label for="rep-details">Add a few words {{ isOther() ? '' : '(optional)' }}</label>
            <textarea id="rep-details" class="input" rows="4" maxlength="500" formControlName="details" placeholder="What did you see? Where? Anything that helps us."></textarea>
            <div class="foot"><span class="hint">{{ form.controls.details.value.length }}/500</span></div>
            @if (form.controls.details.touched && form.controls.details.invalid) { <p class="error-text">Please explain what is wrong (at least 5 characters).</p> }
          </div>

          @if (errors().length) { <div class="alert alert-error" role="alert">@for (e of errors(); track e) { <p>{{ e }}</p> }</div> }

          <div class="actions">
            <button type="button" class="btn btn-ghost" (click)="close()">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ busy() ? 'Sending…' : 'Send report' }}</button>
          </div>
        </form>
      </dialog>
    }
  `,
  styles: `
    :host { display: inline-flex; }
    .open { display: inline-flex; align-items: center; gap: 5px; background: none; border: 0; padding: 2px 4px; color: var(--muted); font-size: 0.82rem; font-weight: 500; border-radius: 6px; }
    .open:hover { color: var(--danger); background: color-mix(in srgb, var(--danger) 9%, transparent); }
    svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    .dlg { border: 1px solid var(--sand); border-radius: 18px; padding: 26px 26px 22px; width: min(460px, calc(100vw - 32px)); background: var(--parchment); color: var(--ink); box-shadow: var(--shadow-lift); }
    .dlg::backdrop { background: rgba(30, 20, 12, 0.55); backdrop-filter: blur(2px); }
    h2 { font-size: 1.6rem; margin-bottom: 6px; }
    .field { margin-top: 14px; }
    textarea { resize: vertical; min-height: 90px; }
    .foot { display: flex; justify-content: flex-end; }
    .actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 16px; }
  `,
})
export class ReportButtonComponent {
  readonly targetType = input.required<ReportTarget>();
  readonly targetId = input.required<number>();
  readonly what = input('content'); // "board", "comment", "picture"…: used in the texts
  readonly mine = input(false);      // the reader's own content cannot be reported

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly api = inject(ReportService);
  private readonly toasts = inject(ToastService);
  private readonly dlg = viewChild<ElementRef<HTMLDialogElement>>('dlg');

  readonly categories = REPORT_CATEGORIES;
  readonly busy = signal(false);
  readonly errors = signal<string[]>([]);
  readonly visible = computed(() => !this.mine() && !this.auth.isAdmin());

  readonly form = new FormGroup({
    category: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    details: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(500)] }),
  });
  isOther(): boolean { return this.form.controls.category.value === 'other'; }

  open(): void {
    if (!this.auth.isLoggedIn()) { this.toasts.show('Log in to report something.', 'info'); this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } }); return; }
    this.dlg()?.nativeElement.showModal();
  }
  close(): void { this.dlg()?.nativeElement.close(); }
  reset(): void { this.form.reset({ category: '', details: '' }); this.errors.set([]); this.busy.set(false); }

  send(): void {
    // "something else" needs a few words: otherwise the moderators cannot know what to look at
    const d = this.form.controls.details;
    d.setValidators(this.isOther() ? [Validators.required, Validators.minLength(5), Validators.maxLength(500)] : [Validators.maxLength(500)]);
    d.updateValueAndValidity();
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    this.errors.set([]);
    const v = this.form.getRawValue();
    this.api.send({ targetType: this.targetType(), targetId: this.targetId(), category: v.category, details: v.details.trim() }).subscribe({
      next: () => { this.close(); this.toasts.show('Thank you. A moderator will look at your report.', 'success'); },
      error: (err) => { this.busy.set(false); this.errors.set(apiErrorMessages(err)); },
    });
  }
}
