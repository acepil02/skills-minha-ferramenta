// REFERÊNCIA — cópia simplificada de server/scripts/cargaInicial.cjs do acepil-crm.
// NÃO executar neste repositório (depende de logger.cjs e CSVs de dados).
//
// Script de carga inicial: lê CSVs de códigos de clientes e sequências de saídas,
// autentica no ERP Shop Control 9 e persiste os dados no PostgreSQL.
//
// Notas de padrão para devs:
//   - Pool pg próprio deste script (fechado ao final com pool.end()).
//   - Parâmetros posicionais $1/$2/... — nunca concatenação de string SQL.
//   - Token ERP renovado automaticamente antes de expirar (margem de 60s).
//   - Upsert: INSERT ... ON CONFLICT DO UPDATE evita duplicatas.
//   - DELAY_MS = 50ms entre chamadas para não sobrecarregar o ERP.

const path = require("node:path");
const fs = require("node:fs");
const crypto = require("node:crypto");
const http = require("node:http");
const https = require("node:https");

// require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
// Credenciais lidas de variáveis de ambiente (sem hardcode):
const BASE  = (process.env.ERP_BASE_URL      || "").replace(/\/+$/, "");
const SERIE = process.env.ERP_SERIE          || "";
const FILIAL= process.env.ERP_COD_FILIAL     || "";
const SENHA = process.env.ERP_SENHA_MODULO   || "";

const { Pool } = require("pg");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : false,
});

const USER_AGENT    = "curl/8.19.0";
const DELAY_MS      = 50;
const HTTP_TIMEOUT_MS = 30_000;
const RENEW_MARGIN_MS = 60_000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── HTTP nativo (porta 6000 na bad-ports list do fetch/undici) ───────────────
function httpRequest(urlStr, { method = "GET", headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const lib = u.protocol === "https:" ? https : http;
    const req = lib.request(
      { hostname: u.hostname, port: u.port || (u.protocol === "https:" ? 443 : 80),
        path: u.pathname + u.search, method, headers },
      (res) => {
        let data = "";
        res.setEncoding("utf8");
        res.on("data", (c) => (data += c));
        res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, text: data }));
      },
    );
    req.on("error", reject);
    req.setTimeout(HTTP_TIMEOUT_MS, () =>
      req.destroy(new Error(`Timeout em ${method} ${u.pathname}`)));
    req.end();
  });
}

// ── Autenticação ERP ─────────────────────────────────────────────────────────
let _token = null, _expireAt = 0;
const nowUnix = () => Math.floor(Date.now() / 1000);

function buildSignature(method, ts) {
  return crypto.createHmac("sha256", SENHA)
    .update(`${String(method).toLowerCase()}${ts}`, "utf8").digest("base64");
}

function authedHeaders(method, ts) {
  return {
    Authorization: `Token ${_token}`,
    Signature: buildSignature(method, ts),
    Timestamp: String(ts),
    CodFilial: FILIAL,
    Accept: "*/*",
    "User-Agent": USER_AGENT,
    "Content-Type": "application/json",
    "Cache-Control": "no-cache",
  };
}

async function authenticate() {
  const url = `${BASE}/auth/?serie=${encodeURIComponent(SERIE)}&CodFilial=${encodeURIComponent(FILIAL)}`;
  const res = await httpRequest(url, { method: "GET", headers: { Accept: "*/*", "User-Agent": USER_AGENT } });
  if (res.status < 200 || res.status >= 300) throw new Error(`Auth ERP: HTTP ${res.status}`);
  const json = JSON.parse(res.text);
  const dados = json?.dados ?? json?.Dados ?? json;
  _token = dados?.token ?? dados?.Token ?? null;
  if (!_token) throw new Error("ERP não retornou token.");
  const expire = dados?.expireAt ?? dados?.ExpireAt;
  _expireAt = expire ? new Date(expire).getTime() : Date.now() + 60 * 60 * 1000;
}

async function ensureToken() {
  if (!_token || Date.now() >= _expireAt - RENEW_MARGIN_MS) await authenticate();
}

async function erpGet(pathname, { _retried } = {}) {
  await ensureToken();
  const ts = nowUnix();
  const res = await httpRequest(`${BASE}${pathname}`, { method: "GET", headers: authedHeaders("GET", ts) });
  if (res.status === 401 && !_retried) { _token = null; await authenticate(); return erpGet(pathname, { _retried: true }); }
  let json = null;
  try { json = JSON.parse(res.text); } catch { /* não-JSON */ }
  return { status: res.status, json };
}

function extractDado(json) {
  if (!json) return null;
  const d = json.dados ?? json.Dados ?? null;
  if (Array.isArray(d)) return d[0] ?? null;
  return d;
}

// ── Mapeadores ERP → schema Postgres ────────────────────────────────────────
const f = (obj, ...keys) => { for (const k of keys) if (obj && obj[k] != null) return obj[k]; return null; };
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };
const bool01 = (v) => (v ? 1 : 0);
const str = (v) => (v != null ? String(v) : null);

// Ver código completo em server/scripts/cargaInicial.cjs no acepil-crm.
// Os mapeadores mapCliente(), mapVenda(), mapProduto() transformam o JSON do ERP
// nos campos do schema Postgres usando parâmetros posicionais ($1, $2, ...).

// ── Upsert (pattern): INSERT ... ON CONFLICT DO UPDATE ───────────────────────
// Exemplo para clientes (ver SQL completo no acepil-crm):
//   INSERT INTO clientes (codigo, nome, ...) VALUES ($1, $2, ...)
//   ON CONFLICT (codigo) DO UPDATE SET nome = EXCLUDED.nome, ...

async function main() {
  console.log("=== CARGA INICIAL (referência) ===");
  if (!BASE || !SERIE || !FILIAL || !SENHA) {
    console.error("[ABORTADO] Defina ERP_BASE_URL, ERP_SERIE, ERP_COD_FILIAL, ERP_SENHA_MODULO.");
    process.exit(1);
  }
  await authenticate();
  console.log("✓ Autenticado no ERP.");
  // ... (ver lógica completa em server/scripts/cargaInicial.cjs)
  await pool.end();
}

main().catch((err) => { console.error("[FALHA FATAL]", err?.message || err); pool.end().catch(() => {}); process.exit(1); });
