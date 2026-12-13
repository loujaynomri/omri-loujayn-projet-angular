import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CollectionCard, CollectionDetail, CollectionInput, CollectionPage, LikeState } from './models';

// All the calls about collections (themed lists of books). Pages keep the data in their own signals.
@Injectable({ providedIn: 'root' })
export class CollectionService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/collections';

  // ----- reading -----
  // public collections, newest or most liked first (q: a title, a description or a reader)
  list(sort: 'newest' | 'liked', page: number, limit = 12, q = ''): Observable<CollectionPage> {
    const params: Record<string, string | number> = { sort, page, limit };
    if (q) params['q'] = q;
    return this.http.get<CollectionPage>(this.url, { params });
  }
  // my collections; with a bookId every collection also says whether it already contains that book
  mine(bookId?: number): Observable<CollectionCard[]> {
    return this.http.get<CollectionCard[]>(`${this.url}/mine`, bookId ? { params: { bookId } } : {});
  }
  ofReader(username: string): Observable<CollectionCard[]> { return this.http.get<CollectionCard[]>(`/api/users/${encodeURIComponent(username)}/collections`); }
  get(id: number): Observable<CollectionDetail> { return this.http.get<CollectionDetail>(`${this.url}/${id}`); }

  // ----- writing (owner) -----
  create(input: CollectionInput): Observable<CollectionDetail> { return this.http.post<CollectionDetail>(this.url, input); }
  update(id: number, patch: Partial<CollectionInput>): Observable<CollectionDetail> { return this.http.put<CollectionDetail>(`${this.url}/${id}`, patch); }
  delete(id: number): Observable<void> { return this.http.delete<void>(`${this.url}/${id}`); }

  // the cover picture is an image FILE (jpg / png / webp, 2 MB): multipart/form-data, the browser sets the Content-Type
  setCover(id: number, file: File): Observable<CollectionDetail> {
    const form = new FormData();
    form.append('image', file);
    return this.http.put<CollectionDetail>(`${this.url}/${id}/cover`, form);
  }
  removeCover(id: number): Observable<CollectionDetail> { return this.http.delete<CollectionDetail>(`${this.url}/${id}/cover`); }

  addBook(id: number, bookId: number): Observable<CollectionDetail> { return this.http.post<CollectionDetail>(`${this.url}/${id}/books`, { bookId }); }
  removeBook(id: number, bookId: number): Observable<void> { return this.http.delete<void>(`${this.url}/${id}/books/${bookId}`); }
  reorder(id: number, bookIds: number[]): Observable<CollectionDetail> { return this.http.put<CollectionDetail>(`${this.url}/${id}/order`, { bookIds }); }

  // ----- likes -----
  like(id: number): Observable<LikeState> { return this.http.put<LikeState>(`${this.url}/${id}/like`, {}); }
  unlike(id: number): Observable<LikeState> { return this.http.delete<LikeState>(`${this.url}/${id}/like`); }
}
