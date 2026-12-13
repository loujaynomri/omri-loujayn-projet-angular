import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => { localStorage.clear(); TestBed.configureTestingModule({}); });

  it('starts light + beige and writes it on <html>', () => {
    const t = TestBed.inject(ThemeService);
    expect(t.isDark()).toBe(false);
    expect(document.documentElement.dataset['theme']).toBe('light');
    expect(document.documentElement.dataset['light']).toBe('sage');
  });

  it('toggles to dark and remembers it', () => {
    const t = TestBed.inject(ThemeService);
    t.toggle();
    expect(t.isDark()).toBe(true);
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('curio_theme')).toBe('dark');
  });

  it('switches the light desk to blue linen', () => {
    const t = TestBed.inject(ThemeService);
    t.setLightStyle('blue');
    expect(document.documentElement.dataset['light']).toBe('blue');
  });
});
