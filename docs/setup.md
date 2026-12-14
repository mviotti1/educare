# Educare

Monorepo con la API (Node + Express, ESM) y la SPA (React + Vite), con CI/CD en
GitHub Actions. Las imágenes Docker se construyen **en el runner** y se publican
en GHCR; el VPS solo hace `pull`, nunca compila.

```
backend/    API Express (ESM, CommonJS en ningún lado), Jest + supertest, piano para logging
frontend/   SPA React + Vite, oxlint, Cypress
.github/    workflows de CI y CD
```

## Requisitos

- Node 24 (ver [.nvmrc](.nvmrc)) — `nvm use`
- Docker Desktop, para la base de datos local

## Arrancar en local

```bash
# 1. Base de datos
docker compose -f compose.yaml up -d

# 2. Backend
cd backend
cp ../.env.example .env       # APP_DB_PASSWORD = la del usuario educare_app
npm ci
npm run db:migrate
npm run dev                   # http://localhost:3000

# 3. Frontend (otra terminal)
cd frontend
npm ci
npx cypress install           # npm 11 bloquea los install scripts
npm run dev                   # http://localhost:5173
```

## Comandos

| Carpeta    | Comando            | Qué hace                               |
| ---------- | ------------------ | -------------------------------------- |
| `backend`  | `npm run lint`     | ESLint                                 |
| `backend`  | `npm run db:migrate` | Aplica los `.sql` pendientes         |
| `backend`  | `npm run db:seed`  | Mockea la BD                           |
| `backend`  | `npm test`         | Jest + supertest (necesita la base)    |
| `frontend` | `npm run lint`     | oxlint                                 |
| `frontend` | `npm run build`    | Build de producción                    |
| `frontend` | `npm run cy:run`   | Cypress headless (necesita `preview`)  |
| `frontend` | `npm run cy:open`  | Cypress interactivo                    |

## CI

Dos workflows filtrados por `paths`, así un PR que toca solo el front no levanta
SQL Server:

- **[backend-ci.yaml](.github/workflows/backend-ci.yaml)** — lint, migraciones y
  tests contra un SQL Server efímero (`services:`), con coverage como artifact.
- **[frontend-ci.yaml](.github/workflows/frontend-ci.yaml)** — lint, build y
  Cypress contra `vite preview` con la API mockeada por `cy.intercept`. No
  necesita backend ni base: ~1-2 min.

## CD

[deploy.yaml](.github/workflows/deploy.yaml) corre en cada push a `main`:

1. **build** (matriz backend/frontend) — buildx con caché de GHA, push a
   `ghcr.io/<owner>/<repo>/{backend,frontend}` con tags `<sha>` y `latest`.
2. **deploy** — SSH al VPS, copia el compose, `docker compose pull` + `up -d --wait`.

El deploy usa el tag `<sha>`, no `latest`: las versiones son inmutables y se
puede volver atrás.