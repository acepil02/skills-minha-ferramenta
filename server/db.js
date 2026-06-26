'use strict';
require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: false, // Postgres local via Docker
});

pool.connect((err, client, release) => {
  if (err) {
    console.error('[db] Erro ao conectar:', err.message);
    process.exit(1);
  }
  release();
  console.log('[db] PostgreSQL conectado.');
});

module.exports = pool;
