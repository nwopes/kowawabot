# Kowawa

Kowawa is a personal fork of [OpenMausBot](https://github.com/milind-soni/OpenMausBot) (Apache-2.0) with a
Rakazo / Grok Bot style interface. The bots run on the `claude` (Claude Code) CLI signed in on the server, so they use
an existing Claude subscription.

## What changed from OpenMausBot

- **Look:** Rakazo's colours (near-black ground, `#232323` cards), a list sidebar instead of tiles, the model picker in
  the message box, lighter 1.75-stroke icons, and Rakazo-style dialogs. Dark by default.
- **Mascots:** bot avatars are Rakazo's mascot shapes, ported into `src/lib/rakazo-avatar/` and
  `src/components/rakazo/` (set `USE_RAKAZO_AVATARS` in `src/components/Avatar.tsx` to `false` for the old ones).
- **Icons and brand:** Rakazo's app icon and brand kit (`public/`, `public/brand/`, `build/icon.*`). The original
  OpenMausBot icons are in `.original-assets/`.
- **Name:** the product and the default Chief of Staff are called Kowawa.
- **Android app:** `mobile/kowawa-android/` is a Capacitor app. It scans the pairing QR code (or takes a pasted link) once,
  then opens that server's interface.

## Setting it up

**Once, on the computer that will run Kowawa**

1. Install [Node.js 24 or newer](https://nodejs.org).
2. Install Claude Code and sign in with your Claude subscription: `npm install -g @anthropic-ai/claude-code`, then run
   `claude` once and follow its sign-in. The bots use this sign-in; no API key is needed.
3. To reach Kowawa from outside your home Wi-Fi, install cloudflared: `winget install Cloudflare.cloudflared` on Windows
   (other systems: Cloudflare's download page). Without it the phone works on the same Wi-Fi only.
4. Install `Kowawa.apk` on your Android phone.

**Every time**

- Windows: double-click **Start Kowawa.cmd**. macOS or Linux: `./start-kowawa.sh`.
- The first start installs and builds what is missing (a few minutes). Then it starts the server, opens a browser on the
  computer already signed in, and shows a QR code.
- On the phone, open the Kowawa app, tap **Scan QR code** and point it at the screen. That is all; the phone stays
  signed in for 30 days, renewed each time it is used.
- Keep the window open while you use Kowawa. `P` shows another phone code, `Q` stops Kowawa.

Options (`node scripts/kowawa-start.mjs --help`): `--lan` (same Wi-Fi only), `--local` (this computer only),
`--port`, `--data-dir`, `--rebuild` (after changing the interface's code), `--no-open`.

### A permanent address

Without your own address, Kowawa gets a temporary one from Cloudflare that changes on every start, and the phone has to
scan the new code each time (the app offers this when it can't find the old address). To stop that, put Kowawa behind an
https address you own (a Cloudflare named tunnel, Caddy, Tailscale Funnel…) pointing at `http://127.0.0.1:8799`, then
start it with that address:

```sh
node scripts/kowawa-start.mjs --public-url https://kowawa.example.com
```

or set `KOWAWA_PUBLIC_URL` once in the computer's environment and keep double-clicking the starter. The phone then pairs
once and keeps working across restarts.

### Working on the code

Two terminals, Node 24+, pnpm 10:

```sh
pnpm install
pnpm dev:server   # server on 127.0.0.1:8799
pnpm dev          # interface on http://127.0.0.1:5199
```

Building the Android app (JDK 21 and the Android SDK):

```sh
cd mobile/kowawa-android
npm install
npx cap sync android
cd android && ./gradlew assembleDebug   # app/build/outputs/apk/debug/app-debug.apk
```

## Credits and licences

- OpenMausBot, © Milind Soni and OpenMausBot contributors, Apache-2.0 (see `LICENSE`, `LICENSING.md`).
- Rakazo ([github.com/elie222/rakazo](https://github.com/elie222/rakazo)), Apache-2.0: mascot avatar code and the
  icon and brand artwork. Apache-2.0 does not grant trademark rights, so keep this repository private or replace the
  Rakazo artwork before publishing it.

## Phone app notes

- **Live updates behind a buffering proxy:** a Cloudflare quick tunnel holds the live stream back, so the interface
  falls back to short repeated requests (`src/lib/live-events-fallback.ts`, `poll=1` in `server/index.ts`).
- **Android shell:** `MainActivity` keeps pages clear of the system bars and keyboard and sends the back button to the
  page (`src/lib/kowawa-app.ts`). `www/error.html` is shown when the server can't be reached.
- **Signing in:** a phone pairs once by scanning the starter's QR code (or a link from Settings → Phone & devices, or `pair --ttl 24h`) and stays signed
  in for 30 days, renewed on use. Browsers on the server's own computer also pair, unless the server is started with
  `OMB_DEV_TRUST_LOCAL_BROWSER=1`.
- Usage analytics are off unless turned on in Settings.
