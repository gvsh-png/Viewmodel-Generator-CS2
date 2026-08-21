# Politiloggen Monitor

This project replaces the old site with a monitor for this Politiloggen incident:

https://www.politiet.no/politiloggen/hendelse/26cq3c/oslo-politidistrikt-andre-hendelser-oslo-grunerlokka

When Politiet publishes a new message or changes the incident status, the monitor sends a Discord webhook notification.

## What runs automatically

- GitHub Actions checks the page every 3 minutes
- New messages or status changes trigger a Discord alert
- The latest known state is stored in `data/state.json`

## Setup

1. Add a repository secret named `DISCORD_WEBHOOK_URL` with your Discord webhook URL.
   - GitHub → Settings → Secrets and variables → Actions → New repository secret
2. Enable GitHub Actions on the repository if it is disabled.
3. Merge this branch to `main` so the scheduled workflow starts running.

The monitor will not send Discord alerts until `DISCORD_WEBHOOK_URL` is configured.

## Local commands

```bash
npm install
npm run dev
npm run monitor
```

To test Discord delivery locally:

```bash
DISCORD_WEBHOOK_URL="your-webhook-url" npm run monitor
```

## Dashboard

The frontend shows the current incident status, latest messages, and the last monitor check time.
