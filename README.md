#  SIGTI - Sistema de Gestão de Chamados de TI

Sistema desenvolvido para gerenciamento de chamados internos do setor de TI do Laboratório Martins Pinto.

---

##  Objetivo

Centralizar, organizar e acompanhar as demandas de TI, substituindo processos informais (como WhatsApp), permitindo:

- Abertura de chamados
- Acompanhamento de status
- Histórico de atendimentos
- Organização e priorização de demandas

---

##  Estrutura do Projeto

```
sigti/
├── backend/   # API Node.js + Prisma
└── frontend/  # Aplicação React
```

---

##  Tecnologias Utilizadas

### Frontend
- React
- TypeScript

### Backend
- Node.js
- TypeScript
- Prisma ORM

### Banco de Dados
- SQLite (desenvolvimento local)
- PostgreSQL (produção, no Neon)

O backend escolhe o banco pela `DATABASE_URL`: se começar com `file:`, usa `prisma/sqlite/schema.prisma`; caso contrário, usa `prisma/schema.prisma`. Ao alterar os models, atualize os dois arquivos.

---

##  Como rodar o projeto

### 1. Clonar o repositório

```bash
git clone https://github.com/KassioB/SIGTI.git
```

### 2. Backend

Crie o arquivo `backend/.env`:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="troque-por-uma-chave-aleatoria"
PORT=3001
CORS_ORIGIN="http://localhost:5173"
NODE_ENV=development
DEMO_LOGIN=true
```

Instale as dependências, crie o banco local e inicie a API:

```bash
cd backend
npm install
npx prisma db push
npx prisma db seed
npm run dev
```

O seed cria os usuários `admin` (senha `admin123`) e `gestao` (senha `gestao123`), além de categorias, equipamentos, solicitantes e chamados de exemplo.

### 3. Frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Acesse http://localhost:5173.

### Acesso de demonstração

Com `DEMO_LOGIN=true`, a tela de login mostra dois botões que entram sem senha: um como administrador (conta `demo.admin`) e outro como usuário comum (conta `demo.usuario`, setor Gestão). As contas são criadas no primeiro acesso e restauradas a cada clique, mesmo que algum visitante as desative ou exclua.

Qualquer pessoa com o link entra como administrador, então só ligue essa opção em um banco de demonstração.

### Portas utilizadas

| Serviço  | Porta |
| -------- | ----- |
| Frontend | 5173  |
| Backend  | 3001  |

### Scripts úteis

Executados dentro de `backend/`:

| Comando | O que faz |
| ------- | --------- |
| `npm test` | Roda os testes |
| `npx tsx src/scripts/createUser.ts <usuario> <senha> "<nome>" [SETOR]` | Cria ou atualiza um usuário |
| `npx tsx src/scripts/seedDemo.ts [quantidade] [dias]` | Gera chamados de exemplo (`DEMO-*`) para popular o painel |

---

##  Publicação

### Banco de dados (Neon)

1. Crie o banco no Neon e copie a connection string **direta** (a que não tem `-pooler` no host).
2. Em `backend/`, com a `DATABASE_URL` apontando para essa connection string, crie as tabelas e o primeiro administrador:

```bash
npx prisma migrate deploy
npx tsx src/scripts/createUser.ts <usuario> <senha> "<nome>" ADMIN
```

Não rode o seed em produção sem trocar as senhas padrão.

### Backend

- **Build:** `npm install && npm run build`
- **Start:** `npm start`
- **Variáveis:** `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` (URL do frontend, sem `/` no final) e `NODE_ENV=production`; `DEMO_LOGIN=true` para mostrar os botões de demonstração

### Frontend

- **Build:** `npm run build` (gera a pasta `dist`)
- **Variável:** `VITE_API_URL` (URL do backend terminando em `/api`)
