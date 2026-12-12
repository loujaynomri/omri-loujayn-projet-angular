import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BoardCard } from '../core/models';
import { AvatarComponent } from './avatar.component';
import { CoverComponent } from './cover.component';
import { LikeButtonComponent } from './like-button.component';

// One public board in a grid: its first picture (or the book cover), title, book, owner, likes and comments.
@Component({
  selector: 'app-board-card',
  imports: [RouterLink, AvatarComponent, CoverComponent, LikeButtonComponent],
  template: `
    <article class="card bc">
      <a [routerLink]="['/boards', board().id]" class="media" [attr.aria-label]="'Open the board ' + board().title">
        @if (board().firstImage) {
          <img [src]="board().firstImage" [alt]="''" loading="lazy" />
        } @else {
          <div class="cover"><app-cover [url]="board().book.coverUrl" [title]="board().book.title" /></div>
        }
      </a>
      <div class="body">
        <h3><a [routerLink]="['/boards', board().id]">{{ board().title }}</a></h3>
        <p class="book">{{ board().book.title }} <span class="muted">by {{ board().book.author }}</span></p>
        @if (board().description) { <p class="desc">{{ board().description }}</p> }
        <div class="foot">
          <a class="who" [routerLink]="['/profile', board().owner.username]" [attr.aria-label]="'Profile of ' + board().owner.username"><app-avatar [username]="board().owner.username" [size]="26" /> {{ board().owner.username }}</a>
          <span class="stats">
            <app-like-button [boardId]="board().id" [startLiked]="board().likedByMe" [startCount]="board().likeCount" />
            <span class="muted small" [attr.aria-label]="board().commentCount + ' comments'">💬 {{ board().commentCount }}</span>
          </span>
        </div>
      </div>
    </article>
  `,
  styles: `
    .bc { overflow: hidden; display: grid; }
    .media { display: block; background: var(--sand); }
    .media img { width: 100%; display: block; max-height: 320px; object-fit: cover; }
    .cover { width: 120px; margin: 22px auto; }
    .body { padding: 14px 16px 16px; display: grid; gap: 6px; }
    h3 { font-size: 1.15rem; margin: 0; }
    h3 a { color: var(--ink); }
    .book { margin: 0; font-size: 0.9rem; font-weight: 600; }
    .desc { margin: 0; font-size: 0.88rem; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 6px; flex-wrap: wrap; }
    .who { display: inline-flex; align-items: center; gap: 8px; font-size: 0.85rem; color: var(--muted); }
    .who:hover { color: var(--wine); }
    .stats { display: inline-flex; align-items: center; gap: 10px; }
    .small { font-size: 0.85rem; }
  `,
})
export class BoardCardComponent {
  readonly board = input.required<BoardCard>();
}
