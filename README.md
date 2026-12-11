# Diário CA — Portal Escolar

Aplicação web para gestão acadêmica e comunicação escolar (ETEC), construída com **Laravel 13**, autenticação via **Laravel Sanctum** e interface frontend estática em HTML, CSS e JavaScript vanilla.

---

## Sumário

- [Visão Geral](#visão-geral)
- [Tecnologias Utilizadas](#tecnologias-utilizadas)
- [Pré-requisitos](#pré-requisitos)
- [Instalação e Inicialização](#instalação-e-inicialização)
- [Perfis de Acesso e Funcionalidades](#perfis-de-acesso-e-funcionalidades)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Principais Endpoints da API](#principais-endpoints-da-api)
- [Testes](#testes)

---

## Visão Geral

O **Diário CA** centraliza a rotina escolar entre **Alunos**, **Coordenadores** e **Coordenador Geral**, oferecendo controle de eventos, inscrições, reservas de espaços, autorizações de publicação, grade horária semanal, salas físicas, reclamações/suporte e notificações.

---

## Tecnologias Utilizadas

- **Backend:** PHP `^8.3`, Laravel `^13.17`, Laravel Sanctum `^4.0`
- **Banco de Dados:** SQLite (padrão local em `database/database.sqlite`, configurável via `.env`)
- **Frontend:** HTML5, CSS3, JavaScript (servido diretamente de `public/`)
- **Build / Dev Tools:** Vite `^8.0`, Tailwind CSS `^4.0`, PHPUnit `^12.5`, Laravel Pint

---

## Pré-requisitos

- **PHP 8.3+** (com extensões padrão do Laravel: `pdo_sqlite`, `mbstring`, `openssl`, `fileinfo`, etc.)
- **Composer**
- **Node.js e npm** *(opcional — necessário apenas caso utilize os scripts do Vite)*

---

## Instalação e Inicialização

1. **Clone o repositório e acesse a pasta do projeto:**
   ```bash
   git clone <url-do-repositorio>
   cd diarioCA
   ```

2. **Instale as dependências PHP:**
   ```bash
   composer install
   ```

3. **Configure o arquivo de ambiente:**
   ```bash
   cp .env.example .env
   ```
   *(No Windows PowerShell: `Copy-Item .env.example .env`)*

4. **Gere a chave da aplicação:**
   ```bash
   php artisan key:generate
   ```

5. **Crie o banco SQLite, execute as migrations e popule os dados iniciais:**
   ```bash
   # Windows PowerShell
   New-Item -ItemType File -Path database/database.sqlite -Force | Out-Null

   # Linux / macOS
   touch database/database.sqlite

   php artisan migrate --seed
   ```

6. **Inicie o servidor local:**
   ```bash
   php artisan serve
   ```

7. **Acesse no navegador:**
   - **URL principal:** `http://127.0.0.1:8000` (redireciona automaticamente para `/login.html`)

> **Atalho:** O `composer.json` também disponibiliza o script `composer setup` para automatizar a configuração inicial.

### Credenciais de Exemplo (Seeders)

Após executar `php artisan migrate --seed`, você pode testar o sistema com os usuários criados em `database/seeders/UsuariosSeeder.php`:

| Perfil | E-mail | Senha |
| :--- | :--- | :--- |
| **Coordenador Geral** | `geral@cps.sp.gov.br` | `password` |
| **Coordenador de Curso (DS)** | `coordenador@cps.sp.gov.br` | `123456` |

---

## Perfis de Acesso e Funcionalidades

### Aluno (`public/index.html`)
- Cadastro público de conta com seleção de classe (`/cadastro`)
- Visualização do dashboard inicial (`/inicio`)
- Consulta de eventos e realização/cancelamento de inscrições
- Consulta da grade horária semanal
- Abertura e acompanhamento de reclamações/suporte
- Envio de documentos e solicitações com anexo (PDF, imagem ou Word) à coordenação
- Visualização e marcação de notificações como lidas

### Coordenador (`public/coordenador.html`)
- Gestão de eventos (criação, visualização e exclusão) e atualização de status de inscrições
- Aprovação ou recusa de solicitações de eventos/reservas de espaço
- Aprovação ou recusa de solicitações de autorização de publicação
- Cadastro e consulta da grade horária semanal
- Gestão de salas físicas
- Resposta a reclamações/suporte

### Coordenador Geral (`public/coordenador-geral.html`)
- Todas as permissões de coordenação
- Acesso ao painel de eventos, calendário, reclamações e autorizações de publicação
- Gestão e cadastro de novos coordenadores e consulta de catálogos (`/coordenadores`)

---

## Estrutura do Projeto

```text
diarioCA/
├── app/
│   ├── Http/Controllers/   # Controllers da API REST
│   └── Models/             # Models Eloquent (Usuario, Evento, Classe, Sala, etc.)
├── database/
│   ├── migrations/         # Estrutura das tabelas do banco
│   └── seeders/            # Seeders de cursos, catálogos, usuários e movimentações
├── public/                 # Frontend estático (login.html, index.html, coordenador*.html, JS/CSS)
├── mobile/                 # Aplicativo mobile (React Native + Expo + TypeScript)
├── routes/
│   ├── api.php             # Rotas da API (/api/*) protegidas por Sanctum
│   └── web.php             # Redirecionamento da raiz (/) para /login.html
└── tests/
    └── Feature/            # Testes automatizados (PortalEscolarTest.php, MobileApiTest.php)
```

> **Cache do frontend:** as páginas carregam `styles.css` e os scripts com `?v=...`.
> Ao alterar CSS ou JavaScript em `public/`, atualize esse parâmetro nos HTMLs
> para forçar os navegadores a baixar a versão nova.

---

## Principais Endpoints da API

Todas as rotas abaixo estão prefixadas em `/api` (definidas em `routes/api.php`).

### Rotas Públicas
- `POST /api/login` — Autenticação (retorna token Sanctum)
- `GET /api/cadastro/classes` — Lista classes disponíveis para cadastro
- `POST /api/cadastro` — Cadastro de novo aluno

### Rotas Protegidas (`auth:sanctum`)
- `GET /api/me` e `POST /api/logout` — Dados do usuário autenticado e logout
- `GET /api/inicio` — Dados do dashboard
- `GET/POST/DELETE /api/eventos` e `GET /api/eventos/{evento}` — Gestão de eventos
- `GET /api/inscricoes`, `POST /api/eventos/{evento}/inscrever`, `PATCH /api/inscricoes/{inscricao}/cancelar` — Inscrições em eventos
- `GET/POST /api/solicitacoes-eventos`, `PATCH .../aprovar`, `PATCH .../recusar` — Solicitações de eventos/espaços
- `GET/POST /api/solicitacoes-publicacao`, `PATCH .../aprovar`, `PATCH .../recusar` — Autorizações de publicação
- `GET/POST /api/grade` — Grade horária semanal
- `GET/POST/DELETE /api/salas` — Salas físicas
- `GET/POST /api/reclamacoes`, `PATCH /api/reclamacoes/{reclamacao}/responder` — Reclamações e suporte
- `GET /api/notificacoes`, `PATCH /api/notificacoes/todas-lidas`, `PATCH /api/notificacoes/{notificacao}/lida` — Notificações
- `GET/POST /api/coordenadores` e `GET /api/coordenadores/catalogos` — Gestão de coordenadores (Coordenador Geral)

### Rotas do Aplicativo Mobile
- `POST /api/auth/login` e `POST /api/auth/logout` — Autenticação do app (token Sanctum)
- `GET /api/auth/me` — Dados do aluno/coordenador autenticado
- `GET /api/events`, `GET /api/events/{id}`, `POST/DELETE /api/events/{id}/subscribe` — Eventos e inscrições
- `GET /api/schedule/week` — Grade horária da semana
- `GET /api/rooms`, `GET/POST /api/reservations` — Salas e reservas de espaço
- `GET /api/notifications`, `PATCH /api/notifications/{id}/read` — Notificações
- `GET /api/complaints/categories`, `GET/POST /api/complaints` — Reclamações e suporte

---

## Aplicativo Mobile (`mobile/`)

Aplicativo em **React Native + Expo + TypeScript** que consome a mesma API do portal.

### Configuração

```bash
cd mobile
npm install
```

Copie `mobile/.env.example` para `mobile/.env` e ajuste `EXPO_PUBLIC_API_URL`:

- **Emulador Android:** `http://10.0.2.2:8000/api`
- **Simulador iOS / Web:** `http://localhost:8000/api`
- **Dispositivo físico na mesma rede Wi-Fi:** `http://SEU_IP_LOCAL:8000/api`

Inicie a API com `php artisan serve --host=0.0.0.0 --port=8000` e depois:

```bash
cd mobile
npx expo start
```

Use as mesmas credenciais de demonstração da seção [Credenciais de Exemplo](#credenciais-de-exemplo-seeders).

---

## Testes

Para executar a suíte de testes automatizados:

```bash
php artisan test
```
ou
```bash
composer test
```
