import { Component, OnDestroy, OnInit, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { apiErrorMessages } from '../core/api-error';
import { CollectionService } from '../core/collection.service';
import { CollectionDetail, Visibility } from '../core/models';
import { ToastService } from '../core/toast.service';
import { imageFile } from './validators';

// Reactive form to create a collection or to edit one (give it the collection to edit).
// The cover picture is an image file chosen on the reader's computer (jpg, png or webp, 2 MB at most).
@Component({
  selector: 'app-collection-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="save()" class="form" novalidate>
      <div class="field">
        <label for="col-title">Title</label>
        <input id="col-title" class="input" [class.invalid]="showTitle()" formControlName="title" maxlength="150" placeholder="Books for Autumn" />
        @if (showTitle()) { <p class="error-text">Give your collection a title (150 characters at most).</p> }
      </div>
      <div class="field">
        <label for="col-desc">Description <span class="hint">(optional)</span></label>
        <textarea id="col-desc" class="input" rows="3" formControlName="description" maxlength="500" placeholder="Cosy reads for rainy evenings…"></textarea>
        <p class="hint">{{ form.controls.description.value.length }} / 500</p>
      </div>
      <div class="field">
        <label for="col-vis">Who can see it?</label>
        <select id="col-vis" class="input" formControlName="visibility">
          <option value="public">Everyone (public)</option>
          <option value="private">Only me (private)</option>
        </select>
      </div>

      <div class="field">
        <span class="lab" id="cover-label">Cover picture <span class="hint">(optional)</span></span>
        <div class="coverrow">
          <div class="frame" [class.empty]="!preview()">
            @if (preview(); as src) { <img [src]="src" alt="Preview of the cover picture" /> } @else { <span aria-hidden="true">No picture</span> }
          </div>
          <div class="cbtns">
            <input id="col-cover" class="file" type="file" accept="image/jpeg,image/png,image/webp" aria-labelledby="cover-label" (change)="pick($any($event.target))" />
            <label for="col-cover" class="btn btn-ghost btn-small pick">{{ preview() ? 'Choose another picture' : 'Choose a picture' }}</label>
            @if (preview()) { <button type="button" class="link-danger" (click)="clear()">Remove the picture</button> }
            <p class="hint">jpg, png or webp, 2 MB at most. Without a picture, the covers of the first books are shown.</p>
          </div>
        </div>
        @if (form.controls.cover.hasError('badType')) { <p class="error-text">This file is not a jpg, png or webp image.</p> }
        @if (form.controls.cover.hasError('tooBig')) { <p class="error-text">This picture is larger than 2 MB. Please choose a smaller one.</p> }
      </div>

      @for (m of errors(); track m) { <p class="error-text">{{ m }}</p> }
      <div class="actions">
        <button class="btn btn-primary btn-small" type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : (collection() ? 'Save changes' : 'Create collection') }}</button>
        <button class="btn btn-ghost btn-small" type="button" (click)="cancelled.emit()">Cancel</button>
      </div>
    </form>
  `,
  styles: `
    .form { display: grid; gap: 4px; }
    .lab { font-weight: 600; font-size: 0.9rem; }
    .actions { display: flex; gap: 10px; margin-top: 8px; }
    textarea.input { resize: vertical; }
    .coverrow { display: flex; gap: 16px; align-items: flex-start; flex-wrap: wrap; }
    .frame { width: 120px; aspect-ratio: 3 / 4; flex: none; background: var(--sand); border: 1.5px dashed var(--sand-dark); border-radius: 4px; overflow: hidden; display: grid; place-items: center; font-size: 0.8rem; color: var(--muted); transform: rotate(-1.5deg); box-shadow: var(--shadow); }
    .frame:not(.empty) { border-style: solid; background: #fdfcf6; padding: 5px 5px 16px; }
    .frame img { width: 100%; height: 100%; object-fit: cover; }
    .cbtns { display: grid; gap: 8px; justify-items: start; flex: 1; min-width: 200px; }
    /* the real input stays in the page for the keyboard and screen readers, the label is the pretty button */
    .file { position: absolute; width: 1px; height: 1px; opacity: 0; overflow: hidden; }
    .file:focus-visible + .pick { outline: 3px solid var(--focus); outline-offset: 2px; }
    .pick { cursor: pointer; }
    .link-danger { background: none; border: 0; color: var(--danger); font-size: 0.86rem; text-decoration: underline; padding: 2px; }
  `,
})
export class CollectionFormComponent implements OnInit, OnDestroy {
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
    cover: this.fb.control<File | null>(null, [imageFile]),   // the NEW picture chosen on the computer
  });
  readonly saving = signal(false);
  readonly errors = signal<string[]>([]);
  readonly preview = signal<string | null>(null);            // the picture shown in the frame
  private readonly removeExisting = signal(false);            // the reader removed the current cover
  private objectUrl: string | null = null;

  ngOnInit(): void {
    const c = this.collection();
    if (c) {
      this.form.patchValue({ title: c.title, description: c.description ?? '', visibility: c.visibility });
      this.preview.set(c.coverUrl);
    }
  }
  ngOnDestroy(): void { this.revoke(); }

  showTitle(): boolean { const c = this.form.controls.title; return c.invalid && (c.dirty || c.touched); }

  pick(input: HTMLInputElement): void {
    const file = input.files?.[0] ?? null;
    input.value = '';                                          // the same file can be chosen again later
    if (!file) return;
    this.form.controls.cover.setValue(file);
    this.form.controls.cover.markAsTouched();
    this.revoke();
    if (this.form.controls.cover.invalid) { this.preview.set(this.collection()?.coverUrl ?? null); return; }   // the error message explains why
    this.objectUrl = URL.createObjectURL(file);
    this.preview.set(this.objectUrl);
    this.removeExisting.set(false);
  }

  clear(): void {
    this.revoke();
    this.form.controls.cover.setValue(null);
    this.preview.set(null);
    this.removeExisting.set(!!this.collection()?.coverUrl);
  }

  private revoke(): void { if (this.objectUrl) { URL.revokeObjectURL(this.objectUrl); this.objectUrl = null; } }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const body = { title: v.title.trim(), description: v.description.trim() || null, visibility: v.visibility };
    this.saving.set(true); this.errors.set([]);
    const c = this.collection();
    (c ? this.api.update(c.id, body) : this.api.create(body)).subscribe({
      next: (r) => this.saveCover(r, v.cover),
      error: (e) => { this.saving.set(false); this.errors.set(apiErrorMessages(e)); },
    });
  }

  // step 2: the picture (a separate upload, because a file travels as multipart/form-data)
  private saveCover(r: CollectionDetail, file: File | null): void {
    const done = (final: CollectionDetail, extra = '') => {
      this.saving.set(false);
      this.toasts.show((this.collection() ? 'Collection saved.' : 'Collection created.') + extra, extra ? 'info' : 'success');
      this.saved.emit(final);
    };
    let call: Observable<CollectionDetail> | null = null;
    if (file) call = this.api.setCover(r.id, file);
    else if (this.removeExisting()) call = this.api.removeCover(r.id);
    if (!call) { done(r); return; }
    call.subscribe({
      next: (final) => done(final),
      // the collection itself is saved: say what failed and let the reader try the picture again with Edit
      error: (e) => done(r, ` The picture could not be saved: ${apiErrorMessages(e)[0]}`),
    });
  }
}
