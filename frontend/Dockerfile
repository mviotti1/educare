# syntax=docker/dockerfile:1

# ---- build: Vite compila a estáticos -----------------------------------------
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts evita además que Cypress baje su binario de ~250 MB,
# que no hace falta para construir.
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build

# ---- runtime: nginx sirve el dist y proxya /api -------------------------------
FROM nginx:1.30-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1/ || exit 1
