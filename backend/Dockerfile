FROM node:24-alpine3.21 AS build

WORKDIR /app
COPY package.json package-lock.json ./

# npm ci instala exactamente lo que dice el lockfile (a diferencia
# de npm install, que puede actualizarlo).
#   --omit=dev      → no instala devDependencies (jest, eslint, etc.),
#                     porque en producción no se necesitan.
#   --ignore-scripts → no ejecuta los scripts postinstall de los
#                     paquetes, que a veces compilan binarios nativos
#                     o corren código arbitrario durante el build.
RUN npm ci --omit=dev --ignore-scripts


# ── Etapa 2: imagen de runtime ──────────────────────────────────────
#
# Arranca de cero con la misma imagen base. La etapa anterior
# (build) se descarta: solo copiamos lo que necesitamos.
# Resultado: imagen más chica y sin herramientas de build.
FROM node:24-alpine3.21

WORKDIR /app

# Se copia node_modules desde la etapa "build".
# --from=build le dice a Docker que lo saque de la otra etapa,
# no del contexto de build del host.
COPY --from=build /app/node_modules ./node_modules
COPY package.json ./

# Se copia el código fuente de la aplicación.
#   src/      → la app
#   config/   → logger.js y multer.js, que src importa como ../config/*
#   database/ → knex.js, knexfile.js, db.js, y los .sql de migrations/,
#               que hacen falta para `npm run db:migrate` adentro del contenedor
# (scripts/ ya no existe: swagger.js se movió a config/ y es solo de dev).
COPY src ./src
COPY config ./config
COPY database ./database

# Misma ruta que el bind mount del compose, asi la ruta es identica adentro
# y afuera del contenedor. Corre como node (uid 1000): el directorio tiene
# que ser suyo.
RUN mkdir -p /srv/educare/uploads/comprobantes \
    && chown -R node:node /srv/educare/uploads

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/health').then(r => { if (!r.ok) throw r.status })"

# Sin --env-file: en producción las variables las inyecta el compose.
CMD ["node", "src/index.js"]