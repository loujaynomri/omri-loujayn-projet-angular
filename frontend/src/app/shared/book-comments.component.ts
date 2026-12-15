import { Component, inject, input, signal, effect, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { apiErrorMessages } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { BookService } from '../core/book.service';
import { ConfirmService } from '../core/confirm.service';
import { BoardComment } from '../core/models';
import { AvatarComponent } from './avatar.component';
import { ReportButtonComponent } from './report-button.component';

// The discussion under a book. EVERYBODY can read it; only readers with an account can write.
@Component({
  selector: 'app-book-comments',
  imports: [ReactiveFormsModule, RouterLink, AvatarComponent, ReportButtonComponent],
  template: `
    <section class="comments" aria-labelledby="h-bc">
      <h2 id="h-bc">Discussion <span class="n">{{ comments().length }}</span></h2>

      @if (auth.isAdmin()) {
        <p class="muted note">Administrators moderate the discussion: they can delete comments but not write them.</p>
      } @else if (auth.isLoggedIn()) {
        <form [formGroup]="form" (ngSubmit)="send()" class="form">
          <label class="sr-only" for="bc-body">Write a comment</label>
          <textarea id="bc-body" class="input" rows="3" maxlength="1000" formControlName="body" placeholder="What do you think of this book?"></textarea>
          <div class="row">
            <button class="btn btn-primary btn-small" type="submit" [disabled]="form.invalid || busy()">Post comment</button>
            @for (m of errors(); track m) { <span class="error-text">{{ m }}</span> }
          </div>
        </form>
      } @else {
        <p class="muted note">You can read everything. To join the discussion, <a routerLink="/login" [queryParams]="{ returnUrl: '/books/' + bookId() }">log in</a> or <a routerLink="/register" [queryParams]="{ returnUrl: '/books/' + bookId() }">create an account</a>.</p>
      }

      @if (loading()) {
        <p class="muted" aria-busy="true">Loading comments…</p>
      } @else if (comments().length) {
        <ul class="list">
          @for (c of comments(); track c.id) {
            <li class="card c">
              <app-avatar [username]="c.user.username" [size]="34" />
              <div class="main">
                <p class="who"><a [routerLink]="['/profile', c.user.username]"><strong>{{ c.user.username }}</strong></a> <span class="muted">{{ c.createdAt.slice(0, 10) }}</span></p>
                <p class="txt">{{ c.body }}</p>
              </div>
              <span class="side">
                @if (c.canDelete) { <button type="button" class="del" (click)="remove(c)" [attr.aria-label]="'Delete the comment of ' + c.user.username">Delete</button> }
                <app-report-button targetType="book_comment" [targetId]="c.id" what="comment" [mine]="c.user.username === auth.user()?.username" />
              </span>
            </li>
          }
        </ul>
      } @else {
        <p class="muted">No comments yet. Be the first!</p>
      }
    </section>
  `,
  styles: `
    .side { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
    :host { display: block; }
    h2 { font-size: 2.1rem; margin-bottom: 16px; }
    .n { background: var(--sand); border-radius: 999px; padding: 1px 10px; font-size: 0.85rem; margin-left: 6px; font-family: var(--sans); }
    .form { display: grid; gap: 10px; margin-bottom: 18px; max-width: 46em; }
    .row { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .note { margin: 0 0 16px; }
    .list { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; max-width: 46em; }
    .c { padding: 12px 16px; display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: start; }
    .who { margin: 0; font-size: 0.9rem; display: flex; gap: 10px; align-items: baseline; }
    .txt { margin: 2px 0 0; white-space: pre-line; overflow-wrap: anywhere; }
    .del { background: none; border: 0; color: var(--danger); text-decoration: underline; cursor: pointer; font: inherit; font-size: 0.82rem; padding: 0; }
    .sr-only { position: absolute; left: -999px; }
  `,
})
export class BookCommentsComponent {
  readonly bookId = input.required<number>();

  readonly auth = inject(AuthService);
  private readonly books = inject(BookService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly comments = signal<BoardComment[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly errors = signal<string[]>([]);
  readonly form = this.fb.group({ body: ['', [Validators.required, Validators.maxLength(1000)]] });

  constructor() {
    effect(() => {
      const id = this.bookId();
      this.auth.user(); // reload at login / logout: "canDelete" depends on who is asking
      untracked(() => {
        this.loading.set(true);
        this.books.comments(id).subscribe({
          next: (list) => { this.comments.set(list); this.loading.set(false); },
          error: () => { this.comments.set([]); this.loading.set(false); },
        });
      });
    });
  }

  send(): void {
    if (this.form.invalid) return;
    this.busy.set(true);
    this.errors.set([]);
    this.books.addComment(this.bookId(), this.form.getRawValue().body.trim()).subscribe({
      next: (c) => { this.busy.set(false); this.comments.update((l) => [c, ...l]); this.form.reset({ body: '' }); },
      error: (e) => { this.busy.set(false); this.errors.set(apiErrorMessages(e)); },
    });
  }

  async remove(c: BoardComment): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Delete this comment?', message: 'It disappears for everyone.', confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    this.books.deleteComment(this.bookId(), c.id).subscribe({ next: () => this.comments.update((l) => l.filter((x) => x.id !== c.id)) });
  }
}
