'use strict';
// Reproduz o padrão real de auth do acepil-crm:
//   - JWT validado + verificação de sessão ativa na tabela `sessoes`
//   - `req.usuario` populado para uso nas rotas protegidas
const jwt = require('jsonwebtoken');

const pool = require('./db');

const JWT_SECRET = process.env.JWT_SECRET || 'skills-dev-secret-troque-em-producao';
const TOKEN_TTL_HORAS = 8;

async function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Token de autenticação ausente.' });
  }

  try {
    // Valida existência da sessão (permite invalidar via logout).
    const { rows: [sessao] } = await pool.query(
      'SELECT * FROM sessoes WHERE token = $1',
      [token]
    );
    if (!sessao) {
      return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
    }
    if (new Date(sessao.expires_at).getTime() < Date.now()) {
      await pool.query('DELETE FROM sessoes WHERE token = $1', [token]);
      return res.status(401).json({ error: 'Sessão expirada.' });
    }

    let payload;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Token inválido.' });
    }

    const { rows: [usuario] } = await pool.query(
      'SELECT id, nome, email, tipo, vendedor_codigo, ativo FROM usuarios WHERE id = $1',
      [payload.id]
    );
    if (!usuario || !usuario.ativo) {
      return res.status(401).json({ error: 'Usuário inativo ou inexistente.' });
    }

    req.usuario = usuario;
    req.token = token;
    next();
  } catch (err) {
    console.error('[auth] erro:', err.message);
    res.status(500).json({ error: 'Erro interno de autenticação.' });
  }
}

// Restringe a rota a determinados tipos (ex.: exigirTipo('admin')).
function exigirTipo(...tipos) {
  return (req, res, next) => {
    if (!req.usuario || !tipos.includes(req.usuario.tipo)) {
      return res.status(403).json({ error: 'Acesso negado.' });
    }
    next();
  };
}

module.exports = { authMiddleware, exigirTipo, JWT_SECRET, TOKEN_TTL_HORAS };
