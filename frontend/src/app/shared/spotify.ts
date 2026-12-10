import { AbstractControl, ValidationErrors } from '@angular/forms';

const SPOTIFY = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist)\/([A-Za-z0-9]+)/;

// https://open.spotify.com/playlist/37i9...?si=abc  ->  https://open.spotify.com/embed/playlist/37i9...
// Returns null when the link is not a Spotify track, album or playlist (so nothing else is ever put in an iframe).
export function spotifyEmbedUrl(link: string | null | undefined): string | null {
  const m = (link ?? '').trim().match(SPOTIFY);
  return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : null;
}

// Custom validator 6: the field must hold a Spotify track, album or playlist link (empty is left to "required")
export function spotifyLink(control: AbstractControl): ValidationErrors | null {
  const v = (control.value as string | null)?.trim();
  return !v || SPOTIFY.test(v) ? null : { spotifyLink: true };
}

// Custom validator 7: an optional Pinterest link (pinterest.com or pin.it)
export function pinterestLink(control: AbstractControl): ValidationErrors | null {
  const v = (control.value as string | null)?.trim();
  return !v || /^https?:\/\/([\w-]+\.)*(pinterest\.com|pin\.it)(\/|$)/i.test(v) ? null : { pinterestLink: true };
}
