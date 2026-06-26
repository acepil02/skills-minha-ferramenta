# acepil-skills-template

Template para desenvolvimento de **skills isoladas** para o Acepil CRM.
Um dev interno faz "Use this template", desenvolve a skill contra uma base de teste via Docker,
e entrega a pasta `src/skills/<id>/` para o Eric plugar no `acepil-crm`.

---

## Princípios

- **Sem mock data.** A skill consome dados do Postgres de teste (Docker local) via backend slim.
- **Backend slim**: só auth + endpoints que skills usam (sem ERP sync, Lívia, Reativação, etc.).
- **Sem segredos no repo**: nenhum `.env` real, nenhuma credencial hardcoded.
- **Lazy loading por skill**: cada skill carrega o chunk JS apenas ao ser aberta.
- **Escopo no backend**: Admin vê tudo, Gerente vê o time, Vendedor vê só a própria carteira.

---

## Pré-requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) em execução
- Node.js 20+

---

## Setup

### 1. Subir o Postgres de teste

O seed sintético já está versionado no repo — basta rodar:

```bash
docker compose up -d
```

Na primeira execução, o Postgres inicializa a base e aplica `db/init/01-seed.sql` automaticamente.
Verifique com: `docker compose logs -f db`

### 2. Configurar o backend slim

```bash
cd server
cp ../.env.example .env
npm install
npm run dev     # porta 3001
```

### 3. Subir o frontend

Em outro terminal, na raiz do projeto:

```bash
npm install
npm run dev     # porta 8080
```

Acesse http://localhost:8080 e faça login com um dos usuários abaixo.

---

## Usuários de teste

| Tipo      | E-mail                  | Senha     | Código vendedor |
|-----------|-------------------------|-----------|-----------------|
| Admin     | admin@exemplo.test      | teste123  | —               |
| Gerente   | gerente@exemplo.test    | teste123  | G01             |
| Vendedor  | vend1@exemplo.test      | teste123  | V01             |
| Vendedor  | vend2@exemplo.test      | teste123  | V02             |

O seed contém 30 clientes fictícios: 24 ativos (12 por vendedor) e 6 inativos.
O Gerente (G01) gerencia V01 e V02 — vê os 24 ativos.
Admin vê todos os 24 ativos.

---

## Criar uma nova skill

1. Copie a pasta `src/skills/minha-carteira/` com o novo nome (ex.: `minha-skill`).
2. Edite `manifest.ts`: altere `id`, `title`, `description`, `icon`, `order`.
3. Edite `index.tsx`: implemente o componente.
4. O sidebar detecta a skill automaticamente — **não edite** `registry.ts` nem as rotas.

### Regras do contrato

| Regra | Detalhe |
|---|---|
| A skill vive na própria pasta | Tudo em `src/skills/<id>/` — sem arquivos fora |
| Dados só via `skillApi` | Nunca fetch direto; nunca mock |
| Endpoint novo | Especifique na entrega para o Eric implementar no backend real |
| Estilo | Usar `components/ui/` + design tokens do `styles.css` |
| Deps novas | Listar na entrega (versão exata) para o Eric avaliar |

---

## Como o Eric pluga no acepil-crm

1. Copie `src/skills/<id>/` para `acepil-crm/src/skills/<id>/`.
2. Troque a importação do `skillApi` pelo api-client real do acepil-crm (mesma interface).
3. Implemente o(s) endpoint(s) novos no backend real, se houver.

---

## Estrutura

```
acepil-skills-template/
├─ docker-compose.yml          # Postgres de teste (porta 5433)
├─ .env.example                # Placeholders — copie para server/.env
├─ db/init/
│  └─ 01-seed.sql              # Seed sintético (100% fictício, versionado)
├─ reference/                  # Padrões reais do acepil-crm (somente leitura)
├─ server/                     # Backend slim (Express + pg + bcryptjs + jwt)
│  ├─ index.js                 # Ponto de entrada — porta 3001
│  ├─ auth.js                  # Middleware JWT + sessoes
│  ├─ scope.js                 # Middleware de escopo (Admin/Gerente/Vendedor)
│  └─ routes/
│     ├─ auth.js               # POST /api/auth/login, /logout, GET /me
│     └─ skill.js              # GET /api/skill/config, /clientes
└─ src/                        # Frontend (Vite + React + TanStack Router)
   ├─ lib/skill-api.ts         # Cliente HTTP → backend slim
   ├─ skills/
   │  ├─ types.ts              # Contrato SkillManifest
   │  ├─ registry.ts           # Auto-descoberta de manifests
   │  └─ minha-carteira/       # Skill de exemplo
   └─ routes/                  # Casca: login + layout de skills
```
