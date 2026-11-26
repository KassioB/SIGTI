<p align="center"><img src="brand/atendo-logo.svg" alt="Atendo" height="64"></p>

#  Atendo (SIGTI) - Sistema de Gestão de Chamados de TI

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

O seed cria categorias, equipamentos, solicitantes e chamados de exemplo e, fora de produção, os usuários `admin` (senha `admin123`) e `gestao` (senha `gestao123`).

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

Para os visitantes não derrubarem as contas da casa, a demonstração protege as **contas originais**: as criadas por script, pelo seed ou pela própria demonstração, como a sua, as duas contas demo e os técnicos fictícios. Elas só podem ser editadas, desativadas ou excluídas por uma conta original que não seja demo, ou seja, por você. As contas criadas pela tela de cadastro, por um visitante ou por outra pessoa, continuam livres. Um administrador criado por um visitante também não é original, então não serve de atalho. Na tela de usuários, as contas protegidas aparecem com o selo "Protegida".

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
| `npx tsx src/scripts/seedDemo.ts [quantidade] [dias]` | Gera chamados de exemplo (`DEMO-*`) para popular o painel. Com `DEMO_LOGIN=true` o servidor faz isso sozinho quando os dados passam de 6 horas |

---

##  Publicação (Render + Neon)

O site roda como **um único serviço** no Render: o backend entrega a API e o frontend compilado no mesmo endereço. Assim o cookie de login é do próprio site e funciona também no Safari e no iPhone, que bloqueiam cookies entre domínios diferentes. A configuração está em [`render.yaml`](render.yaml).

1. **Banco (Neon):**
   - Crie um projeto na região *AWS US East 1 (N. Virginia)*, a mesma do serviço no Render.
   - Copie a connection string com *Connection pooling* **desligado** (sem `-pooler` no host).
2. **Site (Render):**
   - Clique em *New → Blueprint* e escolha este repositório.
   - Cole a connection string quando ele pedir a `DATABASE_URL` e clique em *Apply*.
   - O build instala as dependências, compila, aplica as migrações e roda o seed base (categorias, equipamentos e solicitantes). Em produção, os usuários padrão de senha conhecida não são criados.
3. **Seu administrador (opcional):** em `backend/`, com a `DATABASE_URL` do Neon, rode `npx tsx src/scripts/createUser.ts <usuario> <senha> "<nome>" ADMIN`.

Com `DEMO_LOGIN=true`, os chamados `DEMO-*` são gerados de novo quando passam de 6 horas: o servidor confere isso ao iniciar e depois de hora em hora. Assim a demonstração sempre mostra dados "de hoje". O que os visitantes mudarem nesses chamados é desfeito na renovação.

No plano gratuito, o serviço hiberna depois de 15 minutos sem visitas, e o primeiro acesso seguinte demora cerca de 1 minuto.
