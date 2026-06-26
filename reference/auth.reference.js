// REFERÊNCIA — cópia de server/middleware/auth.js do acepil-crm.
// NÃO importar nem executar neste repositório.
// Serve para entender o padrão real de autenticação (JWT + tabela sessoes).

const jwt = require("jsonwebtoken");
// const pool = require("../database"); // módulo do acepil-crm, não disponível aqui

const JWT_SECRET = process.env.JWT_SECRET || "sales-monitor-dev-secret-change-me";

async function authMiddleware(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Token de autenticação ausente." });
  }

  try {
    // O token precisa existir em `sessoes` (permite invalidar no logout).
    const { rows: [sessao] } = await pool.query(
      "SELECT * FROM sessoes WHERE token = $1",
      [token]
    );
    if (!sessao) {
      return res.status(401).json({ error: "Sessão inválida ou expirada." });
    }
    if (new Date(sessao.expires_at).getTime() < Date.now()) {
      await pool.query("DELETE FROM sessoes WHERE token = $1", [token]);
      return res.status(401).json({ error: "Sessão expirada." });
    }

    let payload;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ error: "Token inválido." });
    }

    const { rows: [usuario] } = await pool.query(
      "SELECT id, nome, email, tipo, vendedor_codigo, ativo FROM usuarios WHERE id = $1",
      [payload.id]
    );
    if (!usuario || !usuario.ativo) {
      return res.status(401).json({ error: "Usuário inativo ou inexistente." });
    }

    req.usuario = usuario;
    req.token = token;
    next();
  } catch (err) {
    console.error("[auth] erro:", err.message);
    res.status(500).json({ error: "Erro interno de autenticação." });
  }
}

function exigirTipo(...tipos) {
  return (req, res, next) => {
    if (!req.usuario || !tipos.includes(req.usuario.tipo)) {
      return res.status(403).json({ error: "Acesso negado." });
    }
    next();
  };
}

module.exports = { authMiddleware, exigirTipo, JWT_SECRET };
