<div align="center">

# Kowawa

**My self-hosted AI team. Seventeen agents in five departments, on my phone, my laptop and a server that never sleeps.**

Kowawa is a messaging-style workspace where AI agents have names, jobs, memory and their own computers. I message them like friends. They edit my videos, watch my portfolio, babysit my pull requests, plan my week and talk to each other to get it done.

![Kowawa workspace](01-hero-workspace.png)

</div>

---

## The story

I wanted AI to feel less like a chatbot and more like a team. That meant opening an app, tapping a name, handing over a job, and getting a real result, even after closing the laptop.

So I took an open-source agent workspace and made it mine. I redesigned the interface, built an Android app, wrote a one-click launcher with QR pairing, and moved the whole thing onto a Hetzner server behind a Cloudflare Tunnel. Now it runs day and night, and the phone, laptop and browser all show the same workspace.

A normal day looks like this:

- **7:30 AM.** Kowawa, my Chief of Staff, sends the morning brief: what the team did overnight, my calendar and the weather.
- **Morning.** I ask Patch how my PR is doing. It finds the failing test, pushes a fix and drafts a reply to the reviewer.
- **Afternoon.** I drop raw footage on Reel. It cuts a 60-second vertical reel with captions while Juno designs the cover.
- **4:10 PM.** Ledger posts the market close, and Mint flags a crypto price alert.
- **2:00 AM.** Warden checks the server, backups and security updates while I sleep.

---

## Screenshots

### The team at work

| | |
|---|---|
| ![Live agent](02-live-agent-in-action.png) | ![Team map](03-team-map.png) |
| **Live, mid-task.** *"Edit this video for me"* → Reel probes the 4K file, transcribes it, finds the hook and streams its cut list while it renders. | **Team map.** Five departments (Studio, Markets, Engineering, Research, Life Ops), each with a lead (👑) and specialists, under Kowawa as Chief of Staff. Message one bot, a department or `@everyone`. |
| ![Trading](05-trading-check.png) | ![Crypto](06-crypto-check.png) |
| **"Check up on my trading account."** Ledger does a read-only market-close check: positions, today's P/L against the S&P 500, and a concentration warning. The scheduled Market close summary lands in the same chat. | **"Check up on my crypto account."** Mint reports overnight moves, the alert that fired, and confirms there were no new wallet approvals or transfers. |
| ![PR status](07-pr-status.png) | ![Skill install](08-skill-install.png) |
| **"How is my PR doing?"** Patch reads CI, fixes the failing test, pushes the commit, and posts the reviewer reply once I say yes. | **Skills from a prompt.** *"Find a skill that can pull YouTube transcripts."* Scout finds one, reads its `SKILL.md`, installs it, then uses it straight away to summarise my latest video. |

### Agents talking to each other

| | |
|---|---|
| ![Launch Room](09-group-chat-agents-talking.png) | ![Money Desk](09b-money-desk.png) |
| **Launch Room.** One message from me starts a relay: Reel → Juno (covers) → Quill (title and description) → Scout (best time to post). Each handoff is an `@mention` between bots. | **Money Desk.** Ledger, Mint and Tally pool stocks, crypto and spending into one weekly check-in. |
| ![Eng Standup](09c-eng-standup.png) | ![Model picker](04-model-picker.png) |
| **Eng Standup.** Pixel, Patch and Warden work out what's blocking the 1.4 release and whether the server is ready to deploy. | **Pick a model per bot.** Leads run on Claude Opus, specialists on Sonnet. Switch in the composer, with a Thinking level. |

### Automations, avatars, computers and apps

| | |
|---|---|
| ![Automations](10-automations.png) | ![Avatar editor](11b-avatar-editor.png) |
| **Automations.** Morning brief, nightly server check, market close, crypto alerts, PR digest, weekly content plan, grocery order. Each one runs on the server on a schedule, and the results land in the bot's chat. Filter by department or switch to a calendar. | **Custom icons.** Every bot gets a mascot, a generated picture or an uploaded one, with a Circle, Rounded or Square shape. Atlas, Pulse, Basil, Juno and Warden use custom icons. |
| ![Bot profile](11-bot-profile-custom-icon.png) | ![Computer panel](12-computer-panel.png) |
| **Bot profile.** Model, reasoning level, conversations, usage cost, activity, inspector and routines for each bot. | **Agents with computers.** Screen, Browser, Data and Files tabs. Choose where a bot works: Auto, Cloud desktop, Private desktop, This PC, Browser or Off. |
| ![Connected apps](13-connected-apps.png) | ![Phone & devices](17-phone-and-devices.png) |
| **Connected apps.** Google Calendar, Sheets, Docs, Notion, GitHub, Linear, Sentry, Jira, Slack, Gmail and hundreds more, or your own MCP server. Connect once, then choose which bots may use each one. | **Phone & devices.** Passwordless pairing. Each paired phone and browser is listed and can be removed. |

### On my phone

| | | |
|---|---|---|
| ![Bot list](14-mobile-bot-list.png) | ![Mobile chat](15-mobile-chat.png) | ![Mobile group chat](16-mobile-group-chat.png) |
| Departments and group chats | Mint's overnight crypto check | Bots handing off in the Launch Room |

<sub>Screenshots are from a demo workspace on the same server, filled with sample data. No real accounts, keys, addresses or personal chats are shown.</sub>

---

## Architecture: Server ↔ Laptop ↔ Phone

```mermaid
flowchart LR
    subgraph Clients["Where I use it"]
        A["📱 Android app"]
        B["💻 Browser on any laptop"]
    end

    CF["☁️ Cloudflare Tunnel<br/>HTTPS · no open inbound ports"]

    subgraph VPS["Hetzner VPS · Ubuntu"]
        K["Kowawa server<br/>non-root systemd service<br/>17 bots · memory · routines"]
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

- **Always on.** Kowawa runs as an isolated, non-root `systemd` service on a Hetzner Ubuntu VPS. Routines and long tasks keep going with my laptop shut.
- **Private by default.** The server is reachable only through a Cloudflare Tunnel over HTTPS. Admin access is private, and public SSH is closed.
- **One workspace everywhere.** The same bots, threads and memory on the Android app, any browser and the server.
- **Passwordless pairing.** Scan a one-time QR code or open a pairing link that expires in 24 hours. Device sessions last 30 days and renew as you use them.

---

## What I built and customized

### 🎨 A complete UI redesign
- A dark, messaging-app interface with a contact-list sidebar, departments and group chats
- An inline model picker in the composer
- One consistent icon set, mascot avatars, an avatar editor and a custom app icon
- No promotional clutter, and telemetry is off by default

### 🏢 Team structure
- Departments with a lead and specialists, and a **Team map** to see and manage them
- A Chief of Staff (Kowawa) who oversees everyone and hands work to the right department
- Group rooms where bots `@mention` each other to pass work along

### 📱 Android companion app
- QR or link pairing in one scan
- Native safe-area and keyboard handling, plus hardware back-button routing
- An offline screen and a roomier mobile chat layout
- A polling fallback so live streaming still works behind proxies that buffer, such as Cloudflare Tunnels

### 🚀 One-click self-hosting
- Starters for every platform: `Start Kowawa.cmd`, `start-kowawa.sh`, `kowawa-start.mjs`
- Installs and builds everything, opens a tunnel or uses a permanent URL, and prints a QR code in the terminal

### 🧩 Skills from a prompt
- Ask for a capability in plain words, or paste a skill link. The bot finds the skill, installs it, turns it on and uses it in the same reply.

---

## Core capabilities

| | |
|---|---|
| 🤖 **A team of persistent agents** | Each bot has its own personality (`SOUL.md`), long-term memory, avatar, model and workspace. Threads, pinning and unread badges work like a messaging app. |
| 🗣️ **Agents that talk to each other** | Group chats with any mix of bots. Bots `@mention` each other to hand off work, and the room shows who handed to whom (Reel → Juno → Quill). |
| 🏢 **Departments and a Chief of Staff** | Bots are grouped into departments with leads. Message a single bot, a whole department or `@everyone` from the Team map. |
| ⏰ **Automations** | Daily, weekday, weekly or interval schedules, with a list and calendar view and a per-department filter. Runs happen on the server and post into the bot's chat. Webhooks are also supported. |
| 🧩 **Self-installing skills** | A bot can find, install and use a new skill from a single message. |
| 🖥️ **Agents with computers** | Shell commands, file edits and a browser. A bot can work on the server, my own PC, a private VM or a cloud desktop, with a live screen and human takeover. |
| ✅ **You stay in control** | Risky actions (shell, file edits, posting, anything with money) show as **Allow / Deny** cards. Finance bots are set up as read-only. |
| 🔌 **Connected apps** | GitHub, Gmail, Slack, Notion, Linear, Google Calendar and many more over OAuth, or your own MCP servers, with access set per bot. |
| 🔀 **Bring your own model** | Runs on the Claude Code CLI subscription signed in on the server, so no API key is needed. Codex, Grok, Cursor and OpenCode work too. Choose a model and reasoning level per bot. |
| 🎨 **Custom icons** | Choose a mascot shape and colour, generate a picture, or upload your own, then crop it to a circle, rounded square or square. |
| 🎙️ **Voice** | Spoken replies, live calls with a bot, and dictation from the composer mic. |
| 📊 **Usage and context** | Cost per thread and per bot, a context meter, activity history, an inspector, attachments and search. |

---

## Running your own

```bash
# Windows
"Start Kowawa.cmd"

# macOS / Linux
./start-kowawa.sh
```

The launcher installs dependencies, builds the app, opens a tunnel and prints a QR code. Scan it with the Android app, or open the link in any browser.

For an always-on setup, run it as a non-root `systemd` service on a small Linux VPS behind a Cloudflare Tunnel.

---

<sub>Kowawa is a customized derivative of an Apache-2.0-licensed open-source project. See [LICENSE](../../LICENSE) and [NOTICE](../../NOTICE).</sub>
