#!/usr/bin/env bash
# Keeps the video server (data/serve.sh: server + Cloudflare tunnel + gist) running on the CTO's Mac
# as a launchd user agent: it starts at login, restarts if it dies, and keeps the Mac awake while it
# runs (caffeinate -is: no idle or system sleep on power; closing the lid without an external display
# still sleeps the Mac). Until Tridi has a cloud machine (early 2027), this Mac is the server.
# Usage: data/service.sh install | uninstall | restart | status | logs
set -euo pipefail
cd "$(dirname "$0")/.."

label=com.tridi.video-server
plist="$HOME/Library/LaunchAgents/$label.plist"
log="$HOME/Library/Logs/tridi-video-server.log"
repo=$(pwd)
domain="gui/$(id -u)"

write_plist() {
  mkdir -p "$(dirname "$plist")" "$(dirname "$log")"
  cat >"$plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key>
  <array>
    <string>/usr/bin/caffeinate</string><string>-is</string>
    <string>/bin/bash</string><string>$repo/data/serve.sh</string>
  </array>
  <key>WorkingDirectory</key><string>$repo</string>
  <key>EnvironmentVariables</key>
  <dict>
    <!-- launchd starts with a bare PATH: uv, gh and cloudflared live in Homebrew. -->
    <key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>
    <key>HOME</key><string>$HOME</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <!-- A crash loop (e.g. no network at login) retries every 30 s instead of launchd's 10 s. -->
  <key>ThrottleInterval</key><integer>30</integer>
  <key>StandardOutPath</key><string>$log</string>
  <key>StandardErrorPath</key><string>$log</string>
</dict>
</plist>
EOF
}

case "${1:-status}" in
  install)
    command -v cloudflared >/dev/null || { echo "service: brew install cloudflared first"; exit 1; }
    launchctl bootout "$domain/$label" 2>/dev/null || true
    write_plist
    launchctl bootstrap "$domain" "$plist"
    echo "service: installed; it starts now and at every login. Logs: $log"
    ;;
  uninstall)
    launchctl bootout "$domain/$label" 2>/dev/null || true
    rm -f "$plist"
    data/serve.sh stop >/dev/null 2>&1 || true
    echo "service: removed and the tunnel stopped (the web shows the server as off)"
    ;;
  restart)
    launchctl kickstart -k "$domain/$label"
    echo "service: restarted"
    ;;
  status)
    launchctl print "$domain/$label" 2>/dev/null | grep -E "state =|pid =|last exit" || echo "service: not installed"
    url=$(cat data/server_data/tunnel-8000.url 2>/dev/null || true)
    [ -n "$url" ] && echo "tunnel: $url" && curl -fs -m 10 "$url/health" >/dev/null && echo "health: ok" || true
    ;;
  logs)
    tail -n 40 "$log"
    ;;
  *)
    echo "usage: data/service.sh install | uninstall | restart | status | logs"; exit 1
    ;;
esac
