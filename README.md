# Maxi Wellness Companion

Maxi is a vanilla HTML/CSS/JavaScript and Express wellness companion. It is an AI companion, not a therapist or licensed clinician, and is not clinically validated.

## Prerequisites
- Node.js 22 LTS (recommended; the native SQLite addon has known tooling problems with some Node 24 installations)
- npm
- A valid Lyzr API key

If Node is managed with nvm-windows, run `nvm use 22` before installation. Verify `node -v` reports a Node 22 release.

Open this folder in VS Code, copy `.env.example` to `.env`, set `LYZR_API_KEY`, `JWT_SECRET`, and a 64-character hex `MASTER_KEY`, then run:
```
npm install
npm start
```
Open http://localhost:3000. Use `npm run dev` for nodemon.

If `better_sqlite3.node` cannot be found, confirm `node -v` and `npm -v` come from Node 22, delete `node_modules`, run `npm install`, and rerun `npm rebuild better-sqlite3`. If rebuilding reports missing Visual Studio C++ tooling, use Node 22 rather than rebuilding under Node 24.

## Tests
```
npm test
npm run test:lyzr
```

The app calls Lyzr only from the server. Forgot-password is not implemented in this version; delete the account and re-register. Port conflicts can be resolved by changing `PORT` in `.env`. CORS is unnecessary because front-end requests stay on the same origin.

## Character artwork
The built-in original SVG lives in `public/js/character.js`. Owners may add optional `public/assets/character/body.png`, `head.png`, `left-arm.png`, `right-arm.png`, or `character.svg`; the current implementation falls back to the built-in artwork. If swapping to layered art, expected pivots are head near (120,65), left arm (55,125), right arm (185,125), and body (120,145).
