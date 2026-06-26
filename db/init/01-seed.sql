-- ============================================================
-- SEED SINTETICO -- acepil-skills-template
-- Dados 100% ficticios. NAO contem dados reais do acepil-crm.
-- Senha de todos os usuarios: teste123
-- ============================================================

DROP TABLE IF EXISTS sessoes       CASCADE;
DROP TABLE IF EXISTS times         CASCADE;
DROP TABLE IF EXISTS clientes      CASCADE;
DROP TABLE IF EXISTS configuracoes CASCADE;
DROP TABLE IF EXISTS usuarios      CASCADE;

CREATE TABLE usuarios (
  id               SERIAL PRIMARY KEY,
  nome             TEXT NOT NULL,
  email            TEXT NOT NULL UNIQUE,
  senha_hash       TEXT NOT NULL,
  tipo             TEXT NOT NULL DEFAULT 'vendedor',
  vendedor_codigo  TEXT,
  ativo            INTEGER NOT NULL DEFAULT 1,
  team             TEXT,
  created_at       TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);

CREATE TABLE sessoes (
  id         SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  token      TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);

CREATE TABLE times (
  id          SERIAL PRIMARY KEY,
  gerente_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  vendedor_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  UNIQUE (gerente_id, vendedor_id)
);

CREATE TABLE clientes (
  ordem              INTEGER,
  codigo             TEXT PRIMARY KEY,
  nome               TEXT,
  fantasia           TEXT,
  cidade             TEXT,
  uf                 TEXT,
  vendedor1_codigo   TEXT,
  vendedor1_nome     TEXT,
  vendedor2_codigo   TEXT,
  vendedor2_nome     TEXT,
  inativo            INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE configuracoes (
  id           INTEGER PRIMARY KEY,
  api_url      TEXT DEFAULT '',
  serie        TEXT DEFAULT '',
  cod_filial   TEXT DEFAULT '',
  senha_modulo TEXT DEFAULT '',
  last_sync_at TEXT,
  next_sync_at TEXT
);

CREATE INDEX idx_sessoes_token    ON sessoes (token);
CREATE INDEX idx_clientes_v1      ON clientes (vendedor1_codigo);
CREATE INDEX idx_clientes_v2      ON clientes (vendedor2_codigo);
CREATE INDEX idx_times_gerente_id ON times (gerente_id);

-- Usuarios ficticios (senha: teste123)
-- Hash: bcrypt.hashSync('teste123', 10)
INSERT INTO usuarios (id, nome, email, senha_hash, tipo, vendedor_codigo, ativo) VALUES
  (1,'Admin Exemplo',   'admin@exemplo.test',   '$2b$10$MzOZieelzIdAWJ/THOhfNuGFAlihaMRsUSgPGpB0MgHEFtXSC/0d2','admin',   NULL, 1),
  (2,'Gerente Exemplo', 'gerente@exemplo.test',  '$2b$10$MzOZieelzIdAWJ/THOhfNuGFAlihaMRsUSgPGpB0MgHEFtXSC/0d2','gerente','G01', 1),
  (3,'Vendedor Um',     'vend1@exemplo.test',    '$2b$10$MzOZieelzIdAWJ/THOhfNuGFAlihaMRsUSgPGpB0MgHEFtXSC/0d2','vendedor','V01',1),
  (4,'Vendedor Dois',   'vend2@exemplo.test',    '$2b$10$MzOZieelzIdAWJ/THOhfNuGFAlihaMRsUSgPGpB0MgHEFtXSC/0d2','vendedor','V02',1);

SELECT setval(pg_get_serial_sequence('usuarios','id'),(SELECT MAX(id) FROM usuarios));

-- Time: gerente (id=2) gerencia vend1 (id=3) e vend2 (id=4)
INSERT INTO times (gerente_id, vendedor_id) VALUES (2,3),(2,4);

-- Clientes ficticios: 12 V01 ativos + 12 V02 ativos + 3 V01 inativos + 3 V02 inativos = 30
INSERT INTO clientes (codigo,nome,cidade,uf,vendedor1_codigo,vendedor1_nome,inativo) VALUES
  ('C001','Cliente Teste 01',       'Sao Paulo',     'SP','V01','Vendedor Um', 0),
  ('C002','Empresa Exemplo Ltda 02','Campinas',       'SP','V01','Vendedor Um', 0),
  ('C003','Comercial Ficticia 03',  'Santos',         'SP','V01','Vendedor Um', 0),
  ('C004','Distribuidora Fake 04',  'Sorocaba',       'SP','V01','Vendedor Um', 0),
  ('C005','Industria Demo 05',      'Sao Bernardo',   'SP','V01','Vendedor Um', 0),
  ('C006','Varejo Teste 06',        'Guarulhos',      'SP','V01','Vendedor Um', 0),
  ('C007','Atacado Exemplo 07',     'Osasco',         'SP','V01','Vendedor Um', 0),
  ('C008','Servicos Ficticios 08',  'Ribeirao Preto', 'SP','V01','Vendedor Um', 0),
  ('C009','Tecnologia Fake 09',     'Sao Jose',       'SP','V01','Vendedor Um', 0),
  ('C010','Logistica Demo 10',      'Mogi das Cruzes','SP','V01','Vendedor Um', 0),
  ('C011','Construcao Teste 11',    'Piracicaba',     'SP','V01','Vendedor Um', 0),
  ('C012','Consultoria Exemplo 12', 'Barueri',        'SP','V01','Vendedor Um', 0),
  ('C013','Cliente Teste 13',       'Rio de Janeiro', 'RJ','V02','Vendedor Dois',0),
  ('C014','Empresa Exemplo Ltda 14','Niteroi',        'RJ','V02','Vendedor Dois',0),
  ('C015','Comercial Ficticia 15',  'Petropolis',     'RJ','V02','Vendedor Dois',0),
  ('C016','Distribuidora Fake 16',  'Macae',          'RJ','V02','Vendedor Dois',0),
  ('C017','Industria Demo 17',      'Volta Redonda',  'RJ','V02','Vendedor Dois',0),
  ('C018','Varejo Teste 18',        'Nova Friburgo',  'RJ','V02','Vendedor Dois',0),
  ('C019','Atacado Exemplo 19',     'Resende',        'RJ','V02','Vendedor Dois',0),
  ('C020','Servicos Ficticios 20',  'Angra dos Reis', 'RJ','V02','Vendedor Dois',0),
  ('C021','Tecnologia Fake 21',     'Teresopolis',    'RJ','V02','Vendedor Dois',0),
  ('C022','Logistica Demo 22',      'Campos',         'RJ','V02','Vendedor Dois',0),
  ('C023','Construcao Teste 23',    'Belford Roxo',   'RJ','V02','Vendedor Dois',0),
  ('C024','Consultoria Exemplo 24', 'Sao Goncalo',    'RJ','V02','Vendedor Dois',0),
  ('C025','Inativo Fake 25',        'Belo Horizonte', 'MG','V01','Vendedor Um', 1),
  ('C026','Inativo Fake 26',        'Contagem',       'MG','V01','Vendedor Um', 1),
  ('C027','Inativo Fake 27',        'Uberlandia',     'MG','V01','Vendedor Um', 1),
  ('C028','Inativo Fake 28',        'Curitiba',       'PR','V02','Vendedor Dois',1),
  ('C029','Inativo Fake 29',        'Londrina',       'PR','V02','Vendedor Dois',1),
  ('C030','Inativo Fake 30',        'Maringa',        'PR','V02','Vendedor Dois',1);

-- Configuracoes (sem credenciais ERP — campos sensiveis em branco)
INSERT INTO configuracoes (id,api_url,serie,cod_filial,senha_modulo,last_sync_at,next_sync_at)
VALUES (1,'','','','','2026-01-01T00:00:00Z','2026-01-01T00:05:00Z');

-- Contagens esperadas:
-- usuarios: 4 | times: 2 | clientes: 30 (24 ativos) | configuracoes: 1