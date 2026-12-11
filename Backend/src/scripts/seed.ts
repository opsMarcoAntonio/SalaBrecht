import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import https from 'https';
import zlib from 'zlib';
import readline from 'readline';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database';
import { Movie } from '../models/Movie';
import { getMovieSynopsis, requireTmdbAccessToken } from '../services/tmdbSynopsis';

const DATA_DIR = path.resolve(__dirname, '../../data');
const RATINGS_URL = 'https://datasets.imdbws.com/title.ratings.tsv.gz';
const BASICS_URL = 'https://datasets.imdbws.com/title.basics.tsv.gz';

const RATINGS_FILE = path.join(DATA_DIR, 'title.ratings.tsv.gz');
const BASICS_FILE = path.join(DATA_DIR, 'title.basics.tsv.gz');

const MIN_VOTES = 500_000;
const MOVIES_LIMIT = 20;

interface MovieCandidate {
  _id: string;
  title: string;
  originalTitle: string;
  releaseYear?: number;
  runtimeMinutes?: number;
  genres: string[];
  numVotes: number;
}

function downloadFile(url: string, dest: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (fs.existsSync(dest)) {
      console.log(`Arquivo já existe localmente: ${path.basename(dest)}`);
      resolve();
      return;
    }

    console.log(`Baixando ${url}...`);
    const file = fs.createWriteStream(dest);

    const request = (currentUrl: string) => {
      https
        .get(currentUrl, (res) => {
          if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            request(res.headers.location);
            return;
          }

          if (res.statusCode !== 200) {
            reject(new Error(`Falha no download (${res.statusCode}): ${currentUrl}`));
            return;
          }

          res.pipe(file);
          file.on('finish', () => {
            file.close();
            console.log(`Download concluído: ${path.basename(dest)}`);
            resolve();
          });
        })
        .on('error', (err) => {
          fs.unlink(dest, () => {});
          reject(err);
        });
    };

    request(url);
  });
}

async function loadTopVotedIds(): Promise<Map<string, number>> {
  console.log(`Buscando títulos com mais de ${MIN_VOTES.toLocaleString('pt-BR')} votos...`);
  const votesMap = new Map<string, number>();

  const stream = fs.createReadStream(RATINGS_FILE).pipe(zlib.createGunzip());
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  let isHeader = true;
  for await (const line of rl) {
    if (isHeader) {
      isHeader = false;
      continue;
    }

    const [tconst, , numVotesStr] = line.split('\t');
    const numVotes = Number(numVotesStr);

    if (tconst && numVotes >= MIN_VOTES) {
      votesMap.set(tconst, numVotes);
    }
  }

  return votesMap;
}

async function importTop20Movies(votesMap: Map<string, number>): Promise<void> {
  console.log('Filtrando apenas longas-metragens em title.basics...');

  const stream = fs.createReadStream(BASICS_FILE).pipe(zlib.createGunzip());
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  const candidates: MovieCandidate[] = [];
  let isHeader = true;

  for await (const line of rl) {
    if (isHeader) {
      isHeader = false;
      continue;
    }

    const [
      tconst,
      titleType,
      primaryTitle,
      originalTitle,
      isAdult,
      startYearStr,
      ,
      runtimeStr,
      genresStr,
    ] = line.split('\t');

    const numVotes = votesMap.get(tconst);
    if (!numVotes) continue;
    if (titleType !== 'movie' || isAdult !== '0') continue;

    candidates.push({
      _id: tconst,
      title: primaryTitle,
      originalTitle: originalTitle !== '\\N' ? originalTitle : primaryTitle,
      releaseYear: startYearStr !== '\\N' ? Number(startYearStr) : undefined,
      runtimeMinutes: runtimeStr !== '\\N' ? Number(runtimeStr) : undefined,
      genres: genresStr && genresStr !== '\\N' ? genresStr.split(',') : [],
      numVotes,
    });
  }

  // Ordena pelos mais votados e seleciona exatamente 20 filmes
  const top20 = candidates
    .sort((a, b) => b.numVotes - a.numVotes)
    .slice(0, MOVIES_LIMIT)
    .map(({ numVotes: _ignored, ...movieData }) => movieData);

  const postersById = new Map<string, string | null>();
  for (const movie of top20) {
    const { posterUrl } = await getMovieSynopsis(movie._id);
    postersById.set(movie._id, posterUrl);
  }

  const activeIds = top20.map((movie) => movie._id);
  await Movie.bulkWrite(
    top20.map((movie) => ({
      updateOne: {
        filter: { _id: movie._id },
        update: {
          $set: {
            ...movie,
            posterUrl: postersById.get(movie._id) ?? null,
            isActive: true,
          },
          $setOnInsert: { averageRating: 0, ratingsCount: 0 },
        },
        upsert: true,
      },
    }))
  );
  await Movie.updateMany(
    { _id: { $nin: activeIds } },
    { $set: { isActive: false } }
  );

  console.log(`\n${top20.length} filmes importados com sucesso:\n`);
  top20.forEach((m, index) => {
    console.log(`${String(index + 1).padStart(2, '0')}. ${m.title} (${m.releaseYear}) [${m._id}]`);
  });
}

async function run() {
  try {
    requireTmdbAccessToken();

    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    await downloadFile(RATINGS_URL, RATINGS_FILE);
    await downloadFile(BASICS_URL, BASICS_FILE);

    await connectDatabase();
    const votesMap = await loadTopVotedIds();
    await importTop20Movies(votesMap);
  } catch (error) {
    console.error('Erro durante a importação do IMDb:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

run();