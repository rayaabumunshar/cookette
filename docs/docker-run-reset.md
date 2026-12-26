# Run and reset the backend with Docker (text for the README)

You need Docker Desktop (or Docker Engine with the Compose plugin). Nothing else: Node and MongoDB are not needed on your machine.

## First run

```bash
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
# open .env and replace JWT_SECRET with your own random string (32+ characters)
docker compose up --build -d
```

When it is ready, both containers are `healthy`:

```bash
docker compose ps
curl http://localhost:4000/api/v1/health      # {"status":"ok","db":"up"}
```

On every start the backend first runs `db:init` (creates the collections and indexes using the versioned
migration, and the first admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`), then `seed` (demo data, only when
`SEED_DEMO_DATA=true`), then starts the API. Both steps are safe to repeat.

- API: `http://localhost:4000/api/v1` (a phone on the same Wi-Fi uses your PC's IPv4 address instead of `localhost`).
- MongoDB: `127.0.0.1:27017`, reachable from this machine only, never from the network.

## Demo data

Set `SEED_DEMO_DATA=true` in `.env`, then `docker compose up -d --force-recreate backend`.
Demo users are `maya.demo@example.com`, `lina.demo@example.com` and `omar.demo@example.com`, all with
the password in `SEED_DEMO_PASSWORD`. Running it again never creates duplicates.

## Everyday commands

```bash
docker compose logs -f backend      # follow the API logs
docker compose stop                 # stop, keep the data
docker compose up -d                # start again
docker compose down                 # remove containers, keep the data (the mongo-data volume)
```

## Reset (deletes ALL database data)

```bash
docker compose down -v              # -v also deletes the mongo-data volume
docker compose up --build -d        # fresh, empty database; init and seed run again
```

To try a reset without touching your normal data, use a disposable project name (it gets its own volume):

```bash
docker compose -p cookette-test up --build -d
docker compose -p cookette-test down -v
```

Change `BACKEND_HOST_PORT` / `MONGO_HOST_PORT` in `.env` if port 4000 or 27017 is already taken.

## Run the API without Docker

```bash
docker compose up -d mongo          # only the database
cd backend
cp .env.example .env
npm install
npm run db:init
npm run dev
```
