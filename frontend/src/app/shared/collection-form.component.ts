import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { apiErrorMessages } from '../core/api-error';
import { CollectionService } from '../core/collection.service';
import { CollectionDetail, Visibility } from '../core/models';
import { ToastService } from '../core/toast.service';
import { optionalHttpUrl } from './validators';

// Reactive form to create a collection or to edit one (give it the collection to edit).
@Component({
  selector: 'app-collection-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="save()" class="form" novalidate>
      <div class="field">
        <label for="col-title">Title</label>
        <input id="col-title" class="input" [class.invalid]="show('title')" formControlName="title" maxlength="150" placeholder="Books for Autumn" />
        @if (show('title')) { <p class="error-text">Give your collection a title (150 characters at most).</p> }
      </div>
      <div class="field">
        <label for="col-desc">Description <span class="hint">(optional)</span></label>
        <textarea id="col-desc" class="input" rows="3" formControlName="description" maxlength="500" placeholder="Cosy reads for rainy evenings…"></textarea>
        <p class="hint">{{ form.controls.description.value.length }} / 500</p>
      </div>
      <div class="two">
        <div class="field">
          <label for="col-vis">Who can see it?</label>
          <select id="col-vis" class="input" formControlName="visibility">
            <option value="public">Everyone (public)</option>
            <option value="private">Only me (private)</option>
          </select>
        </div>
        <div class="field">
          <label for="col-cover">Cover picture <span class="hint">(optional link)</span></label>
          <input id="col-cover" class="input" [class.invalid]="show('coverUrl')" formControlName="coverUrl" placeholder="https://…" />
          @if (show('coverUrl')) { <p class="error-text">This must be a link starting with http:// or https://</p> }
        </div>
      </div>
      <p class="hint">Without a picture, your collection shows the covers of its first books.</p>
      @for (m of errors(); track m) { <p class="error-text">{{ m }}</p> }
      <div class="actions">
        <button class="btn btn-primary btn-small" type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : (collection() ? 'Save changes' : 'Create collection') }}</button>
        <button class="btn btn-ghost btn-small" type="button" (click)="cancelled.emit()">Cancel</button>
      </div>
    </form>
  `,
  styles: `
    .form { display: grid; gap: 4px; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .actions { display: flex; gap: 10px; margin-top: 8px; }
    textarea.input { resize: vertical; }
    @media (max-width: 640px) { .two { grid-template-columns: 1fr; } }
  `,
})
export class CollectionFormComponent implements OnInit {
  readonly collection = input<CollectionDetail | null>(null);   // set = edit mode
  readonly saved = output<CollectionDetail>();
  readonly cancelled = output<void>();

  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly api = inject(CollectionService);
  private readonly toasts = inject(ToastService);

  readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(150), Validators.pattern(/\S/)]],
    description: ['', [Validators.maxLength(500)]],
    visibility: ['public' as Visibility],
    coverUrl: ['', [optionalHttpUrl, Validators.maxLength(500)]],
  });
  readonly saving = signal(false);
  readonly errors = signal<string[]>([]);

  ngOnInit(): void {
    const c = this.collection();
    if (c) this.form.setValue({ title: c.title, description: c.description ?? '', visibility: c.visibility, coverUrl: c.coverUrl ?? '' });
  }

  show(name: 'title' | 'coverUrl'): boolean { const c = this.form.controls[name]; return c.invalid && (c.dirty || c.touched); }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const body = { title: v.title.trim(), description: v.description.trim() || null, visibility: v.visibility, coverUrl: v.coverUrl.trim() || null };
    this.saving.set(true); this.errors.set([]);
    const c = this.collection();
    (c ? this.api.update(c.id, body) : this.api.create(body)).subscribe({
      next: (r) => { this.saving.set(false); this.toasts.show(c ? 'Collection saved.' : 'Collection created.', 'success'); this.saved.emit(r); },
      error: (e) => { this.saving.set(false); this.errors.set(apiErrorMessages(e)); },
    });
  }
}
