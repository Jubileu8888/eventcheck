# EventCheck — Sistema de Contabilização de Visitantes por QR Code

> Sistema profissional para contagem de visitantes em eventos presenciais usando QR Code dinâmico com prevenção de duplicatas e atualizações em tempo real.

---

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Funcionalidades](#funcionalidades)
3. [Stack Tecnológica](#stack-tecnológica)
4. [Arquitetura](#arquitetura)
5. [Estrutura de Pastas](#estrutura-de-pastas)
6. [Banco de Dados](#banco-de-dados)
7. [Como Rodar Localmente](#como-rodar-localmente)
8. [Variáveis de Ambiente](#variáveis-de-ambiente)
9. [Deploy em Produção](#deploy-em-produção)
10. [Segurança](#segurança)
11. [Fluxo de Funcionamento](#fluxo-de-funcionamento)

---

## Visão Geral

O EventCheck é um sistema SaaS para contabilização de visitantes em eventos presenciais. Um QR Code é exibido em uma tela/TV na entrada do evento. Quando o visitante escaneia com o celular, o sistema registra automaticamente a presença com:

- **Deduplicação** por `deviceId` (UUID persistente no localStorage)
- **Proteção anti-flood** por IP com rate limiting
- **QR Code dinâmico** que expira a cada 15 segundos (evita compartilhamento via WhatsApp)
- **Realtime** via Socket.IO (contador atualiza sem reload)
- **Painel admin** completo com analytics e exportação CSV

---

## Funcionalidades

### Painel Admin
- ✅ Login com JWT seguro
- ✅ Dashboard com métricas em tempo real
- ✅ Criar, editar e encerrar eventos
- ✅ Visualizar analytics por hora
- ✅ Exportar check-ins em CSV
- ✅ Gerenciar status do evento (ativo/pausado/encerrado)

### QR Code Display
- ✅ QR Code atualiza automaticamente a cada 12s
- ✅ Token expira em 15s (impede compartilhamento)
- ✅ Contador de visitantes em tempo real na tela
- ✅ Barra de countdown visual
- ✅ Responsivo para TV, tablet, monitor

### Página do Visitante (após escanear)
- ✅ Feedback imediato: registrado / já registrado / expirado
- ✅ Totalmente responsiva para mobile
- ✅ Sem instalação de app necessária

### Segurança
- ✅ `deviceId` UUID persistente no localStorage
- ✅ Registro de IP e User-Agent
- ✅ Rate limiting por IP (5 req/min no check-in)
- ✅ Validação Zod em todos os inputs
- ✅ JWT para autenticação admin
- ✅ Tokens QR de curta duração (15s)
- ✅ Headers de segurança (X-Frame-Options, etc.)

---

## Stack Tecnológica

| Camada | Tecnologia |
|--------|------------|
| Frontend | Next.js 14 (App Router), React 18, TypeScript |
| Estilo | TailwindCSS |
| Backend | Next.js API Routes + Socket.IO standalone |
| ORM | Prisma 5 |
| Banco de Dados | MySQL 8 |
| Autenticação | JWT (jose) |
| Realtime | Socket.IO 4 |
| QR Code | qrcode library |
| Validação | Zod |
| Rate Limiting | rate-limiter-flexible |
| Charts | Recharts |
| Containers | Docker + Docker Compose |

---

## Arquitetura

```
┌─────────────────────────────────────────────────────────┐
│                    Cliente (Browser)                     │
│  ┌──────────────┐  ┌───────────────┐  ┌──────────────┐  │
│  │ Painel Admin │  │  Display QR   │  │ Scan Page    │  │
│  │ /admin/*     │  │ /display/:id  │  │ /scan/:id    │  │
│  └──────┬───────┘  └───────┬───────┘  └──────┬───────┘  │
└─────────┼──────────────────┼─────────────────┼──────────┘
          │                  │                 │
          ▼                  ▼                 ▼
┌─────────────────────────────────────────────────────────┐
│              Next.js App (porta 3000)                   │
│                                                         │
│  API Routes:                                            │
│  POST /api/auth/login          ← Login admin            │
│  GET  /api/events              ← Lista eventos          │
│  POST /api/events              ← Cria evento            │
│  GET  /api/events/:id          ← Detalhe evento         │
│  PATCH /api/events/:id         ← Atualiza evento        │
│  GET  /api/qr/:eventId         ← Gera token QR          │
│  POST /api/checkin             ← Processa check-in      │
│  GET  /api/admin/stats         ← Dashboard stats        │
│  GET  /api/admin/events/:id/analytics ← Analytics       │
│  GET  /api/admin/events/:id/export    ← Export CSV      │
└───────────────────┬─────────────────────────────────────┘
                    │
          ┌─────────▼─────────┐
          │   Prisma ORM      │
          └─────────┬─────────┘
                    │
          ┌─────────▼─────────┐
          │  MySQL Database   │
          │  admins           │
          │  events           │
          │  checkins         │
          │  qr_tokens        │
          │  device_logs      │
          │  audit_logs       │
          └───────────────────┘

Socket.IO Server (porta 3001):
  - Recebe POST /internal/checkin do Next.js
  - Emite evento `checkin:new` para sala `admin:{eventId}`
  - Emite evento `checkin:count` para sala `display:{eventId}`
  - Emite evento `qr:refresh` para sala `display:{eventId}`
```

---

## Estrutura de Pastas

```
eventcheck/
├── prisma/
│   ├── schema.prisma          # Modelos do banco de dados
│   └── seed.ts                # Dados iniciais
├── socket-server/
│   └── index.ts               # Servidor Socket.IO standalone
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── api/               # API Routes
│   │   │   ├── auth/login/    # POST — Login admin
│   │   │   ├── events/        # CRUD eventos
│   │   │   ├── qr/[eventId]/  # Geração de QR tokens
│   │   │   ├── checkin/       # Processamento de check-ins
│   │   │   └── admin/         # Stats, analytics, export
│   │   ├── admin/             # Pages do painel admin
│   │   │   ├── login/
│   │   │   ├── dashboard/
│   │   │   └── events/
│   │   ├── display/[eventId]/ # Tela do QR Code (TV/monitor)
│   │   ├── scan/[eventId]/    # Página do visitante (mobile)
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── hooks/                 # React hooks reutilizáveis
│   │   ├── useAuth.ts         # Autenticação admin
│   │   ├── useDeviceId.ts     # UUID persistente no dispositivo
│   │   └── useSocket.ts       # Socket.IO (admin + display)
│   ├── lib/
│   │   ├── auth/jwt.ts        # Geração e verificação de JWT
│   │   ├── db/prisma.ts       # Singleton Prisma Client
│   │   ├── security/          # Rate limiting
│   │   └── validation/        # Schemas Zod
│   ├── middleware/
│   │   └── auth.ts            # HOF withAuth para API Routes
│   ├── services/              # Lógica de negócio
│   │   ├── authService.ts
│   │   ├── checkinService.ts  # Core — validação e registro
│   │   ├── eventService.ts
│   │   └── qrService.ts       # Geração de tokens QR
│   └── types/
│       └── index.ts           # TypeScript interfaces
├── .env.example
├── docker-compose.yml
├── Dockerfile
├── next.config.js
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

---

## Banco de Dados

### Modelo `checkins`
Tabela central. Constraint `UNIQUE(eventId, deviceId)` garante que cada dispositivo seja contado apenas uma vez por evento.

```sql
checkins (
  id          UUID PRIMARY KEY,
  event_id    UUID NOT NULL,
  device_id   VARCHAR(36) NOT NULL,  -- UUID do localStorage
  ip_address  VARCHAR(45) NOT NULL,   -- IPv4 ou IPv6
  user_agent  TEXT,
  fingerprint VARCHAR(64),
  checked_in_at DATETIME DEFAULT NOW(),
  UNIQUE KEY (event_id, device_id)
)
```

### Modelo `qr_tokens`
Tokens de curta duração. `expires_at` é verificado a cada scan — tokens > 15s são rejeitados.

### Modelo `device_logs`
Auditoria completa de todas as tentativas (success, duplicate, rate_limited, etc).

---

## Como Rodar Localmente

### Pré-requisitos
- Node.js 20+
- MySQL 8 (ou Docker)

### 1. Clone e instale
```bash
git clone <repo>
cd eventcheck
npm install
```

### 2. Configure o ambiente
```bash
cp .env.example .env
# Edite .env com suas configurações
```

### 3. Inicie o MySQL (via Docker)
```bash
docker-compose up mysql -d
```

### 4. Rode as migrations e seed
```bash
npm run db:migrate
npm run db:seed
```

### 5. Inicie o servidor
```bash
# Terminal 1 — Next.js
npm run dev

# Terminal 2 — Socket.IO (realtime)
npx tsx socket-server/index.ts
```

### 6. Acesse
- **Painel Admin:** http://localhost:3000/admin/login
  - Email: `admin@eventcheck.com`
  - Senha: `admin123`

### Usando Docker Compose completo
```bash
docker-compose up --build
```

---

## Variáveis de Ambiente

| Variável | Descrição | Padrão |
|----------|-----------|--------|
| `DATABASE_URL` | Connection string MySQL | — |
| `JWT_SECRET` | Segredo JWT (min 32 chars) | — |
| `JWT_EXPIRES_IN` | Validade do token admin | `8h` |
| `NEXT_PUBLIC_APP_URL` | URL pública da aplicação | `http://localhost:3000` |
| `NEXT_PUBLIC_SOCKET_URL` | URL do servidor Socket.IO | `http://localhost:3001` |
| `SOCKET_PORT` | Porta do Socket.IO server | `3001` |
| `SOCKET_CORS_ORIGIN` | CORS do Socket.IO | `http://localhost:3000` |
| `QR_TOKEN_TTL_SECONDS` | Validade do token QR | `15` |
| `QR_REFRESH_INTERVAL_MS` | Intervalo de refresh do QR | `12000` |
| `RATE_LIMIT_CHECKIN_POINTS` | Tentativas de check-in por janela | `5` |
| `RATE_LIMIT_CHECKIN_DURATION` | Janela em segundos | `60` |

---

## Deploy em Produção

### Vercel + PlanetScale (MySQL serverless)
```bash
# 1. Crie banco no PlanetScale
# 2. Configure DATABASE_URL no Vercel
# 3. Push para main — deploy automático

vercel --prod
```

### Railway
```bash
# 1. Crie projeto no Railway
# 2. Adicione serviço MySQL
# 3. Configure variáveis de ambiente
# 4. Deploy via GitHub ou Railway CLI

railway up
```

### VPS Ubuntu (Nginx + PM2)
```bash
# 1. Instale Node 20, MySQL 8, Nginx

# 2. Clone e configure
git clone <repo> /var/www/eventcheck
cd /var/www/eventcheck
npm ci
cp .env.example .env  # configure DATABASE_URL, JWT_SECRET, etc.

# 3. Build
npm run build
npm run db:migrate:prod

# 4. PM2
npm install -g pm2
pm2 start npm --name "eventcheck-app" -- start
pm2 start npx --name "eventcheck-socket" -- tsx socket-server/index.ts
pm2 save
pm2 startup

# 5. Nginx
# /etc/nginx/sites-available/eventcheck
server {
    listen 80;
    server_name seu-dominio.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;
    }

    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

---

## Segurança

### Camadas de proteção contra duplicatas

1. **deviceId (principal):** UUID gerado e persistido no `localStorage`. Único constraint `UNIQUE(eventId, deviceId)` no banco garante a deduplicação real.

2. **Token QR dinâmico:** Expira em 15 segundos. Impede que alguém tire foto do QR e compartilhe no grupo — quando o amigo tentar escanear, o token já terá expirado.

3. **Rate limiting por IP:** Máximo de 5 tentativas por minuto por IP. Protege contra scripts automatizados. **Não é a camada principal** pois múltiplos dispositivos podem compartilhar o mesmo IP em redes corporativas/Wi-Fi do evento.

4. **User-Agent logging:** Registrado para análise de padrões suspeitos.

5. **Validação Zod:** Todos os inputs são validados e sanitizados antes de chegar aos services.

### Por que não só IP?
Em eventos com Wi-Fi, dezenas ou centenas de pessoas compartilham o mesmo IP externo. Usar IP como identificador principal causaria bloqueios injustos. O `deviceId` no localStorage é a abordagem correta para este cenário.

---

## Fluxo de Funcionamento

```
1. Admin faz login → recebe JWT (8h)

2. Admin cria evento → sistema gera slug único

3. Admin abre /display/:eventId (numa TV/tablet na entrada)
   └─ Página chama GET /api/qr/:eventId a cada 12s
   └─ Cada chamada gera um UUID token com TTL de 15s
   └─ QR Code é gerado com URL: /scan/:eventId?token=UUID

4. Visitante escaneia o QR com o celular
   └─ Browser abre /scan/:eventId?token=UUID
   └─ JavaScript gera/recupera deviceId do localStorage
   └─ POST /api/checkin { eventId, deviceId, token }

5. Backend valida:
   ├─ Rate limit por IP → 429 se excedido
   ├─ Zod validation → 400 se inválido
   ├─ Evento existe e está ACTIVE → 400 se não
   ├─ Token QR não expirou → 400 se expirado
   ├─ deviceId não usou este evento → 409 se duplicado
   └─ Capacidade não atingida → 400 se cheio

6. Check-in registrado:
   ├─ INSERT INTO checkins (eventId, deviceId, ip, userAgent)
   ├─ INSERT INTO device_logs (action: CHECKIN_SUCCESS)
   └─ POST http://socket-server:3001/internal/checkin
      └─ Socket.IO emite `checkin:new` para sala `admin:{eventId}`
         └─ Dashboard admin atualiza contador em tempo real

7. Visitante vê feedback:
   ├─ ✅ "Bem-vindo ao Evento X!" (success)
   ├─ 🔵 "Você já foi contabilizado!" (duplicate)
   ├─ ⏱ "QR Code expirado, escaneie o novo" (expired)
   └─ ❌ "Evento encerrado" (inactive)
```

---

## Comandos Úteis

```bash
# Desenvolvimento
npm run dev                    # Inicia Next.js em modo dev
npx tsx socket-server/index.ts # Inicia Socket.IO

# Banco de dados
npm run db:migrate             # Aplica migrations (dev)
npm run db:migrate:prod        # Aplica migrations (produção)
npm run db:seed                # Popula dados iniciais
npm run db:studio              # Abre Prisma Studio (GUI)
npm run db:reset               # Reseta banco (cuidado!)
npm run db:generate            # Regenera Prisma Client

# Build e produção
npm run build                  # Build de produção
npm run start                  # Inicia em modo produção
npm run lint                   # Verificação de código
```

---

## Licença

MIT — Livre para uso comercial e pessoal.
