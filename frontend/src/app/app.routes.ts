import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard, readerGuard } from './core/guards';

// Every page is loaded on demand (lazy loading), so the first download stays small.
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Curio · Discover',
    loadComponent: () => import('./pages/discover/discover.page').then((m) => m.DiscoverPage),
  },
  { path: 'discover', redirectTo: '', pathMatch: 'full' },
  {
    path: 'books/:id',
    title: 'Book · Curio',
    loadComponent: () => import('./pages/book-detail/book-detail.page').then((m) => m.BookDetailPage),
  },
  {
    path: 'boards/:id',
    title: 'Board · Curio',
    loadComponent: () => import('./pages/board/board.page').then((m) => m.BoardPage),
  },
  {
    path: 'authors/:name',
    title: 'Author · Curio',
    loadComponent: () => import('./pages/author/author.page').then((m) => m.AuthorPage),
  },
  {
    path: 'community',
    title: 'Community · Curio',
    loadComponent: () => import('./pages/community/community.page').then((m) => m.CommunityPage),
  },
  {
    path: 'collections',
    title: 'Collections · Curio',
    loadComponent: () => import('./pages/collections/collections.page').then((m) => m.CollectionsPage),
  },
  {
    path: 'collections/:id',
    title: 'Collection · Curio',
    loadComponent: () => import('./pages/collection-detail/collection-detail.page').then((m) => m.CollectionDetailPage),
  },
  {
    path: 'profile/:username',
    title: 'Reader · Curio',
    loadComponent: () => import('./pages/reader-profile/reader-profile.page').then((m) => m.ReaderProfilePage),
  },
  {
    path: 'library/read/:year/:month',
    title: 'Read this month · Curio',
    canActivate: [readerGuard],
    loadComponent: () => import('./pages/library-month/library-month.page').then((m) => m.LibraryMonthPage),
  },
  {
    path: 'library',
    title: 'My library · Curio',
    canActivate: [readerGuard],
    loadComponent: () => import('./pages/library/library.page').then((m) => m.LibraryPage),
  },
  {
    path: 'challenge',
    title: 'Reading challenge · Curio',
    canActivate: [readerGuard],
    loadComponent: () => import('./pages/challenge/challenge.page').then((m) => m.ChallengePage),
  },
  {
    path: 'admin',
    title: 'Moderation · Curio',
    canActivate: [adminGuard],
    loadComponent: () => import('./pages/admin/admin-reports.page').then((m) => m.AdminReportsPage),
  },
  {
    path: 'admin/books',
    title: 'Books · Curio',
    canActivate: [adminGuard],
    loadComponent: () => import('./pages/admin/admin-books.page').then((m) => m.AdminBooksPage),
  },
  {
    path: 'settings',
    title: 'Profile & settings · Curio',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/settings/settings.page').then((m) => m.SettingsPage),
  },
  { path: 'profile', redirectTo: 'settings', pathMatch: 'full' },
  {
    path: 'login',
    title: 'Log in · Curio',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    title: 'Join Curio',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/register/register.page').then((m) => m.RegisterPage),
  },
  {
    path: '**',
    title: 'Page not found · Curio',
    loadComponent: () => import('./pages/not-found/not-found.page').then((m) => m.NotFoundPage),
  },
];
