#!/bin/zsh
set -euo pipefail
cd "${0:A:h:h}"
version=$(node -p 'require("./package.json").version')
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
payload="$work/ChromeControl"
mkdir "$payload"
cp -R src scripts docs README.md LICENSE Install.command Unregister.command package*.json "$payload/"
(cd "$payload" && npm ci --omit=dev --ignore-scripts --no-audit)
pkgbuild --root "$payload" --install-location /Applications/ChromeControl \
  --identifier com.github.chirag373.chromecontrol --version "$version" \
  --ownership recommended "$work/payload.pkg"
pkgutil --payload-files "$work/payload.pkg" > "$work/files"
grep -q '/src/server.cjs$' "$work/files"
grep -q '/Install.command$' "$work/files"
grep -q '/node_modules/playwright-core/index.js$' "$work/files"
if [[ "${1:-}" == --check ]]; then
  echo "Payload verified. No release artifact created."
  exit 0
fi
: "${INSTALLER_IDENTITY:?Set the Developer ID Installer identity}"
: "${NOTARY_PROFILE:?Set the notarytool keychain profile name}"
pkg="$work/ChromeControl-$version.pkg"
productsign --sign "$INSTALLER_IDENTITY" --timestamp "$work/payload.pkg" "$pkg"
pkgutil --check-signature "$pkg"
xcrun notarytool submit "$pkg" --keychain-profile "$NOTARY_PROFILE" --wait
xcrun stapler staple "$pkg"
xcrun stapler validate "$pkg"
spctl --assess --type install "$pkg"
mkdir -p dist
mv "$pkg" dist/
shasum -a 256 "dist/ChromeControl-$version.pkg"
