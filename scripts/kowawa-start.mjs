#!/usr/bin/env node
// Kowawa: one command that gets a server running and a phone connected. It installs and builds what is missing, starts
// the server, opens a way in for the phone (a Cloudflare quick tunnel, or this network when cloudflared is absent) and
// prints the QR code the phone app scans. Run by "Start Kowawa.cmd" / start-kowawa.sh, or `node scripts/kowawa-start.mjs`.
import { spawn, spawnSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir, networkInterfaces } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const WINDOWS = process.platform === "win32";

export const HELP = `Start Kowawa

  node scripts/kowawa-start.mjs [options]

  --public-url URL   your own permanent https address for this server (or set KOWAWA_PUBLIC_URL)
  --lan              this Wi-Fi network only: no tunnel, the phone must be on the same network
  --local            this computer only: no phone access
  --port N           the server's port (default 8799)
  --data-dir DIR     where bots and chats are kept (default: OMB_DATA_DIR, else .kowawa-data next to this folder if it exists, else ~/.kowawa-data)
  --rebuild          build the interface again even if a build exists
  --no-open          do not open a browser on this computer
  --help
`;

/** The options of a command line; unknown ones are reported, not ignored. */
export function parseArgs(argv, env = process.env) {
  const options = { mode: "tunnel", publicUrl: env.KOWAWA_PUBLIC_URL?.trim() || null, port: 8799, dataDir: null, rebuild: false, open: true, help: false, problem: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const value = () => { i += 1; if (argv[i] === undefined) options.problem = `${arg} needs a value`; return argv[i] ?? ""; };
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--public-url") options.publicUrl = value();
    else if (arg === "--lan") options.mode = "lan";
    else if (arg === "--local") options.mode = "local";
    else if (arg === "--port") options.port = Number(value());
    else if (arg === "--data-dir") options.dataDir = value();
    else if (arg === "--rebuild") options.rebuild = true;
    else if (arg === "--no-open") options.open = false;
    else options.problem = `Unknown option ${arg}`;
  }
  if (!Number.isInteger(options.port) || options.port < 1 || options.port > 65535) options.problem = "--port must be a number from 1 to 65535";
  if (options.publicUrl) {
    options.publicUrl = options.publicUrl.replace(/\/+$/, "");
    if (!/^https:\/\//i.test(options.publicUrl)) options.problem = "The public address must start with https://";
    else if (options.mode === "tunnel") options.mode = "public-url";
  }
  return options;
}

/** The quick tunnel's address, from a line cloudflared prints; null for any other line. */
export function tunnelAddress(line) {
  return line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i)?.[0] ?? null;
}

/** This machine's addresses on a private network, the one a home router gives out first. */
export function lanAddresses(interfaces = networkInterfaces()) {
  const found = [];
  for (const list of Object.values(interfaces)) for (const entry of list ?? []) {
    if (entry.family === "IPv4" && !entry.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(entry.address)) found.push(entry.address);
  }
  return found.sort((a, b) => Number(b.startsWith("192.168.")) - Number(a.startsWith("192.168.")));
}

/** Where bots and chats live: the folder asked for, else one already next to this checkout, else the home folder's. */
export function dataDirFor(options, env = process.env, home = homedir(), exists = existsSync) {
  const beside = join(ROOT, "..", ".kowawa-data");
  return resolve(options.dataDir || env.OMB_DATA_DIR || (exists(beside) ? beside : join(home, ".kowawa-data")));
}

const say = (line = "") => console.log(line);
const step = (text) => say(`\n› ${text}`);
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

/** A command found through the shell (npx, claude: .cmd files on Windows); its words are fixed, never typed in. */
function shell(line, extra = {}) {
  return spawnSync(line, { cwd: ROOT, shell: true, ...extra });
}

function findCloudflared() {
  const candidates = WINDOWS
    ? ["C:/Program Files (x86)/cloudflared/cloudflared.exe", "C:/Program Files/cloudflared/cloudflared.exe", join(process.env.LOCALAPPDATA ?? "", "Microsoft/WinGet/Links/cloudflared.exe")]
    : ["/usr/local/bin/cloudflared", "/usr/bin/cloudflared", "/opt/homebrew/bin/cloudflared"];
  const onPath = spawnSync(WINDOWS ? "where" : "which", ["cloudflared"], { encoding: "utf8" });
  const first = onPath.status === 0 ? onPath.stdout.split(/\r?\n/).find(Boolean) : null;
  return first ?? candidates.find((path) => path && existsSync(path)) ?? null;
}

async function getJson(url, init = {}) {
  const response = await fetch(url, { ...init, headers: { "content-type": "application/json", "x-openmausbot-cli": "1", ...init.headers }, signal: AbortSignal.timeout(init.timeout ?? 4000) });
  return { status: response.status, body: await response.json().catch(() => ({})) };
}

async function serverUp(port) {
  try { return (await getJson(`http://127.0.0.1:${port}/api/health`)).body?.app === "openmausbot"; } catch { return false; }
}

async function reaches(origin) {
  try { return (await getJson(`${origin}/api/health`, { timeout: 6000 })).body?.app === "openmausbot"; } catch { return false; }
}

async function waitFor(check, budgetMs, everyMs = 1000) {
  const end = Date.now() + budgetMs;
  do { if (await check()) return true; await pause(everyMs); } while (Date.now() < end);
  return false;
}

function prepare(options) {
  if (Number(process.versions.node.split(".")[0]) < 24) {
    throw new Error(`Kowawa needs Node 24 or newer; this is ${process.versions.node}. Install it from https://nodejs.org and start again.`);
  }
  if (!existsSync(join(ROOT, "node_modules", "vite"))) {
    step("Installing what Kowawa needs (first time only, a few minutes)…");
    if (shell("npx --yes pnpm@10 install", { stdio: "inherit" }).status !== 0) throw new Error("Installing failed. Check the internet connection and start again.");
  }
  if (options.rebuild || !existsSync(join(ROOT, "dist", "index.html"))) {
    step("Building the interface (first time only, about two minutes)…");
    if (spawnSync(process.execPath, [join(ROOT, "node_modules/vite/bin/vite.js"), "build"], { cwd: ROOT, stdio: "inherit" }).status !== 0) throw new Error("Building the interface failed; the lines above say why.");
  }
  const claude = shell("claude --version", { encoding: "utf8" });
  if (claude.status !== 0) {
    say("\n! The claude command was not found. The bots run on Claude Code, so install it and sign in once:");
    say("    npm install -g @anthropic-ai/claude-code");
    say("    claude        (then follow its sign-in)");
    say("  Kowawa starts anyway; bots answer once that is done.");
  }
}

function startTunnel(binary, port, onLost) {
  return new Promise((done) => {
    const child = spawn(binary, ["tunnel", "--no-autoupdate", "--url", `http://127.0.0.1:${port}`], { stdio: ["ignore", "pipe", "pipe"] });
    let settled = false;
    const finish = (address) => { if (!settled) { settled = true; done({ child, address }); } };
    const read = (chunk) => { const address = tunnelAddress(String(chunk)); if (address) finish(address); };
    child.stdout.on("data", read);
    child.stderr.on("data", read);
    child.once("error", () => finish(null));
    child.once("exit", () => { if (settled) onLost(); else finish(null); });
    setTimeout(() => finish(null), 45_000);
  });
}

async function mint(port, label, ttlMs) {
  const { status, body } = await getJson(`http://127.0.0.1:${port}/api/auth/pairing`, { method: "POST", body: JSON.stringify({ label, ttlMs }) });
  if (status !== 200 || typeof body.code !== "string") throw new Error(typeof body.error === "string" ? body.error : `the server refused a pairing code (${status})`);
  return body;
}

function qr(text) {
  const qrcode = createRequire(join(ROOT, "package.json"))("qrcode-terminal");
  let out = "";
  qrcode.generate(text, { small: true }, (rendered) => { out = rendered; });
  return out;
}

function openBrowser(url) {
  const [command, args] = WINDOWS ? ["cmd", ["/c", "start", "", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  try { spawn(command, args, { stdio: "ignore", detached: true, windowsVerbatimArguments: false }).unref(); } catch { /* the link is printed too */ }
}

async function showPhoneCode(port, base) {
  const phone = await mint(port, "Phone", 24 * 60 * 60 * 1000);
  const link = `${base}/pair#code=${phone.code}`;
  say("\n────────────────────────────────────────────────────────────");
  say("  Connect your phone");
  say("  Open the Kowawa app, tap Scan QR code and point it here.");
  say("────────────────────────────────────────────────────────────\n");
  say(qr(link));
  say(`  Or paste this link into the app:\n  ${link}`);
  say("  (works once, for the next 24 hours)");
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) { say(HELP); return 0; }
  if (options.problem) { say(`${options.problem}\n\n${HELP}`); return 2; }

  say("Kowawa");
  prepare(options);

  const dataDir = dataDirFor(options);
  mkdirSync(dataDir, { recursive: true });
  const children = [];
  let stopping = false;
  const stop = (code = 0) => {
    if (stopping) return;
    stopping = true;
    for (const child of children) { try { child.kill(); } catch { /* already gone */ } }
    process.exit(code);
  };
  process.on("SIGINT", () => stop(0));
  process.on("SIGTERM", () => stop(0));

  const local = `http://127.0.0.1:${options.port}`;
  let base = null;
  let note = "";
  let ours = false;

  if (await serverUp(options.port)) {
    step("Kowawa is already running on this computer.");
    const known = (await getJson(`${local}/api/auth/pairing`)).body?.publicUrl;
    if (typeof known === "string" && await reaches(known)) base = known;
    else if (typeof known === "string") note = `Its address ${known} no longer answers. Close the other Kowawa window and start again to get a new one.`;
  } else {
    ours = true;
    if (options.mode === "public-url") base = options.publicUrl;
    if (options.mode === "tunnel") {
      const binary = findCloudflared();
      if (!binary) {
        say("\n! cloudflared is not installed, so the phone can only connect on this Wi-Fi network.");
        say(`  To reach Kowawa from anywhere, install it and start again:  ${WINDOWS ? "winget install Cloudflare.cloudflared" : "https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/"}`);
        options.mode = "lan";
      } else {
        step("Opening a secure address for your phone…");
        const tunnel = await startTunnel(binary, options.port, () => { if (!stopping) say("\n! The phone's address stopped working (the tunnel closed). Close this window and start Kowawa again."); });
        children.push(tunnel.child);
        if (tunnel.address) base = tunnel.address;
        else { say("! No address came back from Cloudflare; using this Wi-Fi network instead."); try { tunnel.child.kill(); } catch { /* gone */ } options.mode = "lan"; }
      }
    }
    if (options.mode === "lan") {
      const address = lanAddresses()[0];
      if (address) { base = `http://${address}:${options.port}`; note = "The phone must be on the same Wi-Fi network as this computer."; }
      else { say("! This computer has no network address, so only this computer can use Kowawa."); options.mode = "local"; }
    }

    step("Starting Kowawa…");
    const logPath = join(dataDir, "kowawa-server.log");
    const log = openSync(logPath, "w");
    const route = options.mode === "lan" ? ["--lan"] : base ? ["--public-url", base] : [];
    const server = spawn(process.execPath, ["--experimental-strip-types", "server/openmausbot.ts", "serve", "--no-pair", "--no-open", "--port", String(options.port), ...route], {
      cwd: ROOT, env: { OMB_DISABLE_ANNOUNCEMENTS: "1", ...process.env, OMB_DATA_DIR: dataDir }, stdio: ["ignore", log, log],
    });
    closeSync(log);
    children.push(server);
    let exited = false;
    server.once("exit", (code) => {
      exited = true;
      if (stopping) return;
      say(`\n! Kowawa stopped (code ${code}). The last lines of ${logPath}:`);
      try { say(readFileSync(logPath, "utf8").trim().split(/\r?\n/).slice(-12).join("\n")); } catch { /* no log */ }
      stop(1);
    });
    if (!await waitFor(async () => exited || await serverUp(options.port), 120_000)) throw new Error(`Kowawa did not start within two minutes. See ${logPath}`);
    if (exited) return 1;
    if (base && options.mode !== "lan" && !await waitFor(() => reaches(base), 45_000, 2000)) {
      note = `${base} does not answer yet. Give it a minute; if the phone still can't connect, close this window and start again.`;
    }
  }

  say(`\n✓ Kowawa is running.  Data: ${dataDir}`);

  // A browser on this computer signs in once with its own single-use link; opened by itself the first time only.
  const firstRun = join(dataDir, ".kowawa-browser-opened");
  try {
    const here = await mint(options.port, "This computer", 15 * 60 * 1000);
    const link = `${local}/pair#code=${here.code}`;
    say(`\n  On this computer:  ${local}`);
    say(`  First time in this browser? Use this sign-in link (works once, 15 minutes):\n  ${link}`);
    if (options.open && !existsSync(firstRun)) { openBrowser(link); writeFileSync(firstRun, new Date().toISOString()); }
  } catch (error) {
    say(`\n  On this computer:  ${local}   (no sign-in link: ${error.message})`);
  }

  if (base) {
    await showPhoneCode(options.port, base);
    if (note) say(`\n  Note: ${note}`);
    if (options.mode === "tunnel") {
      say("\n  This address is temporary: it changes each time Kowawa starts, and the phone scans the new code then.");
      say("  For one that never changes, see “A permanent address” in KOWAWA.md.");
    }
  } else if (note) say(`\n  Note: ${note}`);
  else say("\n  Phone access is off (--local).");

  if (!ours) return 0;
  if (process.stdin.isTTY) {
    say(`\n  Keep this window open while you use Kowawa.${base ? "  P = another phone code" : ""}   Q = stop Kowawa`);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on("data", (key) => {
      const pressed = String(key).toLowerCase();
      if (pressed === "q" || pressed === "\u0003") stop(0);
      else if (pressed === "p" && base) showPhoneCode(options.port, base).catch((error) => say(`  No code: ${error.message}`));
    });
  } else say("\n  Kowawa keeps running until this command is stopped.");
  await new Promise(() => {});
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((code) => { if (code) process.exit(code); }, (error) => { console.error(`\n✗ ${error instanceof Error ? error.message : String(error)}`); process.exit(1); });
}
