#!/bin/bash
# Publica o Trilho na VPS: monta a imagem no Mac (linux/amd64), envia por SSH e recria o contêiner.
# Rollback: na VPS, docker tag trilho:anterior trilho:1 e recriar o contêiner com o mesmo docker run.
# Uso: deploy/deploy.sh   (rodar de uma cópia com node_modules fora do HD exFAT)
set -euo pipefail
cd "$(dirname "$0")/.."
HOST=${VPS_HOST:-root@77.216.203.35}
SSH="ssh -i ${VPS_KEY:-$HOME/.ssh/nexodesk-vps} -o BatchMode=yes"
TAG=trilho:$(date +%Y%m%d%H%M)
find . -name '._*' -not -path './node_modules/*' -delete 2>/dev/null || true
# cópias vindas do HD exFAT chegam sem permissão de leitura para o usuário node do contêiner
find . -path ./node_modules -prune -o -type d -exec chmod 755 {} + -o -type f -exec chmod 644 {} +
chmod +x deploy/deploy.sh
docker buildx build --pull=false --platform linux/amd64 -t "$TAG" -t trilho:1 --load .
docker save trilho:1 | gzip | $SSH "$HOST" 'docker tag trilho:1 trilho:anterior 2>/dev/null || true; gunzip | docker load'
scp -i "${VPS_KEY:-$HOME/.ssh/nexodesk-vps}" -o BatchMode=yes deploy/zz-trilho.yaml "$HOST:/etc/easypanel/traefik/config/zz-trilho.yaml"
$SSH "$HOST" '
  set -e
  docker rm -f trilho >/dev/null 2>&1 || true
  docker run -d --name trilho --restart unless-stopped --env-file /opt/trilho/.env \
    --network supabase_supabase_default --memory 320m --cpus 0.75 --read-only --tmpfs /tmp trilho:1 >/dev/null
  docker network connect easypanel trilho
  for i in 1 2 3 4 5 6 7 8 9 10; do sleep 2; docker exec trilho wget -qO- http://127.0.0.1:3000/healthz && break; done; echo'
