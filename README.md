# Sala Brecht

Aplicação acadêmica de cineclube para consultar filmes, registrar favoritos e assistidos, avaliar obras e participar de discussões.

## Requisitos

- Node.js 20.19+ ou 22.12+ e npm.
- MongoDB local ou Docker com Docker Compose.
- TMDB API Read Access Token para carregar sinopses e posters.

## Configuração

Na raiz do repositório, copie o exemplo de configuração do backend:

```bash
cp Backend/.env.example Backend/.env
```

Edite `Backend/.env`:

```env
PORT=3333
MONGODB_URI=mongodb://localhost:27017/sala_brecht
JWT_SECRET=coloque-uma-chave-aleatoria-longa
TMDB_ACCESS_TOKEN=seu-api-read-access-token
```

Gere um segredo para `JWT_SECRET` com `openssl rand -hex 32`. Obtenha o token TMDB nas [configurações da API](https://www.themoviedb.org/settings/api) e mantenha-o apenas no arquivo local `.env`; não o envie nem faça commit dele.

O projeto usa a API TMDB para sinopses e posters. O uso configurado é acadêmico e não comercial; a aplicação inclui a atribuição exigida pelo TMDB.

### Iniciar o MongoDB

Se já houver um MongoDB local em execução, use-o. Para iniciar o MongoDB 7 com Docker:

```bash
cd Backend
docker compose up -d mongo
```

### Executar backend e MongoDB em Docker

O Compose também define um serviço para o backend. Depois de criar e preencher `Backend/.env`, inicie os dois serviços com:

```bash
cd Backend
docker compose up -d --build
```

O backend fica disponível em <http://localhost:3333>. Nesse modo, não rode `npm run dev` no backend do host ao mesmo tempo, pois ambos tentariam usar a porta 3333. O frontend continua sendo executado separadamente com `npm run dev` em `Frontend`.

## Instalação e dados iniciais

Instale as dependências em cada aplicação:

```bash
cd Backend
npm ci
```

```bash
cd Frontend
npm ci
```

Se o banco ainda não tiver o catálogo, carregue os dados uma vez:

```bash
cd Backend
docker compose exec backend npm run seed
```

O seed importa os 20 filmes do catálogo, obtém sinopses e posters do TMDB e atualiza os dados sem apagar avaliações ou referências existentes. Na primeira execução, ele também pode baixar os arquivos de dados do IMDb.

### Executar frontend

```bash
cd Frontend
npm run dev
```

Abra <http://localhost:5173>. O backend disponibiliza o health check em <http://localhost:3333/health>.

Por padrão, o frontend chama `http://localhost:3333/api`. Se o backend estiver em outro endereço, crie `Frontend/.env` com `VITE_API_URL` apontando para a origem, sem acrescentar `/api`:

```env
VITE_API_URL=http://localhost:3333
```

## Build

```bash
cd Backend
npm run build
```

```bash
cd Frontend
npm run build
```

Após compilar o backend, ele pode ser iniciado com `npm start` dentro de `Backend`.