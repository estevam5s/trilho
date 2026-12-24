#!/bin/bash
# Publica mandando só os arquivos que mudaram (poucos MB): use quando a internet estiver lenta para o deploy.sh.
# Compila no Mac; a VPS só copia os arquivos para uma imagem nova, sem compilar nada.
# Volta: na VPS, docker tag /Volumes/Sistemas/trilhonterior trilho:1 e recriar o contêiner com o mesmo docker run do deploy.sh.
set -euo pipefail
cd "$(dirname "$0")/.."
P=trilho; HOST=${VPS_HOST:-root@77.216.203.35}; SSH="ssh -i ${VPS_KEY:-$HOME/.ssh/nexodesk-vps} -o BatchMode=yes"
find . -name '._*' -not -path './node_modules/*' -delete 2>/dev/null || true
find . -path ./node_modules -prune -o -type d -exec chmod 755 {} + -o -type f -exec chmod 644 {} +
chmod +x deploy/*.sh
docker buildx build --pull=false --platform linux/amd64 -t $P:1 --load .
D=$(mktemp -d); trap 'rm -rf "$D"' EXIT
c=$(docker create --platform linux/amd64 $P:1); docker cp -q "$c:/app" "$D/app"; docker rm "$c" >/dev/null
$SSH "$HOST" "set -e; rm -rf /opt/$P-envio; mkdir -p /opt/$P-envio; docker cp -q $P:/app /opt/$P-envio/app"
rsync -rlz --checksum --delete -e "$SSH" "$D/app/" "$HOST:/opt/$P-envio/app/"
$SSH "$HOST" "set -e; cd /opt/$P-envio; find app -type d -exec chmod 755 {} +; find app -type f -exec chmod 644 {} +
printf 'FROM $P:base\nUSER root\nRUN rm -rf /app/* /app/.next\nCOPY app /app\nUSER node\n' > Dockerfile
docker image inspect $P:base >/dev/null 2>&1 || docker tag $P:1 $P:base   # a limpeza de imagens pode ter levado a base
docker tag $P:1 $P:anterior; docker build -q -t $P:1 .; cd /; rm -rf /opt/$P-envio
  docker rm -f trilho >/dev/null 2>&1 || true
  docker run -d --name trilho --restart unless-stopped --env-file /opt/trilho/.env \\
    --network supabase_supabase_default --memory 320m --cpus 0.75 --read-only --tmpfs /tmp trilho:1 >/dev/null
  docker network connect easypanel trilho
  for i in 1 2 3 4 5 6 7 8 9 10; do sleep 2; docker exec trilho wget -qO- http://127.0.0.1:3000/healthz && break; done; echo"
