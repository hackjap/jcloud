#!/bin/bash

# Vault Pod 이름
VAULT_POD="vault-0"

# Vault 명령 실행
VAULT_CMD="kubectl exec -ti $VAULT_POD -- vault"

# 출력 저장 파일
VAULT_KEYS_FILE="./vault-keys.txt"
UNSEAL_KEY_FILE="./vault-unseal-key.txt"
ROOT_TOKEN_FILE="./vault-root-token.txt"

# Vault 초기화 (Unseal Key 1개만 생성되도록 설정)
$VAULT_CMD operator init -key-shares=1 -key-threshold=1 | sed $'s/\x1b\[[0-9;]*m//g' | tr -d '\r' > "$VAULT_KEYS_FILE"

# Unseal Key / Root Token 추출
grep 'Unseal Key 1:' "$VAULT_KEYS_FILE" | awk -F': ' '{print $2}' > "$UNSEAL_KEY_FILE"
grep 'Initial Root Token:' "$VAULT_KEYS_FILE" | awk -F': ' '{print $2}' > "$ROOT_TOKEN_FILE"

# Unseal 수행
UNSEAL_KEY=$(cat "$UNSEAL_KEY_FILE")
$VAULT_CMD operator unseal "$UNSEAL_KEY"

# 결과 출력
echo "[🔓] Vault Unsealed!"
echo "[🔐] Root Token: $(cat $ROOT_TOKEN_FILE)"
