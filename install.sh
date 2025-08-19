#!/bin/bash

# Script de instalação do EchoFree para Linux
echo "🚀 Instalando EchoFree..."

# Verificar se Node.js está instalado
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não encontrado. Por favor, instale Node.js 16+ primeiro."
    echo "   Ubuntu/Debian: sudo apt install nodejs npm"
    echo "   Arch: sudo pacman -S nodejs npm"
    echo "   Fedora: sudo dnf install nodejs npm"
    exit 1
fi

# Verificar versão do Node.js
NODE_VERSION=$(node -v | cut -d'.' -f1 | sed 's/v//')
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Node.js 16+ é necessário. Versão atual: $(node -v)"
    exit 1
fi

echo "✅ Node.js $(node -v) encontrado"

# Instalar dependências
echo "📦 Instalando dependências..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Erro ao instalar dependências"
    exit 1
fi

echo "✅ Dependências instaladas com sucesso"

# Verificar dependências do sistema para detecção de display
echo "🔍 Verificando dependências do sistema..."

# Para Xorg
if command -v xrandr &> /dev/null; then
    echo "✅ xrandr encontrado (suporte Xorg)"
else
    echo "⚠️  xrandr não encontrado - instale xorg-xrandr para melhor suporte Xorg"
fi

# Para Wayland
if command -v wlr-randr &> /dev/null; then
    echo "✅ wlr-randr encontrado (suporte Wayland)"
else
    echo "⚠️  wlr-randr não encontrado - instale wlr-randr para melhor suporte Wayland"
    echo "   Ubuntu/Debian: sudo apt install wlr-randr"
    echo "   Arch: sudo pacman -S wlr-randr"
fi

# Criar script de execução
echo "📝 Criando script de execução..."
cat > run.sh << 'EOF'
#!/bin/bash

# Script para executar EchoFree

# Verificar se API key está configurada
if [ -z "$OPENAI_API_KEY" ]; then
    echo "⚠️  OPENAI_API_KEY não está configurada"
    echo "   Configure com: export OPENAI_API_KEY=sua_api_key"
    echo "   Ou configure através da interface do app"
fi

# Executar app
npm start
EOF

chmod +x run.sh

echo ""
echo "🎉 Instalação concluída!"
echo ""
echo "📋 Para usar o EchoFree:"
echo "   1. Configure sua API key da OpenAI:"
echo "      export OPENAI_API_KEY=sua_api_key_aqui"
echo ""
echo "   2. Execute o app:"
echo "      ./run.sh"
echo "      ou"
echo "      npm start"
echo ""
echo "   3. Para build de produção:"
echo "      npm run build:linux"
echo ""
echo "🔧 Recursos:"
echo "   • Detecção automática da tela principal"
echo "   • Suporte para Xorg e Wayland"
echo "   • Interface moderna e responsiva"
echo "   • Chat com GPT-5 (ou GPT-4 se GPT-5 não disponível)"
echo ""
echo "📖 Veja o README.md para mais informações"
