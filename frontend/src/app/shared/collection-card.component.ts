import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CollectionCard } from '../core/models';
import { AvatarComponent } from './avatar.component';
import { CoverComponent } from './cover.component';
import { LikeButtonComponent } from './like-button.component';

// One collection in a grid: a little fan of book covers (or its own picture), title, owner, number of books and likes.
@Component({
  selector: 'app-collection-card',
  imports: [RouterLink, AvatarComponent, CoverComponent, LikeButtonComponent],
  template: `
    <article class="card cc taped">
      <a [routerLink]="['/collections', collection().id]" class="media" [attr.aria-label]="'Open the collection ' + collection().title">
        @if (collection().coverUrl) {
          <img [src]="collection().coverUrl" alt="" loading="lazy" referrerpolicy="no-referrer" />
        } @else if (collection().covers.length) {
          <div class="fan" aria-hidden="true">
            @for (b of collection().covers; track b.id; let i = $index) {
              <span class="c" [style.--r]="rot[i]" [style.--y]="lift[i]" [style.z-index]="i"><app-cover [url]="b.coverUrl" [title]="b.title" /></span>
            }
          </div>
        } @else {
          <p class="none">No books yet</p>
        }
      </a>
      <div class="body">
        <h3><a [routerLink]="['/collections', collection().id]">{{ collection().title }}</a></h3>
        @if (collection().description) { <p class="desc">{{ collection().description }}</p> }
        <p class="meta">
          <span class="count">{{ collection().bookCount }} {{ collection().bookCount === 1 ? 'book' : 'books' }}</span>
          @if (collection().visibility === 'private') { <span class="chip priv">Private</span> }
        </p>
        <div class="foot">
          <a class="who" [routerLink]="['/profile', collection().owner.username]" [attr.aria-label]="'Profile of ' + collection().owner.username">
            <app-avatar [username]="collection().owner.username" [size]="26" /> {{ collection().owner.username }}
          </a>
          @if (collection().visibility === 'public') {
            <app-like-button kind="collection" [boardId]="collection().id" [startLiked]="collection().likedByMe" [startCount]="collection().likeCount" />
          }
        </div>
      </div>
    </article>
  `,
  styles: `
    :host { display: block; }
    .cc { display: grid; transform: rotate(var(--tilt, 0deg)); transition: transform 0.2s ease; padding: 10px 10px 0; }
    :host(:nth-child(3n + 1)) { --tilt: -0.8deg; }
    :host(:nth-child(3n + 2)) { --tilt: 0.6deg; }
    .cc:hover { transform: rotate(0deg) translateY(-4px); }
    .media { display: grid; place-items: center; min-height: 170px; background: var(--sand); border-radius: 2px; overflow: hidden; }
    .media img { width: 100%; display: block; max-height: 240px; object-fit: cover; }
    /* the covers lean on each other like books on a desk */
    .fan { display: flex; justify-content: center; align-items: flex-end; padding: 26px 12px 18px; }
    .c { width: 70px; margin-left: -20px; transform: translateY(var(--y, 0)) rotate(var(--r, 0deg)); transition: transform 0.2s; }
    .c:first-child { margin-left: 0; }
    .cc:hover .c { transform: translateY(calc(var(--y, 0px) - 4px)) rotate(var(--r, 0deg)); }
    .none { margin: 0; font-family: var(--serif); font-style: italic; color: var(--muted); }
    .body { padding: 14px 6px 14px; display: grid; gap: 6px; }
    h3 { font-size: 1.4rem; margin: 0; overflow-wrap: anywhere; }
    h3 a { color: var(--ink); }
    .desc { margin: 0; font-size: 0.88rem; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .meta { margin: 0; display: flex; align-items: center; gap: 8px; font-size: 0.86rem; font-weight: 600; }
    .priv { font-size: 0.72rem; padding: 1px 9px; }
    .foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 6px; flex-wrap: wrap; }
    .who { display: inline-flex; align-items: center; gap: 8px; font-size: 0.88rem; color: var(--muted); }
    .who:hover { color: var(--accent); }
  `,
})
export class CollectionCardComponent {
  readonly collection = input.required<CollectionCard>();
  protected readonly rot = ['-8deg', '-3deg', '3deg', '8deg'];
  protected readonly lift = ['6px', '0px', '2px', '8px'];
}
