import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AdminReport, AdminStats, BookDetail, ReportPage, ReportStatus, ReportTarget } from './models';

export interface BookInput {
  title: string; authorName: string; description?: string | null; isbn?: string | null; publicationYear?: number | null;
  language?: string; coverUrl?: string | null; isTrending?: boolean; genres?: string[];
}

// Everything the administrator does: read the reports, decide them, and manage the catalogue of books.
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);

  stats(): Observable<AdminStats> { return this.http.get<AdminStats>('/api/admin/stats'); }

  reports(filter: { status: ReportStatus | 'all'; type?: ReportTarget | ''; page: number; limit?: number }): Observable<ReportPage> {
    let params = new HttpParams().set('status', filter.status).set('page', filter.page).set('limit', filter.limit ?? 8);
    if (filter.type) params = params.set('type', filter.type);
    return this.http.get<ReportPage>('/api/admin/reports', { params });
  }

  resolve(id: number, action: 'dismiss' | 'remove_content', note: string): Observable<AdminReport> {
    return this.http.post<AdminReport>(`/api/admin/reports/${id}/resolve`, { action, note: note.trim() || null });
  }

  // ---- books (the API only lets administrators do these) ----
  createBook(b: BookInput): Observable<BookDetail> { return this.http.post<BookDetail>('/api/books', b); }
  updateBook(id: number, b: BookInput): Observable<BookDetail> { return this.http.put<BookDetail>(`/api/books/${id}`, b); }
  deleteBook(id: number): Observable<void> { return this.http.delete<void>(`/api/books/${id}`); }
}
