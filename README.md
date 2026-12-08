<p align="center"><img src="docs/images/orpheus-icon.png" alt="Orpheus icon: a lyre whose horns are two eighth notes" width="128"></p>

# Orpheus

A personal Spotify-style music app for Android, backed by my own home server.

You search for a song, pick one of the results, and it plays. Every track someone streams is downloaded once and kept on the server, so the shared library grows from what people actually listen to.

> Named after Orpheus, the musician of Greek myth. The icon is his lyre, with two eighth notes as its horns.

## How it works (planned)

```
Mobile app  ──►  Backend (home server)  ──►  YouTube API (search, top 10 results)
                        │
                        ├──►  yt-dlp (downloads streamed tracks)
                        └──►  Navidrome (stores and serves the music library)
```

- **Users:** me, plus a few friends and family who install the app and sign up.
- **Access:** reachable from anywhere over the internet, with sign-ups gated.

## Status

| Part | State |
|---|---|
| App shell (Home / Search / Library tabs) | Done |
| **v0: playlists CRUD** (Expo app + FastAPI server + Postgres) | Done. Deliberately naive; improving it in rounds |
| Home server exposure (TLS, remote access) | Not started |
| Search, playback, offline downloads | Not started |

## Tech stack

- **Mobile app:** React Native, Expo, TypeScript, Expo Router (`mobile/`)
- **Backend:** Python, FastAPI, PostgreSQL (`server/`)
- **On-device storage (later):** SQLite, for offline downloads
- **Music storage:** Navidrome (self-hosted)
- **Downloading:** yt-dlp

## v0 API

| Method | Path | Does |
|---|---|---|
| GET | `/playlists` | List playlists with song counts |
| POST | `/playlists` | Create a playlist `{ "name" }` |
| GET | `/playlists/{id}` | One playlist with its songs |
| PUT | `/playlists/{id}` | Rename `{ "name" }` |
| DELETE | `/playlists/{id}` | Delete a playlist and its songs |
| POST | `/playlists/{id}/songs` | Add a song `{ "title", "artist" }` |
| DELETE | `/songs/{id}` | Remove a song |

While the server runs, FastAPI serves interactive docs at `http://localhost:8080/docs`.

## Running it locally

**1. Database (once).** Postgres must be running. Create the app's role and database, choosing your own password:

```bash
psql -U postgres -v app_password='pick-a-password' -f server/db/setup.sql
```

**2. Server.** Dependencies are managed with [uv](https://docs.astral.sh/uv/). From `server/`, run it with the same password (on first run, uv creates `.venv` and installs the locked versions; the tables are created on startup):

```powershell
$env:DB_PASSWORD = "pick-a-password"; uv run main.py
```

It listens on `127.0.0.1:8080` only, so nothing on your network can reach it.

**3. Phone.** Install Expo Go on the phone. Connect it over USB, forward its port 8080 to the PC, then start the app from `mobile/`:

```bash
adb reverse tcp:8080 tcp:8080
npm install
npx expo start
```

Open the project in Expo Go (scan the QR code, or press `a` with the phone connected). Re-run `adb reverse` whenever the phone reconnects.

Checks, from `mobile/`:

```bash
npx tsc --noEmit   # type-check
npx expo lint      # lint
```

## Docs

- `PRODUCT.md`: who the app is for, what it does, constraints and open decisions
- `CLAUDE.md`: instructions for the AI mentor in this repo
- `docs/`: design notes and decisions
