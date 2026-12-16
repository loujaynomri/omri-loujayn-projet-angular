import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { BookDetail, BookFilters, BookPage, BookSummary, Genre, PublicReview, BoardComment } from './models';

// All the HTTP calls about books. Components never call HttpClient directly: they ask this service.
@Injectable({ providedIn: 'root' })
export class BookService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/books';

  list(filters: BookFilters = {}): Observable<BookPage> {
    let params = new HttpParams();
    const add = (key: string, value: string | number | undefined) => {
      if (value !== undefined && value !== '') params = params.set(key, String(value));
    };
    add('q', filters.q);
    add('genre', filters.genre);
    add('author', filters.author);
    add('year', filters.year);
    add('yearFrom', filters.yearFrom);
    add('yearTo', filters.yearTo);
    add('minRating', filters.minRating);
    add('sort', filters.sort);
    add('page', filters.page);
    add('limit', filters.limit);
    return this.http.get<BookPage>(this.url, { params });
  }

  // the "Famous authors" box: their real number of books comes from the API
  topAuthors(limit = 5): Observable<{ id: number; name: string; bookCount: number }[]> {
    return this.http.get<{ id: number; name: string; bookCount: number }[]>(`${this.url}/top-authors`, { params: { limit } });
  }

  // Different random books at each call, never one that is already in the reader's library (the games of the challenge page)
  random(limit = 9): Observable<BookSummary[]> {
    return this.http.get<BookSummary[]>(`${this.url}/random`, { params: { limit } });
  }

  trending(limit = 12): Observable<BookSummary[]> {
    return this.http.get<BookSummary[]>(`${this.url}/trending`, { params: { limit } });
  }

  get(id: number): Observable<BookDetail> {
    return this.http.get<BookDetail>(`${this.url}/${id}`);
  }

  related(id: number, limit = 8): Observable<BookSummary[]> {
    return this.http.get<BookSummary[]>(`${this.url}/${id}/related`, { params: { limit } });
  }

  reviews(id: number): Observable<PublicReview[]> {
    return this.http.get<PublicReview[]>(`${this.url}/${id}/reviews`);
  }

  // Comments under a book: everybody reads them, only logged-in readers write them
  comments(id: number): Observable<BoardComment[]> { return this.http.get<BoardComment[]>(`${this.url}/${id}/comments`); }
  addComment(id: number, body: string): Observable<BoardComment> { return this.http.post<BoardComment>(`${this.url}/${id}/comments`, { body }); }
  deleteComment(id: number, commentId: number): Observable<void> { return this.http.delete<void>(`${this.url}/${id}/comments/${commentId}`); }

  genres(): Observable<Genre[]> {
    return this.http.get<Genre[]>('/api/genres');
  }
}
