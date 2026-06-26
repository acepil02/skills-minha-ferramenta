'use strict';
// POST /api/auth/login  — valida email + senha, emite JWT, registra sessão.
// POST /api/auth/logout — invalida a sessão corrente.
// GET  /api/auth/me     — dados do usuário logado.
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const pool = require('../db');
const { authMiddleware, JWT_SECRET, TOKEN_TTL_HORAS } = require('../auth');

const router = express.Router();

function publicUser(u) {
  return {
    id: u.id,
    nome: u.nome,
    email: u.email,
    tipo: u.tipo,
    vendedor_codigo: u.vendedor_codigo,
  };
}

router.post('/login', async (req, res) => {
  const { email, senha } = req.body || {};
  if (!email || !senha) {
    return res.status(400).json({ error: 'Informe email e senha.' });
  }

  try {
    const { rows: [usuario] } = await pool.query(
      'SELECT * FROM usuarios WHERE email = $1',
      [String(email).toLowerCase().trim()]
    );
    if (!usuario || !usuario.ativo) {
      return res.status(401).json({ error: 'Credenciais inválidas.' });
    }

    const ok = bcrypt.compareSync(senha, usuario.senha_hash);
    if (!ok) return res.status(401).json({ error: 'Credenciais inválidas.' });

    const payload = {
      id: usuario.id,
      nome: usuario.nome,
      tipo: usuario.tipo,
      vendedor_codigo: usuario.vendedor_codigo,
    };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: `${TOKEN_TTL_HORAS}h` });
    const expiresAt = new Date(Date.now() + TOKEN_TTL_HORAS * 60 * 60 * 1000).toISOString();

    await pool.query(
      'INSERT INTO sessoes (usuario_id, token, expires_at) VALUES ($1, $2, $3)',
      [usuario.id, token, expiresAt]
    );

    res.json({ token, expires_at: expiresAt, usuario: publicUser(usuario) });
  } catch (err) {
    console.error('[auth/login] erro:', err.message);
    res.status(500).json({ error: 'Erro interno.' });
  }
});

router.post('/logout', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM sessoes WHERE token = $1', [req.token]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[auth/logout] erro:', err.message);
    res.status(500).json({ error: 'Erro interno.' });
  }
});

router.get('/me', authMiddleware, (req, res) => {
  res.json({ usuario: publicUser(req.usuario) });
});

module.exports = router;
