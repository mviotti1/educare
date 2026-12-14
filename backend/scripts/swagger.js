/**
 * Genera swagger-output.json escaneando las rutas de src/index.js.
 *
 * Corre solo en desarrollo (`npm run docs:swagger`): swagger-autogen es
 * devDependency y el spec queda commiteado. src/index.js monta /api-docs
 * únicamente si el archivo existe, así que el backend arranca igual sin él.
 */

import path from 'node:path';

import swaggerAutogen from 'swagger-autogen';

const PORT = process.env.PORT ?? process.env.NODE_PORT ?? 3000;

const doc = {
  info: {
    title: 'API de Educare',
    version: '0.1.0',
    description: 'API de gestión de clases, alumnos, profesores y pagos de Educare.',
  },
  host: `localhost:${PORT}`,
  basePath: '/',
  schemes: ['http'],
  consumes: ['application/json'],
  produces: ['application/json'],
};

// import.meta.dirname reemplaza a __dirname, que no existe en ESM.
const outputFile = path.join(import.meta.dirname, '..', 'swagger-output.json');
const endpointsFiles = [path.join(import.meta.dirname, '..', 'src', 'index.js')];

swaggerAutogen()(outputFile, endpointsFiles, doc).then(() => {
  console.log(`swagger-output.json generado en ${outputFile}`);
});
