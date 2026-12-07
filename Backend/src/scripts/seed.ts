import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database';
import { Movie } from '../models/Movie';

const initialMovies = [
  {
    _id: 'tt0068646',
    title: 'The Godfather',
    originalTitle: 'The Godfather',
    releaseYear: 1972,
    runtimeMinutes: 175,
    genres: ['Crime', 'Drama'],
  },
  {
    _id: 'tt0034583',
    title: 'Casablanca',
    originalTitle: 'Casablanca',
    releaseYear: 1942,
    runtimeMinutes: 102,
    genres: ['Drama', 'Romance', 'War'],
  },
  {
    _id: 'tt0088763',
    title: 'Back to the Future',
    originalTitle: 'Back to the Future',
    releaseYear: 1985,
    runtimeMinutes: 116,
    genres: ['Adventure', 'Comedy', 'Sci-Fi'],
  },
];

async function seed(): Promise<void> {
  try {
    await connectDatabase();
    const result = await Movie.bulkWrite(
      initialMovies.map((movie) => ({
        updateOne: {
          filter: { _id: movie._id },
          update: { $setOnInsert: movie },
          upsert: true,
        },
      }))
    );
    console.log(`Seed concluído: ${result.upsertedCount} filmes adicionados.`);
  } finally {
    await mongoose.disconnect();
  }
}

void seed().catch((error: unknown) => {
  console.error('Falha ao popular o catálogo:', error);
  process.exitCode = 1;
});
