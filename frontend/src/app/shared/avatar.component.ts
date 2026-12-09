import { Component, computed, input } from '@angular/core';

// Which letter set to use: 'vintage' (tiles, patches) or 'collage' (paper cut-outs). Files: public/avatars/<set>/<letter>.png
export const AVATAR_SET: 'vintage' | 'collage' = 'vintage';

// Profile picture = the first letter of the username, drawn with one of the letter images.
// If the name starts with a digit or "_", a simple round badge shows that character instead.
@Component({
  selector: 'app-avatar',
  template: `
    @if (letterFile(); as file) {
      <img class="tile" [src]="file" alt="" [style.width.px]="size()" [style.height.px]="size()" />
    } @else {
      <span class="badge" aria-hidden="true" [style.width.px]="size()" [style.height.px]="size()" [style.font-size.px]="size() * 0.5">{{ first() }}</span>
    }
  `,
  styles: `
    :host { display: inline-flex; flex: none; }
    .tile { object-fit: contain; filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.28)); }
    .badge { border-radius: 50%; background: var(--olive); color: #fff; display: grid; place-items: center; font-weight: 700; text-transform: uppercase; }
  `,
})
export class AvatarComponent {
  readonly username = input.required<string>();
  readonly size = input(36);
  readonly first = computed(() => this.username().trim().charAt(0));
  readonly letterFile = computed(() => {
    const c = this.first().toLowerCase();
    return /^[a-z]$/.test(c) ? `/avatars/${AVATAR_SET}/${c}.png` : null;
  });
}
