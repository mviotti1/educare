import { afterAll, describe, expect, it } from '@jest/globals';
import request from 'supertest';

import app from '../src/index.js';
import { closePool } from '../src/database/db.js';

afterAll(async () => {
  await closePool();
});

describe('GET /health', () => {
  it('responde 200 sin depender de la base', async () => {
    const res = await request(app).get('/health').expect(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('GET /ready', () => {
  it('confirma que SQL Server responde', async () => {
    const res = await request(app).get('/ready').expect(200);
    expect(res.body.db).toBe('up');
  });
});

describe('ruta inexistente', () => {
  it('responde 404 en JSON', async () => {
    // El contrato lo fija src/middlewares/errorHandler.js: { status, message, timestamp }.
    const res = await request(app).get('/no-existe').expect(404);
    expect(res.body.status).toBe('fail');
    expect(res.body.message).toMatch(/no encontrada/);
  });
});
