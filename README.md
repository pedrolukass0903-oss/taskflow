# TaskFlow — Gerenciador de Tarefas Full Stack

Projeto acadêmico com frontend em HTML/CSS/JavaScript puro, API REST em Node.js/Express e banco PostgreSQL no Supabase.

## Funcionalidades
- Cadastro e login com Supabase Auth
- Criar, listar, editar, concluir e excluir tarefas
- Prioridade, categoria e data de vencimento
- Busca e filtros
- Dashboard com indicadores
- Isolamento de dados: cada usuário acessa somente suas tarefas (RLS)

## Estrutura
- `frontend/`: aplicação estática (Vercel)
- `backend/`: API REST (Render)
- `database/schema.sql`: tabela, índices e políticas RLS

## 1. Configurar o Supabase
1. Crie um projeto no Supabase.
2. Abra **SQL Editor** e execute `database/schema.sql`.
3. Em **Authentication > Providers > Email**, mantenha Email habilitado.
4. Em **Project Settings > API**, copie a Project URL e a chave pública `anon`/`publishable`.
5. Não coloque a chave `service_role` no frontend. Este projeto não precisa dela.

## 2. Configurar o backend
Entre na pasta `backend` e crie `.env` a partir de `.env.example`:

```env
PORT=3001
SUPABASE_URL=https://SEU-PROJETO.supabase.co
SUPABASE_ANON_KEY=SUA_CHAVE_PUBLICA
FRONTEND_ORIGIN=http://localhost:5500
```

Instale e execute:

```bash
npm install
npm run dev
```

Teste `http://localhost:3001/api/health`.

## 3. Configurar o frontend
Edite `frontend/js/config.js`:

```js
window.TASKFLOW_CONFIG = {
  SUPABASE_URL: "https://SEU-PROJETO.supabase.co",
  SUPABASE_ANON_KEY: "SUA_CHAVE_PUBLICA",
  API_BASE_URL: "http://localhost:3001"
};
```

Sirva a pasta `frontend` com Live Server (VS Code) ou outro servidor estático. Não abra `index.html` diretamente como arquivo.

## 4. Publicar para entregar ao professor

### GitHub
1. Crie um repositório chamado `taskflow`.
2. Envie todo o conteúdo desta pasta para o repositório.
3. O link do código ficará no formato `https://github.com/SEU-USUARIO/taskflow`.

### Render (backend)
1. Crie um Web Service conectado ao repositório.
2. Em **Root Directory**, informe `backend`.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Cadastre `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `FRONTEND_ORIGIN` nas variáveis de ambiente. `PORT` é fornecida pelo Render.
6. Após publicar, copie a URL do serviço, por exemplo `https://taskflow-api.onrender.com`.

### Vercel (frontend)
1. Importe o mesmo repositório na Vercel.
2. Em **Root Directory**, informe `frontend`.
3. Framework Preset: `Other`.
4. Build Command: deixe vazio; Output Directory: `.`.
5. Antes de publicar, atualize `frontend/js/config.js` com a URL pública do backend Render e os dados públicos do Supabase.
6. Em `FRONTEND_ORIGIN` no Render, coloque a URL pública da Vercel.
7. Publique novamente o backend se alterou `FRONTEND_ORIGIN`.

## Endpoints da API
- `GET /api/health`
- `GET /api/tasks`
- `POST /api/tasks`
- `PATCH /api/tasks/:id`
- `DELETE /api/tasks/:id`

Todas as rotas `/api/tasks` exigem `Authorization: Bearer <access_token>` obtido no login do Supabase.

## Segurança
- A chave pública do Supabase pode ficar no frontend.
- Nunca publique `service_role`, senhas ou tokens.
- A API valida o token com Supabase Auth.
- As operações usam o token do usuário e respeitam as políticas RLS.
