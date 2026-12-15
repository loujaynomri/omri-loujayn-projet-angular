import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminService, BookInput } from '../../core/admin.service';
import { apiErrorMessages } from '../../core/api-error';
import { BookService } from '../../core/book.service';
import { ConfirmService } from '../../core/confirm.service';
import { BookPage, BookSummary, Genre } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CoverComponent } from '../../shared/cover.component';
import { AdminTabsComponent } from './admin-tabs.component';

// The catalogue of books: the administrator searches, adds, edits and deletes books.
@Component({
  selector: 'app-admin-books-page',
  imports: [ReactiveFormsModule, RouterLink, AdminTabsComponent, CoverComponent],
  template: `
    <section class="container page">
      <header class="head">
        <div><h1>Books</h1><p class="muted">Add, correct or remove the books of the catalogue.</p></div>
        <app-admin-tabs />
      </header>

      @if (formOpen()) {
        <form class="card form" [formGroup]="form" (ngSubmit)="save()" novalidate>
          <h2>{{ editingId() ? 'Edit this book' : 'Add a book' }}</h2>
          <div class="grid">
            <div class="field"><label for="b-title">Title</label><input id="b-title" class="input" formControlName="title" maxlength="255" [class.invalid]="bad('title')" />@if (bad('title')) { <p class="error-text">The title is required.</p> }</div>
            <div class="field"><label for="b-author">Author</label><input id="b-author" class="input" formControlName="authorName" maxlength="150" [class.invalid]="bad('authorName')" />@if (bad('authorName')) { <p class="error-text">The author is required.</p> }</div>
            <div class="field"><label for="b-year">Year</label><input id="b-year" class="input" type="number" formControlName="publicationYear" /></div>
            <div class="field"><label for="b-lang">Language</label><input id="b-lang" class="input" formControlName="language" maxlength="30" /></div>
            <div class="field"><label for="b-isbn">ISBN (10 or 13 digits)</label><input id="b-isbn" class="input" formControlName="isbn" [class.invalid]="bad('isbn')" />@if (bad('isbn')) { <p class="error-text">An ISBN has 10 or 13 digits.</p> }</div>
            <div class="field"><label for="b-cover">Cover link (http or https)</label><input id="b-cover" class="input" formControlName="coverUrl" placeholder="https://…" /></div>
          </div>
          <div class="field"><label for="b-desc">Description</label><textarea id="b-desc" class="input" rows="4" formControlName="description" maxlength="5000"></textarea></div>
          <fieldset class="field gen">
            <legend>Genres (up to 6)</legend>
            <div class="chips">
              @for (g of genres(); track g.id) { <button type="button" class="chip" [class.active]="picked().includes(g.name)" (click)="toggleGenre(g.name)">{{ g.name }}</button> }
            </div>
          </fieldset>
          <label class="check"><input type="checkbox" formControlName="isTrending" /> Show in “Trending now”</label>
          @if (errors().length) { <div class="alert alert-error" role="alert">@for (e of errors(); track e) { <p>{{ e }}</p> }</div> }
          <div class="actions">
            <button type="button" class="btn btn-ghost" (click)="closeForm()">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ busy() ? 'Saving…' : editingId() ? 'Save changes' : 'Add the book' }}</button>
          </div>
        </form>
      } @else {
        <div class="bar">
          <form class="search" role="search" (submit)="search($event)">
            <label class="sr-only" for="adm-q">Search books</label>
            <input id="adm-q" class="input" type="search" [formControl]="q" placeholder="Search by title, author or ISBN" />
            <button type="submit" class="btn btn-ghost btn-small">Search</button>
          </form>
          <button type="button" class="btn btn-primary" (click)="openNew()">Add a book</button>
        </div>

        @if (state() === 'error') { <div class="card empty"><p>We could not load the books.</p><button type="button" class="btn btn-primary" (click)="load()">Try again</button></div> }
        @else if (page(); as p) {
          <p class="muted count">{{ p.total }} {{ p.total === 1 ? 'book' : 'books' }}</p>
          <ul class="rows">
            @for (b of p.data; track b.id) {
              <li class="card row">
                <span class="thumb"><app-cover [url]="b.coverUrl" [title]="b.title" /></span>
                <div class="info">
                  <a class="ttl" [routerLink]="['/books', b.id]">{{ b.title }}</a>
                  <span class="muted">{{ b.author.name }} · {{ b.publicationYear ?? 'year unknown' }} · {{ b.genres.join(', ') || 'no genre' }}</span>
                </div>
                <div class="btns">
                  <button type="button" class="btn btn-ghost btn-small" (click)="edit(b)">Edit</button>
                  <button type="button" class="btn btn-ghost btn-small del" (click)="remove(b)">Delete</button>
                </div>
              </li>
            } @empty { <li class="card empty"><p>No book found.</p></li> }
          </ul>
          @if (p.totalPages > 1) {
            <div class="pager">
              <button type="button" class="btn btn-ghost btn-small" [disabled]="pageNo() <= 1" (click)="go(pageNo() - 1)">Previous</button>
              <span>Page {{ p.page }} of {{ p.totalPages }}</span>
              <button type="button" class="btn btn-ghost btn-small" [disabled]="pageNo() >= p.totalPages" (click)="go(pageNo() + 1)">Next</button>
            </div>
          }
        } @else { <div class="card skel" aria-busy="true"></div> }
      }
    </section>
  `,
  styles: `
    .page { padding-top: 30px; padding-bottom: 30px; display: grid; gap: 20px; }
    .head { display: flex; justify-content: space-between; align-items: end; gap: 16px; flex-wrap: wrap; }
    h1 { font-size: clamp(2.2rem, 4vw, 3rem); }
    .bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .search { display: flex; gap: 8px; align-items: center; flex: 1; max-width: 480px; }
    .count { font-size: 0.88rem; }
    .rows { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
    .row { display: flex; align-items: center; gap: 16px; padding: 10px 16px 10px 12px; }
    .thumb { width: 52px; flex: none; }
    .info { display: grid; gap: 2px; flex: 1; min-width: 0; }
    .ttl { font-family: var(--serif); font-size: 1.15rem; font-weight: 600; color: var(--ink); }
    .info .muted { font-size: 0.84rem; }
    .btns { display: flex; gap: 8px; }
    .del { color: var(--danger); }
    .skel { height: 160px; background: linear-gradient(90deg, var(--sand) 25%, var(--shimmer) 50%, var(--sand) 75%); background-size: 200% 100%; animation: shimmer 1.4s infinite; }
    @keyframes shimmer { to { background-position: -200% 0; } }
    .empty { padding: 30px; text-align: center; display: grid; gap: 10px; justify-items: center; }
    .form { padding: 24px 26px; display: grid; gap: 4px; }
    .form h2 { font-size: 1.7rem; margin-bottom: 8px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); column-gap: 18px; }
    .gen { border: 0; padding: 0; margin: 0 0 8px; }
    .gen legend { font-weight: 600; font-size: 0.9rem; margin-bottom: 8px; padding: 0; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px 4px; }
    .check { display: inline-flex; align-items: center; gap: 8px; font-size: 0.92rem; margin: 4px 0 8px; }
    .actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; }
    .pager { display: flex; align-items: center; justify-content: center; gap: 16px; font-size: 0.9rem; }
    @media (max-width: 640px) { .row { flex-wrap: wrap; } .btns { width: 100%; } }
  `,
})
export class AdminBooksPage {
  private readonly books = inject(BookService);
  private readonly api = inject(AdminService);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);

  readonly q = new FormControl('', { nonNullable: true });
  readonly pageNo = signal(1);
  readonly page = signal<BookPage | null>(null);
  readonly state = signal<'ok' | 'error'>('ok');
  readonly genres = signal<Genre[]>([]);

  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly picked = signal<string[]>([]);
  readonly busy = signal(false);
  readonly errors = signal<string[]>([]);
  readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(255)] }),
    authorName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(150)] }),
    publicationYear: new FormControl<number | null>(null),
    language: new FormControl('English', { nonNullable: true }),
    isbn: new FormControl('', { nonNullable: true, validators: [Validators.pattern(/^$|^(\d[\d\s-]{8,}[\dXx])$/)] }),
    coverUrl: new FormControl('', { nonNullable: true }),
    description: new FormControl('', { nonNullable: true }),
    isTrending: new FormControl(false, { nonNullable: true }),
  });
  readonly total = computed(() => this.page()?.total ?? 0);

  constructor() {
    this.books.genres().subscribe({ next: (g) => this.genres.set(g), error: () => this.genres.set([]) });
    this.load();
  }

  bad(name: 'title' | 'authorName' | 'isbn'): boolean { const c = this.form.controls[name]; return c.touched && c.invalid; }

  load(): void {
    this.state.set('ok');
    this.books.list({ q: this.q.value.trim() || undefined, page: this.pageNo(), limit: 10, sort: 'added' }).subscribe({
      next: (p) => this.page.set(p),
      error: () => this.state.set('error'),
    });
  }
  search(e: Event): void { e.preventDefault(); this.pageNo.set(1); this.load(); }
  go(n: number): void { this.pageNo.set(n); this.load(); }

  toggleGenre(name: string): void {
    this.picked.update((list) => (list.includes(name) ? list.filter((g) => g !== name) : list.length < 6 ? [...list, name] : list));
  }

  openNew(): void {
    this.editingId.set(null); this.picked.set([]); this.errors.set([]);
    this.form.reset({ title: '', authorName: '', publicationYear: null, language: 'English', isbn: '', coverUrl: '', description: '', isTrending: false });
    this.formOpen.set(true);
  }

  // the list only has a summary of each book: the full book (description, ISBN) is read before editing
  edit(b: BookSummary): void {
    this.books.get(b.id).subscribe({
      next: (d) => {
        this.editingId.set(d.id); this.errors.set([]); this.picked.set([...d.genres]);
        this.form.reset({ title: d.title, authorName: d.author.name, publicationYear: d.publicationYear, language: d.language, isbn: d.isbn ?? '', coverUrl: d.coverUrl ?? '', description: d.description ?? '', isTrending: d.isTrending });
        this.formOpen.set(true);
      },
      error: () => this.toasts.show('Could not open this book.', 'error'),
    });
  }
  closeForm(): void { this.formOpen.set(false); }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy()) return;
    const v = this.form.getRawValue();
    const body: BookInput = {
      title: v.title.trim(), authorName: v.authorName.trim(), description: v.description.trim() || null, isbn: v.isbn.trim() || null,
      publicationYear: v.publicationYear === null || (v.publicationYear as unknown) === '' ? null : Number(v.publicationYear),
      language: v.language.trim() || 'English', coverUrl: v.coverUrl.trim() || null, isTrending: v.isTrending, genres: this.picked(),
    };
    this.busy.set(true); this.errors.set([]);
    const id = this.editingId();
    (id ? this.api.updateBook(id, body) : this.api.createBook(body)).subscribe({
      next: () => { this.busy.set(false); this.formOpen.set(false); this.toasts.show(id ? 'Book saved.' : 'Book added.', 'success'); this.load(); },
      error: (err) => { this.busy.set(false); this.errors.set(apiErrorMessages(err)); },
    });
  }

  async remove(b: BookSummary): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Delete this book?',
      message: `“${b.title}” will disappear from the catalogue, from every shelf, and its boards, comments and collection entries will be deleted.`,
      confirmLabel: 'Delete', cancelLabel: 'Keep it',
    });
    if (!ok) return;
    this.api.deleteBook(b.id).subscribe({
      next: () => { this.toasts.show('Book deleted.', 'success'); this.load(); },
      error: () => this.toasts.show('Could not delete this book.', 'error'),
    });
  }
}
