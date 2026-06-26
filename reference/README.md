# reference/ — Somente Leitura

Arquivos de referência copiados do `acepil-crm`. **Não são importados pelo app nem pelo
backend slim** — servem exclusivamente para o Claude Code (ou o dev) entender os padrões
reais de autenticação, ingestão e inspeção de dados do ERP Shop Control 9.

| Arquivo | Origem | Para que serve |
|---|---|---|
| `auth.reference.js` | `server/middleware/auth.js` | Padrão real de JWT + sessoes |
| `inspecionarSaida.cjs` | `server/scripts/inspecionarSaida.cjs` | Como chamar o ERP para inspecionar uma saída |
| `ingestao.reference.cjs` | `server/scripts/cargaInicial.cjs` | Fluxo completo de ingestão ERP → Postgres |

> Credenciais hardcoded foram removidas; todas as variáveis sensíveis vêm de `.env`.
> Estes arquivos **não rodam** neste repositório pois dependem de módulos do acepil-crm
> (`logger.cjs`, `database.js`) que não estão incluídos.
