const { app, BrowserWindow, screen, ipcMain } = require('electron');
const path = require('path');
const { exec } = require('child_process');

class EchoFreeApp {
  constructor() {
    this.mainWindow = null;
    this.primaryDisplay = null;
    this.physicalPrimaryDisplay = null;
    this.allDisplays = [];
    this.monitoringInterval = null;
  }

  async init() {
    await app.whenReady();
    await this.setupDisplay();
    this.createWindow();
    this.setupEventHandlers();
  }

  async setupDisplay() {
    // Detecta todas as telas
    this.allDisplays = screen.getAllDisplays();
    this.primaryDisplay = screen.getPrimaryDisplay();
    
    // Identifica a tela física principal (integrada vs externa)
    await this.identifyPhysicalPrimaryDisplay();
    
    console.log('Todas as telas:', this.allDisplays.map(d => ({ 
      id: d.id, 
      bounds: d.bounds, 
      internal: d.internal,
      label: d.label 
    })));
    console.log('Tela física principal escolhida:', this.physicalPrimaryDisplay?.label || 'Electron primary');
  }

  async identifyPhysicalPrimaryDisplay() {
    // Primeiro, tenta identificar pela propriedade internal do Electron
    const internalDisplay = this.allDisplays.find(d => d.internal === true);
    if (internalDisplay) {
      this.physicalPrimaryDisplay = internalDisplay;
      console.log('Tela integrada (interna) encontrada:', internalDisplay.label);
      return;
    }

    // Se não encontrou, usa detecção via sistema Linux
    return new Promise((resolve) => {
      const sessionType = process.env.XDG_SESSION_TYPE;
      const waylandDisplay = process.env.WAYLAND_DISPLAY;
      
      if (waylandDisplay || sessionType === 'wayland') {
        // Wayland - usa wlr-randr
        exec('wlr-randr', (error, stdout) => {
          if (!error) {
            this.parseWaylandDisplays(stdout);
          }
          // Fallback para tela primary do Electron
          if (!this.physicalPrimaryDisplay) {
            this.physicalPrimaryDisplay = this.primaryDisplay;
          }
          resolve();
        });
      } else {
        // Xorg - usa xrandr detalhado
        exec('xrandr --verbose', (error, stdout) => {
          if (!error) {
            this.parseXorgDisplays(stdout);
          }
          // Fallback para tela primary do Electron
          if (!this.physicalPrimaryDisplay) {
            this.physicalPrimaryDisplay = this.primaryDisplay;
          }
          resolve();
        });
      }
    });
  }

  parseXorgDisplays(xrandrOutput) {
    const lines = xrandrOutput.split('\n');
    
    for (const line of lines) {
      // Procura por displays conectados
      const displayMatch = line.match(/^([A-Za-z0-9-]+) connected/);
      if (displayMatch) {
        const displayName = displayMatch[1];
        const isPrimary = line.includes('primary');
        const isBuiltIn = displayName.match(/^(eDP|LVDS|DSI)/i); // Telas integradas
        
        console.log(`Display ${displayName}: primary=${isPrimary}, builtin=${!!isBuiltIn}`);
        
        // Prefere tela integrada (laptop) como principal
        if (isBuiltIn) {
          const electronDisplay = this.allDisplays.find(d => d.label === displayName);
          if (electronDisplay) {
            this.physicalPrimaryDisplay = electronDisplay;
            console.log(`Usando tela integrada: ${displayName}`);
            return;
          }
        }
      }
    }
  }

  parseWaylandDisplays(wlrOutput) {
    const lines = wlrOutput.split('\n');
    
    for (const line of lines) {
      const displayMatch = line.match(/^([^\s]+)/);
      if (displayMatch && line.includes('Enabled')) {
        const displayName = displayMatch[1];
        const isBuiltIn = displayName.match(/^(eDP|LVDS|DSI)/i);
        
        if (isBuiltIn) {
          const electronDisplay = this.allDisplays.find(d => d.label === displayName);
          if (electronDisplay) {
            this.physicalPrimaryDisplay = electronDisplay;
            console.log(`Usando tela integrada Wayland: ${displayName}`);
            return;
          }
        }
      }
    }
  }

  createWindow() {
    const targetDisplay = this.physicalPrimaryDisplay || this.primaryDisplay;
    
    // Cria janela APENAS na tela principal física
    this.mainWindow = new BrowserWindow({
      width: 800,
      height: 600,
      x: targetDisplay.bounds.x + 100,
      y: targetDisplay.bounds.y + 100,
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
      skipTaskbar: false,
      // Força a janela a ficar APENAS na tela escolhida
      show: false // Não mostra ainda
    });

    this.mainWindow.loadFile('renderer/index.html');

    // Quando carregar, força posição e mostra apenas na tela principal
    this.mainWindow.once('ready-to-show', () => {
      this.forceWindowOnPrimaryDisplayOnly();
      this.mainWindow.show();
    });

    // Monitora movimentos e força volta à tela principal
    this.mainWindow.on('move', () => {
      this.forceWindowOnPrimaryDisplayOnly();
    });

    // Monitora redimensionamento para evitar "vazamento" para outras telas
    this.mainWindow.on('resize', () => {
      this.forceWindowOnPrimaryDisplayOnly();
    });

    this.mainWindow.on('closed', () => {
      this.mainWindow = null;
      this.stopMonitoring();
    });

    // Inicia monitoramento contínuo
    this.startDisplayMonitoring();

    // DevTools em modo desenvolvimento
    if (process.argv.includes('--dev')) {
      this.mainWindow.webContents.openDevTools();
    }
  }

  startDisplayMonitoring() {
    // Monitora mudanças a cada 1 segundo para garantir que a janela fique APENAS na tela principal
    this.monitoringInterval = setInterval(() => {
      this.forceWindowOnPrimaryDisplayOnly();
    }, 1000);
  }

  stopMonitoring() {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }

  forceWindowOnPrimaryDisplayOnly() {
    if (!this.mainWindow) return;

    const targetDisplay = this.physicalPrimaryDisplay || this.primaryDisplay;
    const windowBounds = this.mainWindow.getBounds();
    
    // Verifica se a janela está COMPLETAMENTE dentro da tela principal
    const isFullyOnTargetDisplay = (
      windowBounds.x >= targetDisplay.bounds.x &&
      windowBounds.y >= targetDisplay.bounds.y &&
      windowBounds.x + windowBounds.width <= targetDisplay.bounds.x + targetDisplay.bounds.width &&
      windowBounds.y + windowBounds.height <= targetDisplay.bounds.y + targetDisplay.bounds.height
    );

    if (!isFullyOnTargetDisplay) {
      // Força a janela a ficar completamente dentro da tela principal
      const newX = Math.max(targetDisplay.bounds.x, Math.min(
        windowBounds.x, 
        targetDisplay.bounds.x + targetDisplay.bounds.width - windowBounds.width
      ));
      
      const newY = Math.max(targetDisplay.bounds.y, Math.min(
        windowBounds.y,
        targetDisplay.bounds.y + targetDisplay.bounds.height - windowBounds.height
      ));

      this.mainWindow.setPosition(newX, newY);
      
      // Log apenas quando realmente move
      console.log(`Forçando janela para tela principal: ${targetDisplay.label || 'primary'}`);
    }

    // Força a janela a não ultrapassar os limites da tela principal
    this.constrainWindowToDisplay(targetDisplay);
  }

  constrainWindowToDisplay(display) {
    if (!this.mainWindow) return;

    const windowBounds = this.mainWindow.getBounds();
    const maxWidth = display.bounds.width - 100; // margem de segurança
    const maxHeight = display.bounds.height - 100;

    if (windowBounds.width > maxWidth || windowBounds.height > maxHeight) {
      this.mainWindow.setSize(
        Math.min(windowBounds.width, maxWidth),
        Math.min(windowBounds.height, maxHeight)
      );
    }
  }

  setupEventHandlers() {
    // Monitora mudanças de display
    screen.on('display-added', async () => {
      await this.setupDisplay();
      this.forceWindowOnPrimaryDisplayOnly();
    });

    screen.on('display-removed', async () => {
      await this.setupDisplay();
      this.forceWindowOnPrimaryDisplayOnly();
    });

    screen.on('display-metrics-changed', async () => {
      await this.setupDisplay();
      this.forceWindowOnPrimaryDisplayOnly();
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
