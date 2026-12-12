import { Component, EventEmitter, Input, Output, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { of, switchMap } from 'rxjs';
import { toObservable } from '@angular/core/rxjs-interop';
import { BoardSoundtrack, SpotifyMeta } from '../core/models';
import { SpotifyService } from '../core/spotify.service';
import { spotifyEmbedUrl } from './spotify';

// A soft, Notion-style card for a song, album or playlist. Its colours come from the cover (the API finds the main colour),
// and the real Spotify player opens inside it with "Listen here".
@Component({
  selector: 'app-playlist-card',
  template: `
    <article class="pl" [style.--accent]="accent()">
      <div class="top">
        <div class="art" aria-hidden="true">
          @if (meta()?.thumbnailUrl; as img) { <img [src]="img" alt="" loading="lazy" referrerpolicy="no-referrer" /> } @else { <span class="note">♪</span> }
        </div>
        <div class="txt">
          <span class="kind">{{ kindLabel() }}</span>
          <h3>{{ heading() }}</h3>
          @if (song.description) { <p>{{ song.description }}</p> }
        </div>
      </div>

      <div class="actions">
        @if (src) { <button type="button" class="listen" (click)="open.set(!open())" [attr.aria-expanded]="open()">{{ open() ? 'Hide the player' : '▶ Listen here' }}</button> }
        <a [href]="song.spotifyUrl" target="_blank" rel="noopener noreferrer">Open in Spotify ↗</a>
        @if (editable) { <button type="button" class="del" (click)="remove.emit(song)">Delete</button> }
      </div>

      @if (open() && src) {
        <iframe [src]="src" [height]="song.mediaType === 'track' ? 152 : 352" title="Spotify player" loading="lazy" allow="encrypted-media; clipboard-write" allowfullscreen></iframe>
      }
    </article>
  `,
  styles: `
    .pl { --accent: #8b7d6b; display: grid; gap: 12px; padding: 14px; border-radius: 16px; color: var(--ink);
      background: color-mix(in srgb, var(--accent) 13%, var(--paper));
      border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--sand));
      box-shadow: var(--shadow); transition: background-color 0.3s, border-color 0.3s; }
    .top { display: grid; grid-template-columns: 76px 1fr; gap: 14px; align-items: center; }
    .art { width: 76px; height: 76px; border-radius: 10px; overflow: hidden; display: grid; place-items: center; background: color-mix(in srgb, var(--accent) 30%, var(--paper));
      box-shadow: 0 6px 16px color-mix(in srgb, var(--accent) 38%, transparent); }
    .art img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .note { font-size: 2rem; color: color-mix(in srgb, var(--accent) 80%, var(--ink)); }
    .txt { min-width: 0; display: grid; gap: 3px; justify-items: start; }
    .kind { font-size: 0.68rem; letter-spacing: 0.12em; text-transform: uppercase; font-weight: 700; padding: 2px 9px; border-radius: 999px;
      background: color-mix(in srgb, var(--accent) 20%, transparent); color: color-mix(in srgb, var(--accent) 75%, var(--ink)); }
    h3 { font-size: 1.1rem; margin: 0; overflow-wrap: anywhere; color: var(--ink); }
    p { margin: 0; color: var(--muted); font-size: 0.88rem; overflow-wrap: anywhere; }
    .actions { display: flex; align-items: center; flex-wrap: wrap; gap: 14px; font-size: 0.86rem; }
    .listen { background: var(--accent); color: #fff; border: 0; border-radius: 999px; padding: 7px 16px; font: inherit; font-weight: 600; cursor: pointer; }
    .listen:hover { filter: brightness(0.92); }
    .actions a { color: color-mix(in srgb, var(--accent) 80%, var(--ink)); font-weight: 600; }
    .del { margin-left: auto; background: none; border: 0; color: var(--danger); text-decoration: underline; cursor: pointer; font: inherit; padding: 0; }
    iframe { width: 100%; border: 0; border-radius: 12px; display: block; }
  `,
})
export class PlaylistCardComponent {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly spotify = inject(SpotifyService);
  src: SafeResourceUrl | null = null;
  readonly open = signal(false);

  private readonly current = signal<BoardSoundtrack | null>(null);
  readonly meta = toSignal(toObservable(this.current).pipe(switchMap((s) => (s ? this.spotify.meta(s.spotifyUrl) : of(null)))), { initialValue: null as SpotifyMeta | null });

  @Input({ required: true }) set soundtrack(s: BoardSoundtrack) {
    this.song = s;
    this.current.set(s);
    // only a link that passes the Spotify check is ever allowed into an iframe
    const url = spotifyEmbedUrl(s.spotifyUrl);
    this.src = url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
    this.open.set(s.mediaType === 'track'); // a single song shows its player, albums and playlists stay folded
  }
  song!: BoardSoundtrack;
  @Input() editable = false;
  @Output() remove = new EventEmitter<BoardSoundtrack>();

  readonly kindLabel = computed(() => ({ track: 'Song', album: 'Album', playlist: 'Playlist' })[this.current()?.mediaType ?? 'track']);
  readonly heading = computed(() => this.current()?.title || this.meta()?.title || `Spotify ${this.current()?.mediaType ?? 'track'}`);
  // the colour of the cover; without it, a calm colour taken from the link itself (so a card always keeps the same colour)
  readonly accent = computed(() => {
    const a = this.meta()?.accent;
    if (a && /^#[0-9a-f]{6}$/i.test(a)) return a;
    const key = this.current()?.spotifyUrl ?? '';
    let h = 0;
    for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 360;
    return `hsl(${h} 32% 46%)`;
  });
}
