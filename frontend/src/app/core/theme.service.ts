import { Injectable, computed, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';
export type LightStyle = 'sage' | 'blue';

const MODE_KEY = 'curio_theme';
const STYLE_KEY = 'curio_light_style';

const read = (key: string): string | null => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string): void => { try { localStorage.setItem(key, value); } catch { /* storage unavailable */ } };

// Light / dark mode, plus the desk of the light mode (cream paper or blue linen).
// The choice is saved in the browser and written on <html> as data-theme / data-light (styles.scss does the rest).
// index.html applies the saved choice before the first paint, so there is no flash.
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly mode = signal<ThemeMode>(read(MODE_KEY) === 'dark' ? 'dark' : 'light');
  readonly lightStyle = signal<LightStyle>(read(STYLE_KEY) === 'blue' ? 'blue' : 'sage');
  readonly isDark = computed(() => this.mode() === 'dark');

  constructor() { this.apply(); }

  setMode(mode: ThemeMode): void { this.mode.set(mode); write(MODE_KEY, mode); this.apply(); }
  toggle(): void { this.setMode(this.isDark() ? 'light' : 'dark'); }
  setLightStyle(style: LightStyle): void { this.lightStyle.set(style); write(STYLE_KEY, style); this.apply(); }

  private apply(): void {
    const root = document.documentElement;
    root.dataset['theme'] = this.mode();
    root.dataset['light'] = this.lightStyle();
    const color = this.isDark() ? '#261c15' : '#5a3f30';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }
}
