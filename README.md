<div align="center">

# Kowawa

**My always-on AI team: 17 agents in five departments, on my own server, in my pocket.**

[Showcase](#showcase-kowawa-in-daily-use) &nbsp;·&nbsp; [What I built](#what-i-built--customized) &nbsp;·&nbsp; [Architecture](#architecture--self-hosting-server--laptop--phone) &nbsp;·&nbsp; [Capabilities](#core-capabilities) &nbsp;·&nbsp; [Quick start](#quick-start) &nbsp;·&nbsp; [Self-hosting](docs/self-hosting.md)

Kowawa is a self-hosted workspace where every contact is an AI agent. Each one has a name, a face, a job, a model and its own tools.
They sit in departments (Studio, Markets, Engineering, Research, Life Ops) under one Chief of Staff, talk to each other in group chats, and run scheduled jobs while I sleep.
It runs on a Hetzner VPS behind a Cloudflare Tunnel, and I reach it from my phone or any browser.

![Self-hosted](https://img.shields.io/badge/self--hosted-Hetzner%20VPS-d50c2d?logo=hetzner&logoColor=white)
![Cloudflare Tunnel](https://img.shields.io/badge/access-Cloudflare%20Tunnel-f38020?logo=cloudflare&logoColor=white)
![Agents](https://img.shields.io/badge/agents-Claude%20·%20Codex%20·%20Grok-d97757)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/license-Apache%202.0-38d591)

<br>

<a href="docs/self-hosting.md">
  <img src="https://img.shields.io/badge/%F0%9F%96%A5%EF%B8%8F%20%20Host%20your%20own-server%20guide-f38020?style=for-the-badge&labelColor=070707" alt="Self-hosting guide" height="40">
</a>
&nbsp;
<a href="#quick-start">
  <img src="https://img.shields.io/badge/%F0%9F%92%BB%20%20Run%20it%20locally-quick%20start-1084fe?style=for-the-badge&labelColor=070707" alt="Quick start" height="40">
</a>

<sub>Server: any Linux VPS with Node 24+ &nbsp;·&nbsp; Phone: any browser, installable as a web app &nbsp;·&nbsp; Desktop: build from source on macOS, Windows or Ubuntu</sub>

<br>
<br>

<img src="docs/showcase/01-hero-workspace.png" alt="Kowawa workspace: the Chief of Staff plans a Saturday with the team and sends the morning brief" width="900">

<sub>Kowawa, the Chief of Staff, checks with Pulse, Basil and Reel before planning my Saturday, then posts the scheduled morning brief.</sub>

</div>

---

## Showcase: Kowawa in daily use

I run Kowawa as my own always-on AI team: 17 agents in five departments, on a Hetzner server behind a Cloudflare Tunnel, reachable from my phone and any browser. A normal day:

- **7:30 AM.** Kowawa, my Chief of Staff, sends the morning brief: what the team did overnight, my calendar and the weather.
- **Morning.** I ask Patch how my PR is doing. It finds the failing test, pushes a fix and drafts a reply to the reviewer.
- **Afternoon.** I drop raw footage on Reel. It cuts a 60-second vertical reel with captions while Juno designs the cover.
- **4:10 PM.** Ledger posts the market close, and Mint flags a crypto price alert.
- **2:00 AM.** Warden checks the server, backups and security updates while I sleep.

| | |
|---|---|
| ![Live agent](docs/showcase/02-live-agent-in-action.png) | ![Team map](docs/showcase/03-team-map.png) |
| **Live, mid-task.** *"Edit this video for me"*: Reel transcribes the 4K file, finds the hook and streams its cut list while it renders. | **Team map.** Studio, Markets, Engineering, Research and Life Ops, each with a lead (👑) and specialists, under Kowawa as Chief of Staff. |
| ![Trading](docs/showcase/05-trading-check.png) | ![Crypto](docs/showcase/06-crypto-check.png) |
| **"Check up on my trading account."** Ledger does a read-only market-close check, and the scheduled summary lands in the same chat. | **"Check up on my crypto account."** Mint reports overnight moves and the alert that fired, and confirms nothing was approved or moved. |
| ![PR status](docs/showcase/07-pr-status.png) | ![Skill install](docs/showcase/08-skill-install.png) |
| **"How is my PR doing?"** Patch reads CI, fixes the failing test and posts the reviewer reply once I say yes. | **Skills from a prompt.** Scout finds a YouTube-transcript skill, installs it, and uses it straight away. |
| ![Launch Room](docs/showcase/09-group-chat-agents-talking.png) | ![Automations](docs/showcase/10-automations.png) |
| **Agents talking to each other.** One message starts a relay: Reel → Juno → Quill → Scout, each handoff an `@mention`. | **Automations.** Morning brief, nightly server check, market close, crypto alerts and PR digest, all run on the server on schedule. |
| ![Avatar editor](docs/showcase/11b-avatar-editor.png) | ![Phone](docs/showcase/15-mobile-chat.png) |
| **Custom icons.** A mascot, a generated picture or an uploaded one, cropped to a circle, rounded square or square. | **On my phone.** The same bots, threads and memory, paired once with a QR code. |

**[Full showcase →](docs/showcase/README.md)** has all 20 screenshots with captions.

<sub>Showcase screenshots are from a demo workspace filled with sample data. No real accounts, keys, addresses or personal chats are shown.</sub>

## What I built & customized

- **A messaging-app interface.** Dark by default, a contact-list sidebar with departments and group chats, the model picker inside the message box, one consistent icon set, and no promotional clutter.
- **Team structure.** Departments with a lead and specialists, a **Team map** to see and manage them, and a Chief of Staff (Kowawa) who hands work to the right department.
- **Agents that talk to each other.** Group rooms where bots `@mention` each other to pass work along, with the handoff chain shown in the room.
- **Custom icons.** Mascot avatars, an avatar editor (shape, colour, generated or uploaded picture) and the Kowawa mochi app icon.
- **Phone access.** Pair a phone once by scanning a QR code or opening a link. Safe-area and keyboard handling, back-button routing, an offline screen, and a polling fallback so live replies still stream through proxies that buffer, such as Cloudflare Tunnels.
- **One-click start.** `Start Kowawa.cmd` or `./start-kowawa.sh` installs and builds what is missing, starts the server, opens a tunnel (or uses your permanent address) and prints a pairing QR code.
- **Skills from a prompt.** Ask for a capability in plain words or paste a skill's GitHub link, and the bot finds the skill, installs it and uses it in the same reply.
- **Everyday polish.** Clear chat, a new-chat button and thread menu in the chat header, a workspace default model, and a higher-contrast Midnight theme.

## Architecture & Self-Hosting (Server ↔ Laptop ↔ Phone)

```mermaid
flowchart LR
    subgraph Clients["Where I use it"]
        A["📱 Phone"]
        B["💻 Browser on any laptop"]
    end

    CF["☁️ Cloudflare Tunnel<br/>HTTPS · no open inbound ports"]

    subgraph VPS["Hetzner VPS · Ubuntu"]
        K["Kowawa server<br/>non-root systemd service<br/>bots · memory · routines"]
    end

    subgraph Work["What the bots use"]
        C["Claude Code CLI<br/>(subscription sign-in)"]
        L["💻 My laptop / local PC"]
        D["🖥️ Cloud & private desktops"]
        P["🔌 Connected apps<br/>GitHub · Gmail · Slack · Notion"]
    end

    A --> CF
    B --> CF
    CF --> K
    K --> C
    K --> L
    K --> D
    K --> P
```

- **Always on.** Kowawa runs as a non-root `systemd` service on a small Ubuntu VPS, so routines and long tasks keep going with my laptop shut.
- **Private by default.** The server is reachable only through a Cloudflare Tunnel over HTTPS. Nothing listens on a public port, and admin access stays on a private network.
- **One workspace everywhere.** The same bots, threads and memory on my phone, any browser and the server.
- **Passwordless pairing.** A device pairs by scanning a one-time QR code or opening a pairing link. Device sessions last 30 days and renew as they are used.

### Inside the server

The app sends typed commands over HTTP and reads one live event stream back. The server owns every agent process and turns each provider's native protocol into one event format, logged per thread.

```mermaid
flowchart LR
    subgraph app ["App · React + Tailwind"]
        UI[Chat · team map · model picker · computer panel]
    end
    subgraph server ["Kowawa server (127.0.0.1:8799)"]
        REG[Driver registry] --> BUS[Event bus → SSE]
        BROKER[Permission broker]
        SCHED[Routines & webhooks]
    end
    subgraph agents ["Agent CLIs on the server"]
        CL[claude]
        CX[codex]
        GR[grok]
    end
    UI -- "HTTP commands" --> server
    BUS -- "one SSE stream" --> UI
    REG --> CL & CX & GR
    CL & CX & GR -- "approval requests" --> BROKER
    server --> COMP[("Computers<br/>this server · my PC · VM · cloud desktop")]
    server --> APPS[("Connected apps<br/>OAuth or MCP")]
```

| Layer | Where | What it does |
|---|---|---|
| Drivers | `server/drivers/` | One per provider: Claude, Codex and Grok over their local CLIs, plus API and cloud-computer drivers. A driver that can't start shows as unavailable instead of taking the rest down. |
| Server | `server/` | Bots, turns, approvals, routines, computers, connected apps and config over HTTP + SSE. |
| App | `src/` | The chat interface: one server-backed store and one reducer. |
| Phone | `mobile/kowawa-android/` | A thin Capacitor shell that pairs with a server and opens its interface. |
| Desktop | `electron/` | Optional desktop shell with the server built in. |

## Core capabilities

| | |
|---|---|
| 🤖 **A team of persistent agents** | Each bot has its own personality (`SOUL.md`), long-term memory, avatar, model and workspace. Threads, pinning and unread badges work like a messaging app. |
| 🗣️ **Agents that talk to each other** | Group chats with any mix of bots. Bots `@mention` each other to hand off work, and the room shows who handed to whom. |
| 🏢 **Departments and a Chief of Staff** | Bots are grouped into departments with leads. Message one bot, a whole department or `@everyone` from the Team map. |
| ⏰ **Automations** | Daily, weekday, weekly or interval schedules, plus webhooks and app events, with a list and calendar view. Runs happen on the server and post into the bot's chat. |
| 🧩 **Self-installing skills** | A bot can find, install and use a new skill from a single message. |
| 🖥️ **Agents with computers** | Shell, file edits and a browser. A bot can work on the server, my own PC, a private VM or a cloud desktop, with a live screen and human takeover. |
| ✅ **You stay in control** | Risky actions (shell, file edits, posting, anything with money) show up as **Allow / Deny** cards. Finance bots are set up read-only. |
| 🔌 **Connected apps** | GitHub, Gmail, Slack, Notion, Linear, Google Calendar and more over OAuth (via Composio), or your own MCP servers, with access set per bot. |
| 🔀 **Bring your own model** | Runs on the Claude Code subscription signed in on the server, so no API key is needed. Codex, Grok, Cursor, OpenCode and OpenAI- or Anthropic-compatible providers work too. Choose a model and reasoning level per bot. |
| 🎙️ **Voice** | Spoken replies, live calls with a bot, and dictation from the composer mic (ElevenLabs, Fish Audio, xAI or local voices). |
| 📦 **Portable teams** | Export a bot, a department or a whole team as Markdown and import it elsewhere. Credentials, chats and memory never travel with it. |
| 📊 **Usage and context** | Cost per thread and per bot, a context meter, activity history, an inspector, attachments and search. |

## Quick start

You need [Node.js 24+](https://nodejs.org) and at least one agent CLI signed in. For Claude Code:

```sh
npm install -g @anthropic-ai/claude-code
claude    # sign in once with your Claude subscription
```

Then clone and start Kowawa:

```sh
git clone https://github.com/nwopes/kowawabot.git kowawa && cd kowawa
./start-kowawa.sh          # macOS / Linux
# or double-click "Start Kowawa.cmd" on Windows
```

The first start installs dependencies and builds the app (a few minutes). It then starts the server, opens Kowawa in your browser and shows a QR code. Scan it with your phone to pair. Keep the window open while you use Kowawa: `P` shows another phone code, `Q` stops it.

To reach Kowawa from outside your Wi-Fi, install [`cloudflared`](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/). Without your own address the tunnel URL changes on every start. To keep one address, point a Cloudflare named tunnel (or Caddy, or Tailscale Funnel) at `http://127.0.0.1:8799` and start with it:

```sh
node scripts/kowawa-start.mjs --public-url https://kowawa.example.com
```

Other options: `--lan` (same Wi-Fi only), `--local` (this computer only), `--port`, `--data-dir`, `--rebuild`, `--no-open`. See [KOWAWA.md](KOWAWA.md) for the details.

### Always-on server

For a setup like mine, run Kowawa as a non-root `systemd` service on a small Linux VPS and put it behind a Cloudflare named tunnel. [docs/self-hosting.md](docs/self-hosting.md) and [docs/deploy-vps.md](docs/deploy-vps.md) walk through it, and [Install the phone web app](docs/phone-web-app.md) covers adding Kowawa to your phone's home screen.

### Optional keys

Local chat works without any of these. Paste a key once in **Settings** to turn its feature on:

| Key | What it enables |
|---|---|
| Composio project key | Gmail, GitHub, Slack, Notion and other apps for your bots ([setup](docs/composio.md)) |
| ElevenLabs or Fish Audio key | Spoken replies and calls |
| Boat API key | Isolated cloud Linux desktops for bots |

### Working on the code

Two terminals, Node 24+ and pnpm 10:

```sh
pnpm install
pnpm dev:server   # server on 127.0.0.1:8799
pnpm dev          # app on http://127.0.0.1:5199
```

`pnpm typecheck`, `pnpm test` and `pnpm build` check the app and server.

## More docs

- [Routines and schedules](docs/routine-schedules.md) · [Proactive routines](docs/proactive-routines.md)
- [Computer use and browser use](docs/computer-use-integration.md)
- [Custom engines](docs/custom-engines.md) · [Custom MCP servers](docs/custom-mcp-servers.md)
- [Share and import teams](docs/team-sharing.md) · [Voice](docs/voice-mode.md)
- [Control Kowawa over MCP](docs/mcp-server.md) · [Run it from scripts](docs/headless-cli.md)
- [Feature switches](docs/feature-flags.md)

## Privacy

Your bots, chats, memory and keys stay on your own server, under `~/.kowawa`. Usage analytics are **off** by default. If you turn them on in **Settings → General → Usage analytics**, anonymous product events go to the upstream project's PostHog; [docs/analytics.md](docs/analytics.md) lists every event.

## License

[Apache License 2.0](LICENSE). See [LICENSING.md](LICENSING.md), [NOTICE](NOTICE) for copyright attributions, and [`third_party/`](third_party/) for bundled dependency notices.

<sub>Kowawa is a customized derivative of [OpenMausBot](https://github.com/milind-soni/OpenMausBot), used under the Apache License 2.0.</sub>
