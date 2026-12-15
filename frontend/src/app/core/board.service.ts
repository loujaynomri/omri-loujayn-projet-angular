import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Board, BoardCardPage, BoardComment, BoardImage, BoardQuote, BoardSoundtrack, BoardUpdate, LikeState, QuoteInput } from './models';

// All calls about a board. The board itself lives in the component that shows it (a signal there).
@Injectable({ providedIn: 'root' })
export class BoardService {
  private readonly http = inject(HttpClient);

  get(id: number): Observable<Board> { return this.http.get<Board>(`/api/boards/${id}`); }
  create(userBookId: number): Observable<Board> { return this.http.post<Board>(`/api/user-books/${userBookId}/board`, {}); }
  update(id: number, patch: BoardUpdate): Observable<Board> { return this.http.put<Board>(`/api/boards/${id}`, patch); }

  addQuote(boardId: number, q: QuoteInput): Observable<BoardQuote> { return this.http.post<BoardQuote>(`/api/boards/${boardId}/quotes`, q); }
  updateQuote(id: number, q: QuoteInput): Observable<BoardQuote> { return this.http.put<BoardQuote>(`/api/quotes/${id}`, q); }
  deleteQuote(id: number): Observable<void> { return this.http.delete<void>(`/api/quotes/${id}`); }

  addSoundtrack(boardId: number, s: { spotifyUrl: string; title: string | null; description: string | null }): Observable<BoardSoundtrack> {
    return this.http.post<BoardSoundtrack>(`/api/boards/${boardId}/soundtracks`, s);
  }
  deleteSoundtrack(id: number): Observable<void> { return this.http.delete<void>(`/api/soundtracks/${id}`); }

  // multipart/form-data: the browser sets the right Content-Type (with the boundary) by itself
  uploadImage(boardId: number, file: File, altText: string, caption: string): Observable<BoardImage> {
    const form = new FormData();
    form.append('image', file);
    if (altText) form.append('altText', altText);
    if (caption) form.append('caption', caption);
    return this.http.post<BoardImage>(`/api/boards/${boardId}/images`, form);
  }
  deleteImage(id: number): Observable<void> { return this.http.delete<void>(`/api/images/${id}`); }

  // ----- community: public boards, likes, comments -----
  // q: search a book title, an author or a board title · username: only the public boards of one reader
  community(sort: 'newest' | 'liked', page: number, limit = 12, extra: { q?: string; username?: string } = {}): Observable<BoardCardPage> {
    const params: Record<string, string | number> = { sort, page, limit };
    if (extra.q) params['q'] = extra.q;
    if (extra.username) params['username'] = extra.username;
    return this.http.get<BoardCardPage>('/api/community/boards', { params });
  }
  forBook(bookId: number): Observable<BoardCardPage> { return this.http.get<BoardCardPage>(`/api/books/${bookId}/boards`); }
  like(id: number): Observable<LikeState> { return this.http.put<LikeState>(`/api/boards/${id}/like`, {}); }
  unlike(id: number): Observable<LikeState> { return this.http.delete<LikeState>(`/api/boards/${id}/like`); }
  comments(id: number): Observable<BoardComment[]> { return this.http.get<BoardComment[]>(`/api/boards/${id}/comments`); }
  addComment(id: number, body: string): Observable<BoardComment> { return this.http.post<BoardComment>(`/api/boards/${id}/comments`, { body }); }
  // (an administrator removes a reader's board for moderation; readers delete theirs by leaving the shelf)
  deleteBoard(id: number): Observable<void> { return this.http.delete<void>(`/api/boards/${id}`); }
  deleteComment(id: number): Observable<void> { return this.http.delete<void>(`/api/comments/${id}`); }
}
