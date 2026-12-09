# Sentinel CVE / Status — v1.0.0

A dark, English-language dashboard with a fictional server inventory and live official data. Built with Node.js and browser-native HTML/CSS/JavaScript; no dependency installation required.

## Run with npm (port 8888)

Requires Node.js 22 or newer.

```sh
cp .env.example .env
npm start
```

Open `http://SERVER_IP:8888`. `npm start` loads `.env` if present. Default bind: `0.0.0.0:8888`; set `HOST=127.0.0.1` when running behind a local reverse proxy. No dependencies or build step are required. On Windows PowerShell use `Copy-Item .env.example .env` and `npm.cmd start` if script execution is restricted.

## Run with Docker Compose

Requires Docker Engine and the Compose plugin:

```sh
cp .env.example .env
docker compose up -d --build
docker compose ps
docker compose logs -f --tail=100
```

Open `http://SERVER_IP:8888`. Compose publishes port 8888 and restarts after a host reboot. The container runs as the non-root `node` user with a read-only filesystem. Optional `NVD_API_KEY` is passed from `.env`; do not copy `.env` into an image.

Stop: `docker compose down`. Rebuild after an update: `docker compose up -d --build`.

## Linux installation and persistent service

Install Node.js 22+ (24 LTS recommended) first, then:

```sh
unzip status-cve-v1.0.0.zip -d /opt
cd /opt/status-cve-v1.0.0
cp .env.example .env
npm start
```

For systemd, stop the manual process with Ctrl+C first. On a fresh install:

```sh
sudo useradd --system --no-create-home --shell /usr/sbin/nologin sentinel
sudo ln -s /opt/status-cve-v1.0.0 /opt/sentinel
sudo chown root:sentinel /opt/sentinel/.env
sudo chmod 640 /opt/sentinel/.env
command -v node
sudo cp /opt/sentinel/deploy/sentinel.service /etc/systemd/system/sentinel.service
sudo systemctl daemon-reload
sudo systemctl enable --now sentinel
sudo systemctl status sentinel
sudo journalctl -u sentinel -f
```

The service assumes Node at `/usr/bin/node`; change `ExecStart` to the absolute path returned by `command -v node` if different. Do not replace an existing `/opt/sentinel` path without checking it. Do not run Docker and npm/systemd on port 8888 at the same time.

Health check: `curl -fsS http://127.0.0.1:8888/healthz` returns application version and process health, not upstream provider health.

## Security, storage and operations

**There is no built-in login in v1.** Keep the app behind a VPN or an authenticated HTTPS reverse proxy; do not expose it to the public Internet unprotected. Restrict 8888 to trusted clients. Docker-published ports may bypass some host firewall rules; if using a local proxy, change the Compose mapping to `127.0.0.1:8888:8888` and proxy to that address.

No production inventory database is connected. Cache is in memory and is cleared on restart. Triage is saved only in each browser's localStorage, not shared between operators; browser-data deletion loses it. JSON export includes the current filtered dataset and triage state, but there is no restore/import feature in v1. Back up `.env` securely and keep the previous release ZIP. There is no database migration. Rollback: stop the new service/container and run the previous artifact on the same port; keep a copy of browser triage before changes.

Outbound HTTPS to NVD, Hetzner and OVH VMS is required. Cache TTL is five minutes. The Sync button respects this cache and is not a forced upstream refetch. Source errors display unavailable or stale data, not fabricated healthy results.

## Verification

```powershell
node --test
```

## Features

- Exactly two sections: **CVE** and **Status**. Example servers appear in related-item details, not a separate inventory page.
- CVE keyword, severity, OS, remediation, minimum CVSS, and provider filters.
- Curated CVE examples with explicitly fictional server associations.
- Separate live NVD Linux watch: last 30 days, capped at 30 records, not exhaustive.
- OVH VMS rack observations for GRA-1, RBX-1, and SBG-3, with rack detail grid and official links.
- Official Hetzner Atom notices with full details and source timestamps.
- Local triage status persistence and filtered JSON export.
- Keyboard search shortcut `/`, accessible native dialogs, and reduced-motion support.

## Data boundaries

All server names, OS selections, services, and CVE associations are examples. No server connections, version collection, uptime probes, patch execution, or alert delivery are implemented. CVE applicability requires exact package builds, distribution advisories, and backport handling.

Live NVD remediation is reported as **Patch reference** only when NVD tags a reference as a patch. This is not verification that a fixed package exists for a particular OS. Other patch and mitigation metadata remain **Not verified**.

OVH rack flags must not be interpreted as a datacenter outage or proof that an example server is down. Hetzner feed entries are notices, not automatically classified active outages; service and location impact need review.

The three fixed, read-only backend routes are `/api/nvd`, `/api/ovh`, and `/api/hetzner`. Upstream requests time out, successful data is cached in memory for five minutes, and failed refreshes return explicitly stale cached data or an unavailable error. No arbitrary URL proxy is exposed. Optional `NVD_API_KEY` is read server-side from the environment and never sent to the browser.

NVD data use does not imply NVD endorsement. Official sources: https://nvd.nist.gov/, https://vms.status-ovhcloud.com/, https://status.hetzner.com/en.atom.

The umbrella OVH status page and separate Bare Metal / VPS / Network incident feeds are **not integrated in v1**. The OVH adapter currently covers only the three VMS rack pages listed above. Integration with the existing Tech Dashboard database, automatic software inventory matching, authentication and shared triage are not implemented.

Fonts load from Google Fonts with a system-font fallback. The interface otherwise has no frontend runtime dependencies.
