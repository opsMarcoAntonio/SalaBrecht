export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  bio?: string;
  avatarUrl?: string | null;
  favorites?: string[] | Movie[];
}

export interface Movie {
  _id: string; // tconst do IMDb (ex: "tt0111161")
  title: string;
  originalTitle?: string;
  releaseYear?: number;
  runtimeMinutes?: number;
  genres: string[];
  synopsis?: string | null;
  synopsisSource?: 'TMDB';
  posterUrl?: string | null;
  averageRating: number;
  ratingsCount: number;
}

export interface PaginatedMovies {
  data: Movie[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface Review {
  _id: string;
  userId: {
    _id: string;
    name: string;
    avatarUrl?: string | null;
  };
  movieId: string | Pick<Movie, '_id' | 'title' | 'releaseYear' | 'posterUrl'>;
  title: string;
  content: string;
  commentsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CommentNode {
  _id: string;
  reviewId: string;
  userId: {
    _id: string;
    name: string;
    avatarUrl?: string | null;
  } | null;
  parentId: string | null;
  content: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  replies: CommentNode[];
}