# v1.2.0 — 2026-12-09

- Restored visual identity: custom SVG shield/pulse logo, favicon, navigation icons and branded provider marks.
- Graphite/mint theme, severity colors, more readable tables, source indicators and illustrated login page.
- Added four summary cards per section, calculated only from registered inventory and fetched source data. Missing source data stays unknown; counts never imply confirmed server exposure.
- Persian RTL, English, large typography, authentication, import/export and storage are retained. No data migration required from v1.1.0; preserve .env and DATA_DIR / Docker volume.
- Local preview and tests verified; Docker execution requires verification on a Docker host.

# v1.1.0 — 2026-12-09

- Persian default with RTL layout, English toggle and larger typography.
- Required username/password setup, salted scrypt password hash, HttpOnly session cookie, CSRF checks and login throttling. No default password. Existing 1.0 deployments must run `npm run setup-auth` before startup.
- Empty initial inventory, manual entry, JSON import/preview/export and authenticated GET/PUT API.
- Atomic server-side JSON persistence; Docker data volume and systemd state directory.
- Removed curated CVEs and fictional server data from the application.
- NVD watch now reads the first 100 published records in the last 30 days without a Linux-only query. Not exhaustive. Keyword-only asset suggestions remain unconfirmed; package versions are not automatically assessed.
- OVH remains VMS-only; vendor descriptions retain their original language; CVE triage remains browser-local.

# v1.0.0 — 2026-12-09

First installable release of the approved two-section CVE / Status prototype.

- npm start defaults to 0.0.0.0:8888; optional .env configuration.
- Non-root Docker image, hardened Compose configuration, health check and systemd example.
- NVD Linux keyword watch, OVH VMS rack observations and Hetzner notice feed.
- Example inventory and curated CVEs clearly separated from official live data.
- Browser-local triage, filters, JSON export and source freshness indicators.
- GET/HEAD-only backend, explicit source allowlist, shared in-flight upstream requests and graceful shutdown.

This release does not connect to Tech Dashboard or scan servers. No built-in authentication, shared database, automatic patching or OVH service-specific incident feeds are included. Read README.md before exposing the service to a network.
