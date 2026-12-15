import { Component, inject, input, linkedSignal, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { BoardService } from '../core/board.service';
import { CollectionService } from '../core/collection.service';
import { ToastService } from '../core/toast.service';

// A heart with a counter. Works for any public board or collection (kind). Needs a login (guests are sent to the login page).
@Component({
  selector: 'app-like-button',
  template: `
    <button type="button" class="like" [class.on]="liked()" [attr.aria-pressed]="liked()" [disabled]="busy() || auth.isAdmin()"
            [attr.aria-label]="(auth.isAdmin() ? '' : liked() ? 'Remove your like. ' : 'Like this ' + kind() + '. ') + count() + (count() === 1 ? ' like' : ' likes')" (click)="toggle($event)">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 5 6.3 5c2 0 3.5 1.1 4.2 2.4h3C14.200 6.100 15.700 5 17.700 5 21 5 23.100 8.300 21.600 11.700 19.500 16.400 12 21 12 21z" [attr.fill]="liked() ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
      <span>{{ count() }}</span>
    </button>
  `,
  styles: `
    .like { display: inline-flex; align-items: center; gap: 6px; border: 1.5px solid var(--sand-dark); border-radius: 999px; background: var(--paper); padding: 5px 12px; color: var(--muted); cursor: pointer; font: inherit; font-size: 0.9rem; font-weight: 600; transition: transform 0.15s, color 0.15s; }
    .like:hover { color: var(--accent); border-color: var(--accent); }
    .like.on { color: var(--accent); border-color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, var(--paper)); }
    .like:active { transform: scale(0.94); }
  `,
})
export class LikeButtonComponent {
  readonly boardId = input.required<number>();   // the id of the board, or of the collection when kind is 'collection'
  readonly kind = input<'board' | 'collection'>('board');
  readonly startLiked = input(false);
  readonly startCount = input(0);
  // start from the values given by the parent, then follow the reader's clicks
  readonly liked = linkedSignal(() => this.startLiked());
  readonly count = linkedSignal(() => this.startCount());
  readonly changed = output<{ liked: boolean; likeCount: number }>();
  readonly busy = signal(false);

  private readonly boards = inject(BoardService);
  private readonly collections = inject(CollectionService);
  readonly auth = inject(AuthService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  toggle(e: Event): void {
    e.preventDefault(); e.stopPropagation(); // the button may sit inside a clickable card
    if (!this.auth.isLoggedIn()) { this.toasts.show('Log in to like a ' + this.kind() + '.', 'info'); this.router.navigate(['/login']); return; }
    this.busy.set(true);
    const api = this.kind() === 'collection' ? this.collections : this.boards;
    const call = this.liked() ? api.unlike(this.boardId()) : api.like(this.boardId());
    call.subscribe({
      next: (r) => { this.busy.set(false); this.liked.set(r.liked); this.count.set(r.likeCount); this.changed.emit(r); },
      error: () => { this.busy.set(false); this.toasts.show('Could not save your like.', 'error'); },
    });
  }
}
