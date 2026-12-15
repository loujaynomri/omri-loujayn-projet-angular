import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

// The two pages of the administrator: the reports (and numbers) and the catalogue of books.
@Component({
  selector: 'app-admin-tabs',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="tabs" aria-label="Administration">
      <a routerLink="/admin" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }">Reports</a>
      <a routerLink="/admin/books" routerLinkActive="on">Books</a>
    </nav>
  `,
  styles: `
    .tabs { display: inline-flex; padding: 4px; border-radius: 999px; background: var(--pill); }
    a { padding: 7px 20px; border-radius: 999px; font-weight: 600; font-size: 0.9rem; color: var(--muted); }
    a:hover { text-decoration: none; color: var(--ink); }
    a.on { background: var(--btn); color: #fbf5e8; }
  `,
})
export class AdminTabsComponent {}
