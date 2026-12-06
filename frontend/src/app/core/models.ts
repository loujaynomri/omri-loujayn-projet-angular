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
  createdAt: string;
}

export interface AuthResponse { token: string; user: User; }
