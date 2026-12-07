import { Schema, model } from 'mongoose';

const watchedMovieSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  movieId: { type: String, ref: 'Movie', required: true },
  watchedAt: { type: Date, default: Date.now },
});
watchedMovieSchema.index({ userId: 1, movieId: 1 }, { unique: true });

const ratingSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    movieId: { type: String, ref: 'Movie', required: true },
    score: { type: Number, required: true, min: 0.5, max: 5.0 },
  },
  { timestamps: true }
);
ratingSchema.index({ userId: 1, movieId: 1 }, { unique: true });

export const WatchedMovie = model('WatchedMovie', watchedMovieSchema);
export const Rating = model('Rating', ratingSchema);