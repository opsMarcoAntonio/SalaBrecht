import { Schema, model } from 'mongoose';

const movieSchema = new Schema({
  _id: { type: String, required: true }, // tconst do IMDb (ex: "tt0068646")
  title: { type: String, required: true, index: true },
  originalTitle: { type: String },
  releaseYear: { type: Number },
  runtimeMinutes: { type: Number },
  genres: { type: [String], default: [] },
  synopsis: { type: String, default: null },
  posterUrl: { type: String, default: null },
  isActive: { type: Boolean, default: true },
  // Média calculada exclusivamente a partir das notas dos usuários do Sala Brecht
  averageRating: { type: Number, default: 0 },
  ratingsCount: { type: Number, default: 0 },
});

export const Movie = model('Movie', movieSchema);