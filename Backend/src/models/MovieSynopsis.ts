import { Schema, model } from 'mongoose';

const movieSynopsisSchema = new Schema({
  movieId: { type: String, required: true },
  synopsis: { type: String, required: true },
  posterPath: { type: String, default: null },
  posterLanguage: { type: String, default: null },
  source: { type: String, enum: ['TMDB'], required: true },
  fetchedAt: { type: Date, required: true },
});

movieSynopsisSchema.index({ movieId: 1 }, { unique: true });
movieSynopsisSchema.index({ fetchedAt: 1 }, { expireAfterSeconds: 180 * 24 * 60 * 60 });

export const MovieSynopsis = model('MovieSynopsis', movieSynopsisSchema);
