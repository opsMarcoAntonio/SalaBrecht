import mongoose from 'mongoose';

export async function connectDatabase(): Promise<void> {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/sala_brecht';

  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      await mongoose.connect(uri);
      console.log('MongoDB conectado com sucesso.');
      return;
    } catch (error) {
      console.warn(`Tentativa ${attempt}/5 de conexão ao MongoDB falhou. Aguardando...`);
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }

  throw new Error('Não foi possível conectar ao MongoDB após 5 tentativas.');
}