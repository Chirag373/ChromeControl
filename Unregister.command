#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
for runtime in "$(command -v node || true)" "$HOME"/.nvm/versions/node/*/bin/node(NOn); do
  if [[ -x "$runtime" ]] && "$runtime" -e 'process.exit(Number(process.versions.node.split(".")[0])>=20?0:1)'; then
    exec "$runtime" scripts/install.cjs --remove
  fi
done
echo "Install Node.js 20 or newer from https://nodejs.org and try again."
exit 1
