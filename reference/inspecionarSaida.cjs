// REFERÊNCIA — cópia de server/scripts/inspecionarSaida.cjs do acepil-crm.
// NÃO executar neste repositório (depende de logger.cjs e de server/.env com credenciais ERP).
//
// Inspeção pontual de uma saída (sequência) no ERP Shop Control 9 (IdealSoft).
//   node inspecionarSaida.cjs <sequencia>
//   ex.: node inspecionarSaida.cjs 1083486
//
// Notas de padrão para devs:
//   - Porta 6000 do ERP está na "bad ports list" do WHATWG fetch/undici → usa http nativo.
//   - User-Agent: "curl/8.19.0" é obrigatório; sem ele o ERP responde 401.
//   - Signature = base64(HMAC-SHA256(method_lowercase + timestamp_unix_s, SENHA_MODULO)).
//   - O ERP embrulha a resposta em { sucesso, statusCode, dados: { ... } }.

const path = require("node:path");
const crypto = require("node:crypto");
const http = require("node:http");
const https = require("node:https");

// require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
// Credenciais lidas de variáveis de ambiente:
const BASE = (process.env.ERP_BASE_URL || "").replace(/\/+$/, "");
const SERIE = process.env.ERP_SERIE || "";
const FILIAL = process.env.ERP_COD_FILIAL || "";
const SENHA = process.env.ERP_SENHA_MODULO || "";

const USER_AGENT = "curl/8.19.0";
const HTTP_TIMEOUT_MS = 30_000;

function httpRequest(urlStr, { method = "GET", headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const lib = u.protocol === "https:" ? https : http;
    const req = lib.request(
      {
        hostname: u.hostname,
        port: u.port || (u.protocol === "https:" ? 443 : 80),
        path: u.pathname + u.search,
        method,
        headers,
      },
      (res) => {
        let data = "";
        res.setEncoding("utf8");
        res.on("data", (c) => (data += c));
        res.on("end", () =>
          resolve({ status: res.statusCode, statusText: res.statusMessage || "", headers: res.headers, text: data }),
        );
      },
    );
    req.on("error", reject);
    req.setTimeout(HTTP_TIMEOUT_MS, () =>
      req.destroy(new Error(`Timeout (${HTTP_TIMEOUT_MS}ms) em ${method} ${u.pathname}`)),
    );
    req.end();
  });
}

const nowUnix = () => Math.floor(Date.now() / 1000);

function buildSignature(method, ts) {
  return crypto.createHmac("sha256", SENHA).update(`${String(method).toLowerCase()}${ts}`, "utf8").digest("base64");
}

function authedHeaders(method, ts, token) {
  return {
    Authorization: `Token ${token}`,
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
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Falha na autenticação com o ERP: HTTP ${res.status}`);
  }
  const json = JSON.parse(res.text);
  const dados = json?.dados ?? json?.Dados ?? json;
  const token = dados?.token ?? dados?.Token ?? dados?.access_token ?? null;
  if (!token) throw new Error("Autenticação do ERP não retornou token.");
  return token;
}

(async () => {
  const seq = process.argv[2] || "392874";

  if (!BASE || !SERIE || !FILIAL || !SENHA) {
    console.error("[ABORTADO] Defina ERP_BASE_URL, ERP_SERIE, ERP_COD_FILIAL, ERP_SENHA_MODULO no ambiente.");
    process.exit(1);
  }

  let token;
  try {
    console.error(`Autenticando no ERP (${BASE}) ...`);
    token = await authenticate();
    console.error("✓ Token obtido.");
  } catch (err) {
    console.error("[ERRO NA AUTENTICAÇÃO]", err?.message || err);
    process.exit(1);
  }

  const pathname = `/saidas/detalhes/${encodeURIComponent(seq)}`;
  try {
    console.error(`GET ${BASE}${pathname} ...`);
    const res = await httpRequest(`${BASE}${pathname}`, {
      method: "GET",
      headers: authedHeaders("GET", nowUnix(), token),
    });
    console.error(`HTTP ${res.status} ${res.statusText}`);
    try {
      console.log(JSON.stringify(JSON.parse(res.text), null, 2));
    } catch {
      console.log(res.text);
    }
    if (res.status < 200 || res.status >= 300) process.exit(1);
  } catch (err) {
    console.error("[ERRO NA CHAMADA]", err?.message || err);
    process.exit(1);
  }
})();
