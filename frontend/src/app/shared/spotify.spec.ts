import { FormControl } from '@angular/forms';
import { pinterestLink, spotifyEmbedUrl, spotifyLink } from './spotify';

describe('spotify helpers', () => {
  it('turns a share link into an embed link and drops tracking parameters', () => {
    expect(spotifyEmbedUrl('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc')).toBe('https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M');
    expect(spotifyEmbedUrl('https://open.spotify.com/intl-fr/track/abc123')).toBe('https://open.spotify.com/embed/track/abc123');
  });
  it('never builds an embed for another site', () => {
    expect(spotifyEmbedUrl('https://evil.com/open.spotify.com/track/abc')).toBeNull();
    expect(spotifyEmbedUrl('javascript:alert(1)')).toBeNull();
    expect(spotifyEmbedUrl(null)).toBeNull();
  });
  it('spotifyLink validator accepts Spotify links and empty values, refuses the rest', () => {
    expect(spotifyLink(new FormControl('https://open.spotify.com/album/xyz'))).toBeNull();
    expect(spotifyLink(new FormControl(''))).toBeNull();
    expect(spotifyLink(new FormControl('https://youtube.com/watch?v=1'))).toEqual({ spotifyLink: true });
  });
  it('pinterestLink validator accepts pinterest.com and pin.it only', () => {
    expect(pinterestLink(new FormControl('https://www.pinterest.com/me/books/'))).toBeNull();
    expect(pinterestLink(new FormControl('https://pin.it/abc'))).toBeNull();
    expect(pinterestLink(new FormControl('https://notpinterest.com/x'))).toEqual({ pinterestLink: true });
  });
});
