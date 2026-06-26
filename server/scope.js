'use strict';
// Reproduz o middleware de escopo do acepil-crm:
//   admin    -> sem filtro (vê tudo)
//   gerente  -> própria carteira + vendedores do time (tabela `times`)
//   vendedor -> apenas o próprio vendedor_codigo
//
// Após este middleware:
//   req.codigosPermitidos -> Set<string> | null (null = acesso total)
//   req.filtrarClientes(rows)
//   req.filtrarOperacoes(rows)
const pool = require('./db');

async function codigosDoUsuario(usuario) {
  if (usuario.tipo === 'admin') return null;

  const codigos = new Set();
  if (usuario.vendedor_codigo) codigos.add(String(usuario.vendedor_codigo));

  if (usuario.tipo === 'gerente') {
    const { rows: vendedores } = await pool.query(
      `SELECT u.vendedor_codigo AS codigo
         FROM times t
         JOIN usuarios u ON u.id = t.vendedor_id
        WHERE t.gerente_id = $1 AND u.vendedor_codigo IS NOT NULL`,
      [usuario.id]
    );
    for (const v of vendedores) codigos.add(String(v.codigo));
  }

  return codigos;
}

async function acessoMiddleware(req, _res, next) {
  try {
    const permitidos = await codigosDoUsuario(req.usuario);
    req.codigosPermitidos = permitidos;

    const naCarteira = (v1, v2) => {
      if (permitidos === null) return true;
      return permitidos.has(String(v1 ?? '')) || permitidos.has(String(v2 ?? ''));
    };

    req.filtrarClientes = (rows) =>
      permitidos === null ? rows : rows.filter((c) => naCarteira(c.vendedor1_codigo, c.vendedor2_codigo));

    req.filtrarOperacoes = (rows) =>
      permitidos === null
        ? rows
        : rows.filter((op) =>
            naCarteira(op.codigo_vendedor_1 ?? op.vendedor_codigo, op.codigo_vendedor_2)
          );

    next();
  } catch (err) {
    console.error('[scope] erro:', err.message);
    next(err);
  }
}

module.exports = { acessoMiddleware, codigosDoUsuario };
