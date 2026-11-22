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
- **Android app:** `mobile/kowawa-android/` is a Capacitor app. It asks for a server address or pairing link once,
  then opens that server's interface.

## Running it

Development (two terminals, Node 24+, pnpm 10):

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
