#!/usr/bin/env bash
# setup.sh — Configura e inicia o EventCheck localmente
set -e

echo "🚀 EventCheck — Setup Local"
echo "================================"

# 1. Verifica Node
if ! command -v node &> /dev/null; then
  echo "❌ Node.js não encontrado. Instale Node 20+: https://nodejs.org"
  exit 1
fi
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
  echo "❌ Node.js 18+ requerido. Versão atual: $(node -v)"
  exit 1
fi
echo "✅ Node.js $(node -v)"

# 2. Copia .env
if [ ! -f .env ]; then
  cp .env.example .env
  echo "📄 .env criado a partir de .env.example"
  echo "⚠️  Configure DATABASE_URL e JWT_SECRET no arquivo .env antes de continuar!"
  echo "   Pressione Enter quando pronto..."
  read -r
fi

# 3. Instala dependências
echo ""
echo "📦 Instalando dependências..."
npm install

echo ""
echo "📦 Instalando dependências do socket-server..."
cd socket-server && npm install && cd ..

# 4. Gera Prisma Client
echo ""
echo "🔧 Gerando Prisma Client..."
npm run db:generate

# 5. Aplica migrations
echo ""
echo "🗄️  Aplicando migrations..."
npm run db:migrate

# 6. Seed
echo ""
echo "🌱 Populando banco com dados iniciais..."
npm run db:seed

echo ""
echo "================================"
echo "✅ Setup concluído!"
echo ""
echo "Para iniciar o sistema:"
echo ""
echo "  Terminal 1 (Next.js):     npm run dev"
echo "  Terminal 2 (Socket.IO):   npx tsx socket-server/index.ts"
echo ""
echo "  Acesse: http://localhost:3000"
echo "  Login:  admin@eventcheck.com / admin123"
echo "================================"
