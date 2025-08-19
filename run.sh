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
