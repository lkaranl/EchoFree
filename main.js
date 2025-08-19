const { app, BrowserWindow, screen, ipcMain } = require('electron');
const path = require('path');
const { exec } = require('child_process');

class EchoFreeApp {
  constructor() {
    this.mainWindow = null;
    this.primaryDisplay = null;
  }

  async init() {
    await app.whenReady();
    this.setupDisplay();
    this.createWindow();
    this.setupEventHandlers();
  }

  setupDisplay() {
    // Detecta a tela principal
    this.primaryDisplay = screen.getPrimaryDisplay();
    
    // Para Linux, também verifica displays usando xrandr/wlr-randr
    this.detectLinuxPrimaryDisplay();
    
    console.log('Tela principal detectada:', this.primaryDisplay.bounds);
  }

  detectLinuxPrimaryDisplay() {
    // Detecta se está usando Xorg ou Wayland
    const sessionType = process.env.XDG_SESSION_TYPE;
    const waylandDisplay = process.env.WAYLAND_DISPLAY;
    
    if (waylandDisplay || sessionType === 'wayland') {
      // Wayland - usa wlr-randr se disponível
      exec('wlr-randr', (error, stdout) => {
        if (!error) {
          const primaryMatch = stdout.match(/^([^\s]+).*primary/m);
          if (primaryMatch) {
            console.log('Display principal Wayland:', primaryMatch[1]);
          }
        }
      });
    } else {
      // Xorg - usa xrandr
      exec('xrandr --query', (error, stdout) => {
        if (!error) {
          const primaryMatch = stdout.match(/^([^\s]+) connected primary/m);
          if (primaryMatch) {
            console.log('Display principal Xorg:', primaryMatch[1]);
          }
        }
      });
    }
  }

  createWindow() {
    // Cria janela apenas na tela principal
    this.mainWindow = new BrowserWindow({
      width: 800,
      height: 600,
      x: this.primaryDisplay.bounds.x + 100,
      y: this.primaryDisplay.bounds.y + 100,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, 'preload.js')
      },
      icon: path.join(__dirname, 'assets', 'icon.png'),
      title: 'EchoFree - GPT-5 Chat',
      resizable: true,
      minimizable: true,
      maximizable: true,
      closable: true,
      alwaysOnTop: false,
      skipTaskbar: false
    });

    this.mainWindow.loadFile('renderer/index.html');

    // Previne que a janela apareça em outras telas
    this.mainWindow.on('move', () => {
      this.ensureWindowOnPrimaryDisplay();
    });

    this.mainWindow.on('closed', () => {
      this.mainWindow = null;
    });

    // DevTools em modo desenvolvimento
    if (process.argv.includes('--dev')) {
      this.mainWindow.webContents.openDevTools();
    }
  }

  ensureWindowOnPrimaryDisplay() {
    if (!this.mainWindow) return;

    const windowBounds = this.mainWindow.getBounds();
    const displays = screen.getAllDisplays();
    
    // Verifica se a janela está na tela principal
    let isOnPrimaryDisplay = false;
    
    const primary = screen.getPrimaryDisplay();
    if (windowBounds.x >= primary.bounds.x && 
        windowBounds.x < primary.bounds.x + primary.bounds.width &&
        windowBounds.y >= primary.bounds.y && 
        windowBounds.y < primary.bounds.y + primary.bounds.height) {
      isOnPrimaryDisplay = true;
    }

    // Se não estiver na tela principal, move de volta
    if (!isOnPrimaryDisplay) {
      this.mainWindow.setPosition(
        primary.bounds.x + 100,
        primary.bounds.y + 100
      );
    }
  }

  setupEventHandlers() {
    // Monitora mudanças de display
    screen.on('display-added', () => {
      this.setupDisplay();
      this.ensureWindowOnPrimaryDisplay();
    });

    screen.on('display-removed', () => {
      this.setupDisplay();
      this.ensureWindowOnPrimaryDisplay();
    });

    screen.on('display-metrics-changed', () => {
      this.setupDisplay();
      this.ensureWindowOnPrimaryDisplay();
    });

    // Handler IPC para comunicação com renderer
    ipcMain.handle('send-to-gpt', async (event, message) => {
      return await this.sendToGPT(message);
    });

    ipcMain.handle('get-api-key', () => {
      return process.env.OPENAI_API_KEY || '';
    });
  }

  async sendToGPT(message) {
    try {
      const axios = require('axios');
      
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        throw new Error('API Key do OpenAI não configurada');
      }

      const response = await axios.post('https://api.openai.com/v1/chat/completions', {
        model: 'gpt-4', // Usar gpt-4 até que gpt-5 esteja disponível
        messages: [
          {
            role: 'user',
            content: message
          }
        ],
        max_tokens: 1000,
        temperature: 0.7
      }, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      return {
        success: true,
        response: response.data.choices[0].message.content
      };
    } catch (error) {
      console.error('Erro ao enviar para GPT:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// Configurações do app
app.setName('EchoFree');

// Previne múltiplas instâncias
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (echoFreeApp.mainWindow) {
      if (echoFreeApp.mainWindow.isMinimized()) {
        echoFreeApp.mainWindow.restore();
      }
      echoFreeApp.mainWindow.focus();
    }
  });
}

// Handlers do app
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', async () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    echoFreeApp.createWindow();
  }
});

// Inicializa o app
const echoFreeApp = new EchoFreeApp();
echoFreeApp.init();
