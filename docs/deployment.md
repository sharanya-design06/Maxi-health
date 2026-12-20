# Deployment

Run locally over HTTP for development. Production requires TLS termination by a reverse proxy or platform HTTPS. Set `NODE_ENV=production` so cookies are Secure. Database-at-rest encryption is not provided by this app; use encrypted disks and protect backups. The app stores sensitive fields with field-level AES-256-GCM.
