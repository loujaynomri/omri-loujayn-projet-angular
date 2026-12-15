import { Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { apiErrorMessages } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { BoardService } from '../core/board.service';
import { ConfirmService } from '../core/confirm.service';
import { BoardComment } from '../core/models';
import { AvatarComponent } from './avatar.component';
import { ReportButtonComponent } from './report-button.component';

// Comments of a public board: list, add (login needed, owner can turn them off), delete (author, board owner, admin).
@Component({
  selector: 'app-board-comments',
  imports: [ReactiveFormsModule, RouterLink, AvatarComponent, ReportButtonComponent],
  template: `
    <section class="comments" aria-labelledby="h-comments">
      <h2 id="h-comments">Comments <span class="n">{{ comments().length }}</span></h2>

      @if (!enabled()) {
        <p class="muted note">The owner turned comments off for this board.</p>
      } @else if (auth.isAdmin()) {
        <p class="muted note">Administrators moderate the comments: they can delete them but not write them.</p>
      } @else if (auth.isLoggedIn()) {
        <form [formGroup]="form" (ngSubmit)="send()" class="form">
          <label class="sr-only" for="cmt">Write a comment</label>
          <textarea id="cmt" class="input" rows="3" maxlength="1000" formControlName="body" placeholder="Say something kind about this board…"></textarea>
          <div class="row">
            <button class="btn btn-primary btn-small" type="submit" [disabled]="form.invalid || busy()">Post comment</button>
            @for (m of errors(); track m) { <span class="error-text">{{ m }}</span> }
          </div>
        </form>
      } @else {
        <p class="muted note"><a routerLink="/login">Log in</a> to leave a comment.</p>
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
                <app-report-button targetType="board_comment" [targetId]="c.id" what="comment" [mine]="c.user.username === auth.user()?.username" />
              </span>
            </li>
          }
        </ul>
      } @else if (enabled()) {
        <p class="muted">No comments yet. Be the first!</p>
      }
    </section>
  `,
  styles: `
    .side { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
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
export class BoardCommentsComponent {
  readonly boardId = input.required<number>();
  readonly enabled = input(true);
  readonly countChange = output<number>();

  readonly auth = inject(AuthService);
  private readonly boards = inject(BoardService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly comments = signal<BoardComment[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly errors = signal<string[]>([]);
  readonly form = this.fb.group({ body: ['', [Validators.required, Validators.maxLength(1000)]] });

  constructor() {
    effect(() => {
      const id = this.boardId();
      // reload when the reader logs in or out, because "canDelete" depends on who is asking
      this.auth.user();
      untracked(() => {
        this.loading.set(true);
        this.boards.comments(id).subscribe({
          next: (list) => { this.comments.set(list); this.loading.set(false); this.countChange.emit(list.length); },
          error: () => { this.comments.set([]); this.loading.set(false); },
        });
      });
    });
  }

  send(): void {
    if (this.form.invalid) return;
    this.busy.set(true);
    this.errors.set([]);
    this.boards.addComment(this.boardId(), this.form.getRawValue().body.trim()).subscribe({
      next: (c) => { this.busy.set(false); this.comments.update((l) => [c, ...l]); this.form.reset({ body: '' }); this.countChange.emit(this.comments().length); },
      error: (e) => { this.busy.set(false); this.errors.set(apiErrorMessages(e)); },
    });
  }

  async remove(c: BoardComment): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Delete this comment?', message: 'It disappears for everyone.', confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    this.boards.deleteComment(c.id).subscribe({ next: () => { this.comments.update((l) => l.filter((x) => x.id !== c.id)); this.countChange.emit(this.comments().length); } });
  }
}
