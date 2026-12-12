import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, pairwise, startWith } from 'rxjs';
import { FooterComponent } from './layout/footer.component';
import { NavbarComponent } from './layout/navbar.component';
import { ConfirmDialogComponent } from './layout/confirm-dialog.component';
import { ToastsComponent } from './layout/toasts.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, FooterComponent, ToastsComponent, ConfirmDialogComponent],
  templateUrl: './app.html',
})
export class App {
  // the settings page is one single screen: the footer would only make it scroll
  readonly hideFooter = signal(false);

  constructor() {
    // Scroll back to the top when the PAGE changes (not when only the filters in the URL change).
    const router = inject(Router);
    router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe((e) => this.hideFooter.set(e.urlAfterRedirects.split('?')[0].startsWith('/settings')));
    router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects.split('?')[0]),
      startWith(''),
      pairwise(),
      filter(([before, after]) => before !== after),
      takeUntilDestroyed(),
    ).subscribe(() => window.scrollTo({ top: 0 }));
  }
}
