#!/usr/bin/env bash
# Go live: restart the app with the new image/env, then publish https://claim-shokz.copperwired.co.th via nginx.
# Run:  sudo bash ~/shokzserial/deploy/go-live.sh
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SITE=claim-shokz.conf
AVAIL=/etc/nginx/sites-available/$SITE
ENABLED=/etc/nginx/sites-enabled/$SITE

if [ "$(id -u)" -ne 0 ]; then echo "Please run with sudo:  sudo bash $0"; exit 1; fi
OWNER="$(stat -c %U "$APP_DIR")"

echo "==> 1/3 Restarting app container"
( cd "$APP_DIR" && sudo -u "$OWNER" docker compose up -d )

echo "==> 2/3 Installing nginx site $SITE"
cp "$APP_DIR/deploy/nginx-claim-shokz.conf" "$AVAIL"
ln -sfn "$AVAIL" "$ENABLED"

echo "==> 3/3 Testing and reloading nginx"
if ! nginx -t; then
  echo "nginx config test FAILED - removing $SITE so nothing else is affected."
  rm -f "$ENABLED"
  exit 1
fi
systemctl reload nginx

sleep 3
echo
echo "https://claim-shokz.copperwired.co.th -> $(curl -sk -o /dev/null -w '%{http_code} %{redirect_url}' https://claim-shokz.copperwired.co.th/)"
echo "http://10.16.103.105:8082             -> $(curl -s  -o /dev/null -w '%{http_code} %{redirect_url}' http://10.16.103.105:8082/)"
echo "Done. Both should show 307 .../login"
