#!/usr/bin/env bash
# Para executar o arquivo rode ./connect-device.sh abrindo o terminal usando o Git Bash no Windows.

# Script auxiliar para parear, conectar e listar o dispositivo Android via ADB sem fio
# a partir do Git Bash no Windows.

set -euo pipefail

ADB="/d/Android/platform-tools/adb.exe"
PAIR_ADDR="192.168.1.75:33979"
CONNECT_ADDR="192.168.1.75:43319" # Ajuste para a porta principal de conexão se for diferente

"$ADB" pair "$PAIR_ADDR"
"$ADB" connect "$CONNECT_ADDR"
"$ADB" devices