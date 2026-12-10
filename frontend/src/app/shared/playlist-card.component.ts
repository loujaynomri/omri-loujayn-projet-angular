import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { BoardSoundtrack } from '../core/models';
import { spotifyEmbedUrl } from './spotify';

// A dark Spotify card with the real player (embed) inside.
@Component({
  selector: 'app-playlist-card',
  template: `
    <article class="pl">
      <header>
        <span class="kind">{{ song.mediaType }}</span>
        @if (song.title) { <h3>{{ song.title }}</h3> }
        @if (song.description) { <p>{{ song.description }}</p> }
      </header>
      @if (src) {
        <iframe [src]="src" [height]="song.mediaType === 'track' ? 152 : 352" title="Spotify player" loading="lazy"
                allow="encrypted-media; clipboard-write" allowfullscreen></iframe>
      }
      <footer>
        <a [href]="song.spotifyUrl" target="_blank" rel="noopener noreferrer">Open in Spotify</a>
        @if (editable) { <button type="button" (click)="remove.emit(song)">Delete</button> }
      </footer>
    </article>
  `,
  styles: `
    .pl { background: #121212; color: #fff; border-radius: 16px; padding: 18px; display: grid; gap: 12px; box-shadow: var(--shadow-lift); }
    .kind { font-size: 0.7rem; letter-spacing: 0.14em; text-transform: uppercase; color: #1ed760; font-weight: 700; }
    h3 { color: #fff; font-size: 1.15rem; margin-top: 2px; }
    p { margin: 4px 0 0; color: #b3b3b3; font-size: 0.9rem; }
    iframe { width: 100%; border: 0; border-radius: 12px; display: block; }
    footer { display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: 0.85rem; }
    footer a { color: #1ed760; }
    footer button { background: none; border: 0; color: #f08a82; text-decoration: underline; cursor: pointer; font: inherit; padding: 0; }
  `,
})
export class PlaylistCardComponent {
  private readonly sanitizer = inject(DomSanitizer);
  src: SafeResourceUrl | null = null;

  @Input({ required: true }) set soundtrack(s: BoardSoundtrack) {
    this.song = s;
    // only a link that passes the Spotify check is ever allowed into an iframe
    const url = spotifyEmbedUrl(s.spotifyUrl);
    this.src = url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  }
  song!: BoardSoundtrack;
  @Input() editable = false;
  @Output() remove = new EventEmitter<BoardSoundtrack>();
}
