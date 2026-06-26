'use strict';
// Endpoints disponíveis para skills. Todos exigem auth + escopo aplicado.
//
// GET /api/skill/config   → perfil do usuário logado + metadados de sync (sem credenciais ERP).
// GET /api/skill/clientes → lista de clientes filtrada pelo escopo do req.user.
//
// Para adicionar um novo endpoint:
//   1. Implemente aqui no backend slim.
//   2. Documente o contrato (path, params, resposta) na sua entrega para o Eric.
//   3. O Eric implementa o equivalente no backend real do acepil-crm.
const express = require('express');
const pool = require('../db');
const { authMiddleware } = require('../auth');
const { acessoMiddleware } = require('../scope');

const router = express.Router();

router.get('/config', authMiddleware, acessoMiddleware, async (req, res) => {
  const u = req.usuario;
  let syncMeta = {};
  try {
    // Retorna apenas metadados seguros — nunca expõe api_url / serie / senha_modulo.
    const { rows: [cfg] } = await pool.query(
      'SELECT last_sync_at, next_sync_at FROM configuracoes WHERE id = 1'
    );
    if (cfg) syncMeta = cfg;
  } catch {
    // Tabela pode não existir no seed de teste — retorna objeto vazio.
  }
  res.json({
    usuario: {
      id: u.id,
      nome: u.nome,
      tipo: u.tipo,
      vendedor_codigo: u.vendedor_codigo,
    },
    sync: syncMeta,
  });
});

router.get('/clientes', authMiddleware, acessoMiddleware, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM clientes WHERE COALESCE(inativo, 0) = 0 ORDER BY nome'
    );
    res.json({ clientes: req.filtrarClientes(rows) });
  } catch (err) {
    console.error('[skill/clientes] erro:', err.message);
    res.status(500).json({ error: 'Erro interno.' });
  }
});

module.exports = router;
