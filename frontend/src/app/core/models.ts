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
  // the catalogue (CSV) rating and the Curio readers' average, each on its own (older APIs do not send them)
  datasetRating?: number | null;
  datasetRatingsCount?: number;
  curioRating?: number | null;
  curioRatingsCount?: number;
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
  year?: number;      // exact publication year (overrides yearFrom / yearTo)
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
  startDate: string | null;   // 'YYYY-MM-DD', or 'YYYY-MM' when the reader only remembers the month
  startPrecision?: 'day' | 'month';
  finishDate: string | null;
  finishPrecision?: 'day' | 'month';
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

// ---------- Other readers ----------
export interface ReaderProfile {
  username: string; avatarPath: string | null; bio: string | null; createdAt: string; publicBoards: number;
  shelves: Record<Shelf, { public: boolean; count: number | null }>;   // a private shelf shows no number
}
export interface ShelfEntry { id: number; rating: number | null; startDate: string | null; finishDate: string | null; book: { id: number; title: string; author: string; coverUrl: string | null }; }
export interface PublicShelf { public: boolean; entries: ShelfEntry[]; }

// Spotify: title, cover and main colour of a link (colour = null when Spotify could not be reached)
export interface SpotifyMeta { type: SoundtrackType; title: string | null; thumbnailUrl: string | null; accent: string | null; }

// ---------- Collections (themed lists of books) ----------
export interface CollectionCover { id: number; title: string; coverUrl: string | null; }
export interface CollectionCard {
  id: number;
  title: string;
  description: string | null;
  coverUrl: string | null;
  visibility: Visibility;
  createdAt: string;
  bookCount: number;
  covers: CollectionCover[];   // the first 4 books, for the stack picture
  owner: { username: string; avatarPath: string | null };
  likeCount: number;
  likedByMe: boolean;
  isOwner: boolean;
  hasBook?: boolean;           // only from GET /api/collections/mine?bookId=
}
export interface CollectionBook { id: number; title: string; author: AuthorRef; coverUrl: string | null; publicationYear: number | null; }
export interface CollectionDetail extends CollectionCard { books: CollectionBook[]; }
export interface CollectionPage { data: CollectionCard[]; page: number; limit: number; total: number; totalPages: number; }
export interface CollectionInput { title: string; description: string | null; visibility: Visibility; }

// ---------- Reading challenge ----------
export interface ChallengeBook { id: number; title: string; author: string; coverUrl: string | null; rating: number | null; finishedOn: string; }
export interface Achievement { key: string; label: string; description: string; earned: boolean; }
export interface Challenge {
  year: number;
  goal: number | null;
  read: number;
  percent: number | null;
  completed: boolean;
  daysLeft: number;
  pace: { expected: number; diff: number } | null; // diff > 0: ahead of schedule, < 0: behind
  months: { month: number; name: string; count: number }[];
  achievements: Achievement[];
  books: ChallengeBook[];
  years: number[];
}

// ---------- Reports and moderation ----------
export type ReportTarget = 'board' | 'board_comment' | 'book_comment' | 'collection' | 'image';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';
export interface ReportSnapshot { title?: string; description?: string | null; body?: string; bookTitle?: string; boardTitle?: string; filePath?: string; caption?: string | null; altText?: string | null; coverUrl?: string | null; }
export interface AdminReport {
  id: number; status: ReportStatus; category: string; categoryLabel: string; details: string | null;
  targetType: ReportTarget; targetId: number; targetExists: boolean; link: string | null; snapshot: ReportSnapshot | null;
  reporter: { username: string }; targetUser: { username: string } | null; otherOpenReports: number;
  createdAt: string; resolvedAt: string | null; resolvedBy: string | null; actionTaken: string | null; adminNote: string | null;
}
export interface ReportPage { data: AdminReport[]; page: number; limit: number; total: number; totalPages: number; }
export interface AdminStats {
  reports: { open: number; resolved: number; dismissed: number; lastWeek: number };
  openByCategory: { category: string; label: string; count: number }[];
  openByType: { type: ReportTarget; count: number }[];
  platform: { readers: number; books: number; publicBoards: number; publicCollections: number; comments: number };
}
