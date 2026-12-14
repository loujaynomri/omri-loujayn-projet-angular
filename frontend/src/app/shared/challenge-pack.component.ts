import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChallengeBook } from '../core/models';
import { CoverComponent } from './cover.component';

// "Starter pack": the books of the year, sealed in a blister pack like a toy on a shop hook.
@Component({
  selector: 'app-challenge-pack',
  imports: [RouterLink, CoverComponent],
  template: `
    <section class="pack" [attr.aria-label]="year() + ' starter pack'">
      <span class="hole" aria-hidden="true"></span>
      <span class="burst" aria-hidden="true"><b>{{ total() }}</b>{{ total() === 1 ? 'book' : 'books' }}</span>
      <h2>{{ year() }} starter pack</h2>
      <p class="sub">The books I finished this year</p>

      <div class="window">
        @if (shown().length) {
          @for (b of shown(); track b.id; let i = $index) {
            <a class="item" [routerLink]="['/books', b.id]" [queryParams]="{ view: 'mine' }" [style.--r]="rot[i % rot.length] + 'deg'" [style.--x]="off[i % off.length] + 'px'" [attr.aria-label]="b.title + ' by ' + b.author">
              <app-cover [url]="b.coverUrl" [title]="b.title" />
            </a>
          }
          @if (more() > 0) { <p class="more">+ {{ more() }} more in your library</p> }
        } @else {
          <p class="empty">Nothing here yet. Every book you mark as Read in {{ year() }} lands in this pack.</p>
        }
      </div>
    </section>
  `,
  styles: `
    .pack { position: relative; padding: 46px 30px 30px; border-radius: 26px; text-align: center; color: #f3ead6; background: linear-gradient(165deg, #43647c, #2d485d); box-shadow: 0 24px 36px -20px rgba(15, 25, 35, 0.8); }
    .hole { position: absolute; top: 14px; left: 50%; width: 76px; height: 20px; margin-left: -38px; border-radius: 999px; background: var(--ivory); box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.35); }
    h2 { font-family: var(--serif); font-style: italic; font-weight: 500; font-size: clamp(2rem, 4vw, 2.8rem); color: #fbf5e8; }
    .sub { font-size: 0.8rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; margin-top: 4px; color: #d7e0e6; }
    .burst { position: absolute; top: -16px; right: -10px; width: 92px; height: 92px; display: grid; align-content: center; justify-items: center; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; line-height: 1; color: #fbf5e8; background: var(--burgundy, #7d3140); transform: rotate(10deg);
      clip-path: polygon(50% 0, 58% 8%, 69% 3%, 74% 14%, 86% 14%, 86% 26%, 97% 31%, 92% 42%, 100% 50%, 92% 58%, 97% 69%, 86% 74%, 86% 86%, 74% 86%, 69% 97%, 58% 92%, 50% 100%, 42% 92%, 31% 97%, 26% 86%, 14% 86%, 14% 74%, 3% 69%, 8% 58%, 0 50%, 8% 42%, 3% 31%, 14% 26%, 14% 14%, 26% 14%, 31% 3%, 42% 8%); }
    .burst b { font-family: var(--serif); font-size: 1.8rem; font-weight: 600; }
    /* the plastic: a lighter window with a diagonal shine */
    .window { position: relative; margin-top: 22px; padding: 28px 22px 26px; border-radius: 18px; border: 8px solid #7d3140; min-height: 200px; display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 18px 22px;
      background: linear-gradient(115deg, rgba(255, 255, 255, 0.16) 0 18%, transparent 18% 30%, rgba(255, 255, 255, 0.1) 30% 36%, transparent 36%), rgba(210, 190, 185, 0.34); }
    .item { display: block; width: 78px; transform: translateX(var(--x)) rotate(var(--r)); transition: transform 0.2s; }
    .item:hover { transform: translateX(var(--x)) rotate(0deg) translateY(-6px) scale(1.06); z-index: 2; }
    .more, .empty { width: 100%; font-size: 0.9rem; color: #f3ead6; }
    .empty { max-width: 26em; margin: 0 auto; }
    @media (max-width: 560px) { .pack { padding: 44px 16px 22px; } .item { width: 62px; } .burst { right: -4px; } }
  `,
})
export class ChallengePackComponent {
  readonly year = input.required<number>();
  readonly books = input.required<ChallengeBook[]>();
  readonly total = computed(() => this.books().length);
  readonly shown = computed(() => this.books().slice(0, 9));
  readonly more = computed(() => Math.max(0, this.books().length - 9));
  // every book lies a little differently
  readonly rot = [-9, 6, -4, 11, -12, 3, 8, -6, 5];
  readonly off = [0, 6, -4, 8, -6, 4, -8, 2, 6];
}
