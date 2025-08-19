class EchoFreeRenderer {
    constructor() {
        this.messageInput = document.getElementById('message-input');
        this.sendButton = document.getElementById('send-button');
        this.messagesArea = document.getElementById('messages-area');
        this.loadingOverlay = document.getElementById('loading-overlay');
        this.statusDot = document.getElementById('status-dot');
        this.statusText = document.getElementById('status-text');
        this.charCount = document.getElementById('char-count');
        this.settingsButton = document.getElementById('settings-button');
        this.settingsPanel = document.getElementById('settings-panel');
        this.closeSettingsButton = document.getElementById('close-settings');
        this.apiKeyInput = document.getElementById('api-key-input');
        this.saveApiKeyButton = document.getElementById('save-api-key');

        this.apiKey = '';
        this.conversationHistory = [];
        
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.checkApiKey();
        this.updateStatus();
    }

    setupEventListeners() {
        // Input handlers
        this.messageInput.addEventListener('input', () => {
            this.updateCharCount();
            this.toggleSendButton();
        });

        this.messageInput.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // Send button
        this.sendButton.addEventListener('click', () => {
            this.sendMessage();
        });

        // Settings
        this.settingsButton.addEventListener('click', () => {
            this.toggleSettings();
        });

        this.closeSettingsButton.addEventListener('click', () => {
            this.toggleSettings();
        });

        this.saveApiKeyButton.addEventListener('click', () => {
            this.saveApiKey();
        });

        // Close settings when clicking outside
        this.settingsPanel.addEventListener('click', (e) => {
            if (e.target === this.settingsPanel) {
                this.toggleSettings();
            }
        });

        // Auto-resize textarea
        this.messageInput.addEventListener('input', () => {
            this.autoResizeTextarea();
        });
    }

    async checkApiKey() {
        try {
            this.apiKey = await window.electronAPI.getApiKey();
            if (!this.apiKey) {
                this.showSettings();
                this.updateStatus('error', 'API Key não configurada');
            } else {
                this.updateStatus('connected', 'Conectado');
            }
        } catch (error) {
            console.error('Erro ao verificar API key:', error);
            this.updateStatus('error', 'Erro de configuração');
        }
    }

    updateStatus(status = 'connected', text = 'Conectado') {
        this.statusDot.className = `status-dot ${status}`;
        this.statusText.textContent = text;
    }

    updateCharCount() {
        const count = this.messageInput.value.length;
        this.charCount.textContent = `${count}/2000`;
        
        if (count > 1800) {
            this.charCount.style.color = '#dc3545';
        } else if (count > 1500) {
            this.charCount.style.color = '#ffc107';
        } else {
            this.charCount.style.color = '#999';
        }
    }

    toggleSendButton() {
        const hasText = this.messageInput.value.trim().length > 0;
        this.sendButton.disabled = !hasText || !this.apiKey;
    }

    autoResizeTextarea() {
        this.messageInput.style.height = 'auto';
        const newHeight = Math.min(this.messageInput.scrollHeight, 120);
        this.messageInput.style.height = newHeight + 'px';
    }

    async sendMessage() {
        const message = this.messageInput.value.trim();
        if (!message || !this.apiKey) return;

        // Clear input
        this.messageInput.value = '';
        this.updateCharCount();
        this.toggleSendButton();
        this.autoResizeTextarea();

        // Add user message to chat
        this.addMessage(message, 'user');

        // Show loading
        this.showLoading(true);
        this.updateStatus('connecting', 'Enviando...');

        try {
            const response = await window.electronAPI.sendToGPT(message);
            
            if (response.success) {
                this.addMessage(response.response, 'assistant');
                this.updateStatus('connected', 'Conectado');
            } else {
                this.addMessage(`Erro: ${response.error}`, 'error');
                this.updateStatus('error', 'Erro na resposta');
            }
        } catch (error) {
            console.error('Erro ao enviar mensagem:', error);
            this.addMessage('Erro de conexão. Verifique sua internet e API key.', 'error');
            this.updateStatus('error', 'Erro de conexão');
        } finally {
            this.showLoading(false);
        }
    }

    addMessage(content, type) {
        // Remove welcome message if exists
        const welcomeMessage = this.messagesArea.querySelector('.welcome-message');
        if (welcomeMessage) {
            welcomeMessage.remove();
        }

        const messageDiv = document.createElement('div');
        messageDiv.className = `message message-${type}`;

        const bubbleDiv = document.createElement('div');
        bubbleDiv.className = 'message-bubble';
        
        if (type === 'error') {
            bubbleDiv.style.background = '#ffe6e6';
            bubbleDiv.style.color = '#d8000c';
            bubbleDiv.style.border = '1px solid #ffcdd2';
        }
        
        bubbleDiv.textContent = content;

        const timeDiv = document.createElement('div');
        timeDiv.className = 'message-time';
        timeDiv.textContent = new Date().toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit'
        });

        bubbleDiv.appendChild(timeDiv);
        messageDiv.appendChild(bubbleDiv);
        this.messagesArea.appendChild(messageDiv);

        // Scroll to bottom
        this.messagesArea.scrollTop = this.messagesArea.scrollHeight;

        // Add to conversation history
        if (type !== 'error') {
            this.conversationHistory.push({
                role: type === 'user' ? 'user' : 'assistant',
                content: content,
                timestamp: new Date().toISOString()
            });
        }
    }

    showLoading(show) {
        this.loadingOverlay.style.display = show ? 'flex' : 'none';
        this.sendButton.disabled = show || !this.messageInput.value.trim() || !this.apiKey;
    }

    toggleSettings() {
        const isVisible = this.settingsPanel.style.display === 'flex';
        this.settingsPanel.style.display = isVisible ? 'none' : 'flex';
        
        if (!isVisible) {
            this.apiKeyInput.value = this.apiKey ? '••••••••••••••••' : '';
            this.apiKeyInput.focus();
        }
    }

    showSettings() {
        this.settingsPanel.style.display = 'flex';
        this.apiKeyInput.focus();
    }

    async saveApiKey() {
        const newApiKey = this.apiKeyInput.value.trim();
        
        if (!newApiKey || newApiKey === '••••••••••••••••') {
            alert('Por favor, insira uma API key válida.');
            return;
        }

        // Validate API key format
        if (!newApiKey.startsWith('sk-') || newApiKey.length < 40) {
            alert('Formato de API key inválido. Deve começar com "sk-" e ter pelo menos 40 caracteres.');
            return;
        }

        try {
            // Store API key (in a real app, this should be encrypted)
            localStorage.setItem('openai_api_key', newApiKey);
            this.apiKey = newApiKey;
            
            // Update UI
            this.updateStatus('connected', 'API Key salva!');
            this.toggleSendButton();
            this.toggleSettings();
            
            // Show success message
            setTimeout(() => {
                this.updateStatus('connected', 'Conectado');
            }, 2000);
            
        } catch (error) {
            console.error('Erro ao salvar API key:', error);
            alert('Erro ao salvar API key. Tente novamente.');
        }
    }

    // Utility methods
    formatMessage(text) {
        // Basic markdown-like formatting
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/`(.*?)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');
    }

    clearConversation() {
        this.conversationHistory = [];
        this.messagesArea.innerHTML = `
            <div class="welcome-message">
                <div class="welcome-icon">🚀</div>
                <h2>Bem-vindo ao EchoFree!</h2>
                <p>Seu assistente GPT-5 pessoal. Digite sua mensagem abaixo para começar.</p>
            </div>
        `;
    }

    exportConversation() {
        if (this.conversationHistory.length === 0) {
            alert('Nenhuma conversa para exportar.');
            return;
        }

        const data = {
            timestamp: new Date().toISOString(),
            messages: this.conversationHistory
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], {
            type: 'application/json'
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `echofree-conversation-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.echoFreeApp = new EchoFreeRenderer();
});

// Handle errors globally
window.addEventListener('error', (event) => {
    console.error('Erro global:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('Promise rejeitada:', event.reason);
});
