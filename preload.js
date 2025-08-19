const { contextBridge, ipcRenderer } = require('electron');

// Expõe APIs seguras para o renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // Enviar mensagem para GPT
  sendToGPT: (message) => ipcRenderer.invoke('send-to-gpt', message),
  
  // Obter API key (para validação)
  getApiKey: () => ipcRenderer.invoke('get-api-key'),
  
  // Informações do sistema
  platform: process.platform,
  
  // Eventos do sistema
  onDisplayChange: (callback) => {
    ipcRenderer.on('display-changed', callback);
  }
});
