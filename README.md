# Folio

Full-stack library catalog and lending demo: **Spring Boot 3** API (`folio/`), **React + Vite** UI (`folio-frontend/`), **PostgreSQL**, **Redis**, and **MinIO** (S3-compatible covers), orchestrated from the repo root with **Docker Compose**.

---

## Table of contents

- [Prerequisites](#prerequisites)
- [Quick start (recommended for development)](#quick-start-recommended-for-development)
- [Full stack in Docker](#full-stack-in-docker)
- [Environment variables](#environment-variables)
- [Secrets: what not to commit](#secrets-what-not-to-commit)
- [Google Sign-In setup](#google-sign-in-setup)
- [Ports and URLs](#ports-and-urls)
- [Backend commands](#backend-commands)
- [Frontend commands](#frontend-commands)
- [Database and migrations](#database-and-migrations)
- [Book cover images and MinIO](#book-cover-images-and-minio)
- [CI (GitHub Actions)](#ci-github-actions)
- [Troubleshooting and gotchas](#troubleshooting-and-gotchas)

---

## Prerequisites

| Tool | Version (expected) | Role |
|------|-------------------|------|
| **Docker Desktop** (or Engine + Compose) | Current stable | Postgres, Redis, MinIO; optional API/UI images |
| **JDK** | **21** | `./gradlew bootRun`, tests |
| **Node.js** | **20+** (see frontend `Dockerfile`) | `npm run dev`, `npm run build` |

Optional: **OpenSSL** (or similar) to generate passwords (`openssl rand -base64 32`).

---

## Quick start (recommended for development)

This matches the default Compose layout: **infrastructure in Docker**, **Spring and Vite on the host** for fast iteration and easy debugging.

1. **Repo root — Docker and shared secrets**

   ```bash
   cp .env.example .env
   ```

   Edit **`.env`**: set `POSTGRES_PASSWORD`, `MINIO_ROOT_PASSWORD`, and **`GOOGLE_CLIENT_ID`** (your real Web client ID from Google Cloud). Compose reads this file automatically when you run `docker compose`.

   The committed **`.env.example` only contains placeholders** (so the repo stays safe to publish). Nothing “removes” your key from your machine—**you add the real value in your local `.env`**, which is gitignored.

2. **Frontend — Vite only reads env files inside `folio-frontend/`**

   ```bash
   cd folio-frontend
   cp .env.example .env.local
   ```

   Edit **`.env.local`**: set **`VITE_GOOGLE_CLIENT_ID`** to the **same** value as `GOOGLE_CLIENT_ID`. Vite does **not** load the repo-root `.env`; without `.env.local`, Google Sign-In in `npm run dev` will not work.

3. **Backend — Spring reads process environment, not `.env` files**

   Gradle **`bootRun` does not load** root `.env` for you. Before starting the API, expose **`GOOGLE_CLIENT_ID`** to the process (same value as above). Examples:

   ```bash
   # macOS / Linux (from repo root, one line)
   export GOOGLE_CLIENT_ID="your-id.apps.googleusercontent.com"
   cd folio && ./gradlew bootRun
   ```

   ```powershell
   # Windows PowerShell (then bootRun in the same window)
   $env:GOOGLE_CLIENT_ID = "your-id.apps.googleusercontent.com"
   cd folio; .\gradlew.bat bootRun
   ```

   Or configure your IDE run configuration / [direnv](https://direnv.net/) to set `GOOGLE_CLIENT_ID` when working in `folio/`.

4. **Start infra** (Postgres on host port **5433**, Redis **6379**, MinIO **9000** / console **9001**):

   ```bash
   docker compose up -d
   ```

5. **Run the API** (from `folio/`, uses JDBC `localhost:5433` by default in `application.yml`):

   ```bash
   cd folio
   ./gradlew bootRun
   ```

   On Windows:

   ```powershell
   cd folio
   .\gradlew.bat bootRun
   ```

6. **Run the UI** (from `folio-frontend/`):

   ```bash
   cd folio-frontend
   npm ci
   npm run dev
   ```

   Open the URL Vite prints (usually `http://localhost:5173`; if busy, **5174**).

**Why not Docker for the API during dev?** You can run the backend in Docker anytime (`--profile containerized`). Local `bootRun` avoids image rebuilds, gives straightforward logs, and makes IDE debugging and test runs simpler. It is a **workflow preference**, not a permanent restriction.

---

## Full stack in Docker

Builds and runs **folio-backend** and **folio-frontend** images plus infra.

```bash
docker compose --profile containerized up -d --build
```

- **API:** `http://localhost:8080`
- **UI (Nginx):** `http://localhost` (port 80)
- Ensure root `.env` has valid **`GOOGLE_CLIENT_ID`** before building the frontend image (Vite bakes `VITE_GOOGLE_CLIENT_ID` at **build** time).

Rebuild after code changes:

```bash
docker compose --profile containerized build --no-cache folio-backend folio-frontend
docker compose --profile containerized up -d
```

Stop only app containers, keep databases:

```bash
docker compose stop folio-backend folio-frontend
```

---

## Environment variables

Primary reference: **`.env.example`** in the repo root (safe to commit; contains no real secrets).

| Variable | Used by | Notes |
|----------|---------|--------|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` | Postgres container, backend | Strong password for anything exposed beyond localhost |
| `GOOGLE_CLIENT_ID` | Root `.env` → Compose backend; **export** for local `bootRun` | OAuth 2.0 **Web client** ID; Spring reads **environment**, not `.env` files |
| `VITE_GOOGLE_CLIENT_ID` | **`folio-frontend/.env.local`** for `npm run dev` | Must match `GOOGLE_CLIENT_ID`. Root `.env` copy is for **Docker frontend image build** only |
| `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` | MinIO container, backend S3 keys | Backend uses these as `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` in Compose |
| `FOLIO_SEED_COVERS_ENABLED` | Backend | If `true`, uploads generated placeholder cover JPEGs to MinIO for seed keys (Compose sets this for `folio-backend`) |

Backend also reads Spring-style overrides (e.g. `SPRING_DATASOURCE_URL`) as in `docker-compose.yml`.

---

## Secrets: what not to commit

**Never commit:**

| Item | Why |
|------|-----|
| **`.env`** (and variants like `.env.local`) | Holds real passwords and project-specific OAuth client configuration |
| **Database passwords** (`POSTGRES_PASSWORD`, JDBC URLs with credentials) | Full database access |
| **MinIO root password / S3 secret key** (`MINIO_ROOT_PASSWORD`, `MINIO_SECRET_KEY`) | Read/write object storage; presigned URL signing uses these |
| **TLS private keys** (`.pem`, `.p12`, etc.) | Server or client identity |
| **Any future API keys** (email, payments, analytics) | Abuse and billing risk |

**Google OAuth “Client ID” (the value ending in `.apps.googleusercontent.com`):**

- For a **SPA + resource server** flow, this ID is **also embedded in the browser bundle** (public clients). It is **not** a password.
- You should still **avoid committing your personal `.env`**: it couples the repo to one Cloud project, complicates rotation, and trains bad habits for values that *are* secret (DB, MinIO).

**Google “Client secret”:**

- Folio’s backend validates **Google ID tokens** with **JWKS** (`issuer-uri` / `jwk-set-uri` in `application.yml`). There is **no** Google client secret in this app for that path. Do **not** add a client secret to the frontend; if you ever add a server-side OAuth code exchange, keep that secret in env/CI secrets only.

**GitHub Actions:**

- The included **CI workflow does not require repository secrets** for build/test.
- If you add jobs that **build the Docker image with a real `VITE_GOOGLE_CLIENT_ID`**, pass it as an encrypted **Actions secret** (e.g. `GOOGLE_CLIENT_ID`) and inject it at build time—do not hard-code in YAML.

This repo’s root **`.gitignore`** ignores `.env` and common key files. Subprojects may have their own ignores (e.g. `folio/.gitignore`, `folio-frontend/.gitignore`).

---

## Google Sign-In setup

1. [Google Cloud Console — Credentials](https://console.cloud.google.com/apis/credentials): create an **OAuth 2.0 Client ID** of type **Web application**.
2. **Authorized JavaScript origins** must match the **exact origin** you use (scheme + host + port):
   - Vite dev: `http://localhost:5173` and/or `http://127.0.0.1:5173` (and **5174** if Vite switches port).
   - Docker UI on port 80: `http://localhost`
3. **Authorized redirect URIs**: add the callback URLs your app uses (e.g. `http://localhost:5173/...` per your router/auth flow).
4. Put the **Client ID** in **three places** for local dev: **`GOOGLE_CLIENT_ID`** in repo-root **`.env`** (Compose + your own reference), the same value in **`folio-frontend/.env.local`** as **`VITE_GOOGLE_CLIENT_ID`**, and **`GOOGLE_CLIENT_ID`** in the **shell or IDE** that runs `./gradlew bootRun`. For Compose-only full stack, root `.env` is enough for containers; Vite dev always needs **`folio-frontend/.env.local`**.

If Google shows **origin_mismatch**, an origin is missing or wrong (including port).

Browser console may show **FedCM / GSI** migration warnings; see [FedCM migration (Google)](https://developers.google.com/identity/gsi/web/guides/fedcm-migration).

---

## Ports and URLs

| Service | Host port (typical) | URL / notes |
|---------|---------------------|-------------|
| Vite dev server | 5173 or 5174 | Printed by `npm run dev` |
| Spring Boot API | 8080 | `http://localhost:8080` |
| Postgres | **5433** → container 5432 | JDBC from host: `localhost:5433` |
| Redis | 6379 | |
| MinIO S3 API | 9000 | |
| MinIO Console | 9001 | Web UI |
| Nginx (Compose profile) | 80 | `http://localhost` |

---

## Backend commands

Run from **`folio/`**:

```bash
./gradlew bootRun              # Dev server
./gradlew test                 # Unit tests (excludes Testcontainers integration class)
./gradlew integrationTest      # Docker-backed integration tests (needs Docker)
./gradlew bootJar              # Production JAR
```

Windows: `.\gradlew.bat` instead of `./gradlew`.

---

## Frontend commands

Run from **`folio-frontend/`**:

```bash
npm ci
npm run dev          # Dev server + HMR
npm run typecheck    # TypeScript
npm run lint         # ESLint
npm run test         # Vitest (watch)
npx vitest run       # Vitest once (CI-style)
npm run build        # Production bundle
```

For local dev, prefer **`VITE_API_BASE_URL=/api`** so Vite’s proxy talks to the API without CORS pain (see `vite.config.ts`).

---

## Database and migrations

- **Flyway** runs migrations from `folio/src/main/resources/db/migration/` when the app starts against PostgreSQL (`spring.flyway.enabled=true`).
- Default local JDBC is configured in `folio/src/main/resources/application.yml` (`localhost:5433`, database `folio_db`).
- Seed data includes books, genres, copies, etc. (`V3__seed_data.sql` and friends).

Resetting data usually means recreating the Postgres volume (destructive):

```bash
docker compose down -v
docker compose up -d
```

(Review Compose comments before doing this in environments you care about.)

---

## Book cover images and MinIO

- Catalog rows reference **object keys** in MinIO (see seed SQL `cover_object_key`).
- The API issues **presigned GET URLs** for covers.
- With **`FOLIO_SEED_COVERS_ENABLED=true`**, the backend can upload **generated placeholder JPEGs** for known seed keys on startup (see `CoverObjectSeedRunner`). Docker Compose enables this for `folio-backend`.

If covers 404 or presigned links fail, check MinIO credentials match between Compose and `.env`, and that the bucket exists (the app normally ensures the bucket on startup when configured).

---

## CI (GitHub Actions)

Workflow: [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

On push/PR to `main` or `master`:

1. **Backend:** `./gradlew test` (JDK 21).
2. **Frontend:** `npm ci`, `typecheck`, `lint`, `vitest run`.

**Integration tests** (`./gradlew integrationTest`, Testcontainers + Docker) are **not** run in CI so the workflow stays green on forks and when Docker is unavailable or flaky. Run them locally when you have Docker: `cd folio && ./gradlew integrationTest`.

No repo secrets are required for these jobs. Add secrets only if you extend the workflow (e.g. deploy, image registry, or build-time client ID you do not want in the fork).

---

## Troubleshooting and gotchas

- **CORS / API URL:** With Vite dev, use **`/api`** and the proxy; a wrong `VITE_API_BASE_URL` pointing at another origin causes CORS until you align [SecurityConfig](folio/src/main/java/com/backend/folio/security/SecurityConfig.java) and origins.
- **Vite port 5174:** Add that origin in Google Cloud if you use it.
- **Postgres port 5433:** The host maps **5433** so it does not clash with a local Postgres on 5432. JDBC from the host must use **5433**; inside Docker Compose the backend uses service name `postgres` and port **5432**.
- **Redis required:** The app uses Redis for caching; if Redis is down, the API may fail to start or behave poorly—keep `docker compose up` infra running.
- **`ddl-auto: validate`:** Do not expect Hibernate to auto-create tables in dev against Postgres; Flyway owns the schema.
- **React Query:** API helpers should not return `undefined` for query functions; list endpoints normalize to arrays where needed.
- **Google One Tap / `initialize()` twice:** Development with React Strict Mode can double-invoke effects; warnings are often benign. FedCM migration is on Google’s side over time.
- **Integration tests:** `./gradlew integrationTest` needs a working Docker daemon (local or CI).

---

## License

If the repo does not yet include a `LICENSE` file, add one appropriate to your project.
