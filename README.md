# 🤖 EchoFree

Um aplicativo Electron elegante para chat com GPT-5 que aparece apenas na sua tela principal, mesmo com múltiplos monitores.

## ✨ Características

- 🖥️ **Detecção inteligente de tela principal** - Aparece apenas no monitor principal
- 🐧 **Compatibilidade Linux completa** - Suporte para Xorg e Wayland
- 🎨 **Interface moderna** - Design clean e responsivo
- 🔒 **Seguro** - API key armazenada localmente
- ⚡ **Rápido** - Interface otimizada com Electron
- 🌐 **GPT-5 Ready** - Pronto para GPT-5 (usa GPT-4 como fallback)

## 🚀 Instalação Rápida

```bash
# Clone o repositório
git clone https://github.com/seu-usuario/EchoFree.git
cd EchoFree

# Execute o instalador
./install.sh
```

## 📋 Pré-requisitos

- **Node.js 16+** - Runtime JavaScript
- **npm** - Gerenciador de pacotes
- **Linux** - Ubuntu, Debian, Arch, Fedora, etc.
- **API Key OpenAI** - Para acessar GPT-4/GPT-5

### Dependências do Sistema (Opcional)

Para melhor detecção de display:

```bash
# Ubuntu/Debian
sudo apt install xorg-xrandr wlr-randr

# Arch Linux
sudo pacman -S xorg-xrandr wlr-randr

# Fedora
sudo dnf install xrandr wlr-randr
```

## 🎯 Uso

### 1. Configure sua API Key

```bash
export OPENAI_API_KEY=sua_api_key_aqui
```

Ou configure diretamente na interface do app (botão ⚙️).

### 2. Execute o app

```bash
# Modo desenvolvimento
npm start

# Ou use o script
./run.sh
```

### 3. Build para produção

```bash
# Gerar executável Linux
npm run build:linux

# O executável estará em dist/
```

## 🛠️ Tecnologias

- **Electron** - Framework desktop
- **HTML5/CSS3** - Interface moderna
- **JavaScript ES6+** - Lógica da aplicação
- **OpenAI API** - Integração GPT
- **Node.js** - Runtime

## 🔧 Funcionalidades Técnicas

### Detecção de Tela Principal

O app detecta automaticamente a tela principal usando:

1. **Electron Screen API** - Detecção básica
2. **xrandr** (Xorg) - Verificação adicional no X11
3. **wlr-randr** (Wayland) - Suporte para compositors Wayland

### Prevenção de Múltiplas Telas

- Monitora mudanças de posição da janela
- Força retorno à tela principal automaticamente
- Detecta adição/remoção de monitores em tempo real

### Segurança

- API key armazenada apenas localmente
- Comunicação segura com OpenAI
- Processo isolado (renderer/main)

## 📁 Estrutura do Projeto

```
EchoFree/
├── main.js              # Processo principal Electron
├── preload.js           # Script de preload seguro
├── package.json         # Configurações e dependências
├── install.sh          # Script de instalação
├── renderer/           # Interface do usuário
│   ├── index.html      # HTML principal
│   ├── styles.css      # Estilos CSS
│   └── renderer.js     # Lógica do frontend
├── assets/             # Recursos (ícones, etc.)
└── README.md           # Este arquivo
```

## 🎨 Interface

- **Design moderno** com gradientes e animações suaves
- **Modo escuro/claro** automático
- **Bubbles de chat** estilizadas
- **Indicador de status** em tempo real
- **Contador de caracteres** com limite visual
- **Loading states** elegantes

## 🔧 Configuração Avançada

### Variáveis de Ambiente

```bash
# API Key OpenAI (obrigatório)
export OPENAI_API_KEY=sk-...

# Modo desenvolvimento (opcional)
export ELECTRON_DEV=true
```

### Personalização

O app pode ser personalizado editando:

- `renderer/styles.css` - Estilos visuais
- `main.js` - Comportamento da janela
- `renderer/renderer.js` - Lógica da interface

## 🐛 Troubleshooting

### Problemas Comuns

**App não abre:**
```bash
# Verifique Node.js
node --version

# Reinstale dependências
rm -rf node_modules package-lock.json
npm install
```

**Erro de API Key:**
```bash
# Verifique se está configurada
echo $OPENAI_API_KEY

# Configure novamente
export OPENAI_API_KEY=sua_chave_aqui
```

**Problemas de display no Wayland:**
```bash
# Instale wlr-randr
sudo apt install wlr-randr  # Ubuntu/Debian
```

### Logs

```bash
# Execute com logs detalhados
DEBUG=* npm start

# Ou verifique o console do DevTools (F12)
```

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch (`git checkout -b feature/nova-feature`)
3. Commit suas mudanças (`git commit -am 'Adiciona nova feature'`)
4. Push para a branch (`git push origin feature/nova-feature`)
5. Abra um Pull Request

## 📝 Licença

MIT License - veja [LICENSE](LICENSE) para detalhes.

## 🙏 Agradecimentos

- **OpenAI** - Pela fantástica API GPT
- **Electron** - Framework desktop incrível
- **Comunidade Linux** - Pelo suporte e feedback

---

**Feito com ❤️ para a comunidade Linux**
