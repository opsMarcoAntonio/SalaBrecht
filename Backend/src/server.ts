import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { connectDatabase } from './config/database';
import { getJwtSecret } from './config/jwt';
import authRoutes from './routes/authRoutes';
import movieRoutes from './routes/movieRoutes';
import userRoutes from './routes/userRoutes';
import reviewRoutes from './routes/reviewRoutes';
import commentRoutes from './routes/commentRoutes';

const app = express();
const port = Number(process.env.PORT ?? 3333);

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/movies', movieRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/comments', commentRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

async function startServer(): Promise<void> {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT deve ser um número entre 1 e 65535.');
  }

  getJwtSecret();
  await connectDatabase();

  app.listen(port, () => {
    console.log(`Servidor Sala Brecht disponível na porta ${port}.`);
  });
}

void startServer().catch((error: unknown) => {
  console.error('Falha ao iniciar o servidor:', error);
  process.exitCode = 1;
});
