// TypeScript interfaces that describe the JSON sent by the REST API (see Swagger).
export interface AuthorRef { id: number; name: string; }

export interface BookSummary {
  id: number;
  title: string;
  author: AuthorRef;
  publicationYear: number | null;
  language: string;
  coverUrl: string | null;
  isTrending: boolean;
  rating: number | null;
  ratingsCount: number;
  genres: string[];
}

export interface BookDetail extends Omit<BookSummary, 'author'> {
  author: AuthorRef & { biography: string | null };
  description: string | null;
  isbn: string | null;
  createdAt: string;
}

export interface BookPage {
  data: BookSummary[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Genre { id: number; name: string; bookCount: number; }

export type SortKey = 'popular' | 'rating' | 'title' | 'year' | 'added';

export interface BookFilters {
  q?: string;
  genre?: string;
  author?: string;
  yearFrom?: number;
  yearTo?: number;
  minRating?: number;
  sort?: SortKey;
  page?: number;
  limit?: number;
}

export interface User {
  id: number;
  username: string;
  email: string;
  role: 'reader' | 'admin';
  bio: string | null;
  avatarPath: string | null;
  readVisibility: Visibility;
  tbrVisibility: Visibility;
  readingVisibility: Visibility;
  createdAt: string;
}

export interface AuthResponse { token: string; user: User; }

export type Visibility = 'private' | 'public';
export type Shelf = 'tbr' | 'reading' | 'read';

// One row of the reader's personal library (a book + the reader's shelf, rating, review and dates)
export interface LibraryEntry {
  id: number;
  status: Shelf;
  rating: number | null;
  review: string | null;
  dateAdded: string;
  startDate: string | null;   // 'YYYY-MM-DD'
  finishDate: string | null;
  book: { id: number; title: string; author: AuthorRef; coverUrl: string | null; publicationYear: number | null };
  boardId: number | null;
  boardVisibility: Visibility | null;
}

// What PATCH /api/me/library/:id accepts (all fields optional)
export interface LibraryUpdate {
  status?: Shelf;
  rating?: number | null;
  review?: string | null;
  startDate?: string | null;
  finishDate?: string | null;
}

export interface PublicReview {
  id: number;
  rating: number | null;
  review: string | null;
  date: string;
  user: { username: string; avatarPath: string | null };
}

// ---------- Boards (the scrapbook of one reader for one book) ----------
export type QuoteStyle = 'parchment' | 'wine' | 'olive' | 'night' | 'gold';
export type SoundtrackType = 'track' | 'album' | 'playlist';

export interface BoardQuote { id: number; quoteText: string; pageNumber: number | null; personalNote: string | null; style: QuoteStyle; }
export interface BoardImage { id: number; filePath: string; altText: string | null; caption: string | null; displayOrder: number; }
export interface BoardSoundtrack { id: number; spotifyUrl: string; title: string | null; description: string | null; mediaType: SoundtrackType; }

export interface Board {
  id: number;
  title: string;
  description: string | null;
  pinterestUrl: string | null;
  visibility: Visibility;
  commentsEnabled: boolean;
  createdAt: string;
  isOwner: boolean;
  owner: { username: string; avatarPath: string | null };
  book: { id: number; title: string; author: string; coverUrl: string | null };
  reading: { status: Shelf; rating: number | null; review: string | null; startDate: string | null; finishDate: string | null };
  quotes: BoardQuote[];
  images: BoardImage[];
  soundtracks: BoardSoundtrack[];
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
}

export interface BoardUpdate {
  title?: string;
  description?: string | null;
  pinterestUrl?: string | null;
  visibility?: Visibility;
  commentsEnabled?: boolean;
}

export interface QuoteInput { quoteText: string; pageNumber: number | null; personalNote: string | null; style: QuoteStyle; }

// ---------- Community ----------
export interface BoardCard {
  id: number;
  title: string;
  description: string | null;
  firstImage: string | null;
  quoteCount: number;
  book: { id: number; title: string; author: string; coverUrl: string | null };
  owner: { username: string; avatarPath: string | null };
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
}
export interface BoardCardPage { data: BoardCard[]; page: number; limit: number; total: number; totalPages: number; }
export interface BoardComment { id: number; body: string; createdAt: string; canDelete: boolean; user: { username: string; avatarPath: string | null }; }
export interface LikeState { liked: boolean; likeCount: number; }
