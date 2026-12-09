# v1.0.0 — 2026-12-09

First installable release of the approved two-section CVE / Status prototype.

- npm start defaults to 0.0.0.0:8888; optional .env configuration.
- Non-root Docker image, hardened Compose configuration, health check and systemd example.
- NVD Linux keyword watch, OVH VMS rack observations and Hetzner notice feed.
- Example inventory and curated CVEs clearly separated from official live data.
- Browser-local triage, filters, JSON export and source freshness indicators.
- GET/HEAD-only backend, explicit source allowlist, shared in-flight upstream requests and graceful shutdown.

This release does not connect to Tech Dashboard or scan servers. No built-in authentication, shared database, automatic patching or OVH service-specific incident feeds are included. Read README.md before exposing the service to a network.
