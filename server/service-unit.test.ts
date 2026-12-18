import { describe, expect, it } from "vitest";

import {
  checkSentinelInstall, launchdPlist, sentinelCommand, sentinelLaunchdPlist, sentinelServicePlan, sentinelSystemdService, sentinelSystemdTimer,
  sentinelUnitCommand, serviceCommand, servicePlan, shippedSentinelCli, systemdUnit, unstableInstallWarning, type ServiceSpec,
} from "./service-unit.ts";

const spec: ServiceSpec = {
  node: "/usr/bin/node",
  script: "/usr/lib/node_modules/kowawa/cli.js",
  serveArgs: ["--port", "8799", "--data-dir", "/home/kowawa/.kowawa", "--domain", "kowawa.example.com", "--no-pair"],
  dataDir: "/home/kowawa/.kowawa",
  user: "kowawa",
  home: "/home/kowawa",
  bindsLowPorts: true,
  label: "agentada",
};

describe("service units", () => {
  it("runs the same serve command, with strip-types only for a checkout", () => {
    expect(serviceCommand(spec)).toEqual(["/usr/bin/node", "/usr/lib/node_modules/kowawa/cli.js", "serve", ...spec.serveArgs]);
    expect(serviceCommand({ ...spec, script: "/srv/Kowawa/server/kowawa.ts" })[1]).toBe("--experimental-strip-types");
  });

  it("renders a systemd unit that restarts, runs as the user, and grants low ports only for --domain", () => {
    const unit = systemdUnit(spec);
    expect(unit).toContain("Description=Kowawa (agentada)");
    expect(unit).toContain("User=kowawa");
    expect(unit).toContain("Environment=KOWAWA_DATA_DIR=/home/kowawa/.kowawa");
    expect(unit).toContain("ExecStart=/usr/bin/node /usr/lib/node_modules/kowawa/cli.js serve --port 8799 --data-dir /home/kowawa/.kowawa --domain kowawa.example.com --no-pair");
    expect(unit).toContain("Restart=always");
    expect(unit).toContain("AmbientCapabilities=CAP_NET_BIND_SERVICE");
    expect(unit).toContain("WantedBy=multi-user.target");
    const local = systemdUnit({ ...spec, bindsLowPorts: false, serveArgs: ["--port", "8799", "--data-dir", "/home/kowawa/.kowawa"] });
    expect(local).not.toContain("CAP_NET_BIND_SERVICE");
    expect(systemdUnit({ ...spec, dataDir: "/home/kowawa/My Data", serveArgs: ["--data-dir", "/home/kowawa/My Data"] })).toContain('ExecStart=/usr/bin/node /usr/lib/node_modules/kowawa/cli.js serve --data-dir "/home/kowawa/My Data"');
  });

  it("renders a launchd agent that keeps the server alive and logs under the data dir", () => {
    const plist = launchdPlist({ ...spec, home: "/Users/kowawa", dataDir: "/Users/kowawa/.kowawa" });
    expect(plist).toContain("<string>com.kowawa.serve</string>");
    expect(plist).toContain("<string>/usr/bin/node</string>");
    expect(plist).toContain("<string>serve</string>");
    expect(plist).toContain("<string>kowawa.example.com</string>");
    expect(plist).toContain("<key>KeepAlive</key>");
    expect(plist).toContain("/Users/kowawa/.kowawa/logs/service.log");
    expect(launchdPlist({ ...spec, serveArgs: ["--label", "a & b <c>"] })).toContain("<string>a &amp; b &lt;c&gt;</string>");
  });

  it("refuses to point a service at an npx cache, and knows where each platform's file goes", () => {
    expect(unstableInstallWarning("/home/kowawa/.npm/_npx/abc123/node_modules/kowawa/cli.js")).toMatch(/npm install -g kowawa/);
    expect(unstableInstallWarning("/usr/lib/node_modules/kowawa/cli.js")).toBeNull();
    const linux = servicePlan("linux", "/home/kowawa/.kowawa");
    expect(linux?.installed).toBe("/etc/systemd/system/kowawa.service");
    expect(linux?.activate.join("\n")).toContain("systemctl enable --now kowawa");
    const mac = servicePlan("darwin", "/Users/kowawa/.kowawa", "/Users/kowawa");
    expect(mac?.installed).toBe("/Users/kowawa/Library/LaunchAgents/com.kowawa.serve.plist");
    expect(mac?.activate.join("\n")).toContain("launchctl bootstrap gui/$(id -u)");
    expect(servicePlan("win32", "C:\\x")).toBeNull();
  });

  it("renders Sentinel as a launchd agent on an interval, under its own label, logging outside the data dir", () => {
    const out = "/Users/kowawa/Library/Application Support/kowawa-sentinel";
    const sentinel = { node: "/usr/bin/node", script: "/usr/lib/node_modules/kowawa/cli.js", dataDir: "/Users/kowawa/.kowawa", home: "/Users/kowawa", out };
    expect(sentinelCommand(sentinel)).toEqual(["/usr/bin/node", "/usr/lib/node_modules/kowawa/cli.js", "sentinel", "--once", "--data-dir", "/Users/kowawa/.kowawa", "--out", out]);
    expect(sentinelCommand({ ...sentinel, script: "/srv/Kowawa/server/kowawa.ts" })[1]).toBe("--experimental-strip-types");
    const plist = sentinelLaunchdPlist(sentinel);
    expect(plist).toContain("<string>com.kowawa.sentinel</string>");
    expect(plist).toContain("<key>StartInterval</key>\n\t<integer>120</integer>");
    expect(plist).toContain("<string>sentinel</string>");
    expect(plist).not.toContain("KeepAlive");
    expect(plist).toContain(`<string>${out}/sentinel.log</string>`);
    expect(plist).not.toContain(".kowawa/logs");
    const mac = sentinelServicePlan("darwin", out, "/Users/kowawa");
    expect(mac?.files).toEqual([{ name: "com.kowawa.sentinel.plist", installed: "/Users/kowawa/Library/LaunchAgents/com.kowawa.sentinel.plist" }]);
    // a path with a space is one argument in the printed commands
    expect(mac?.activate[0]).toBe("mkdir -p /Users/kowawa/Library/LaunchAgents && cp '/Users/kowawa/Library/Application Support/kowawa-sentinel/com.kowawa.sentinel.plist' /Users/kowawa/Library/LaunchAgents/com.kowawa.sentinel.plist");
    expect(mac?.deactivate[0]).toBe("launchctl bootout gui/$(id -u)/com.kowawa.sentinel");
  });

  it("renders Sentinel as a systemd user timer, with no root", () => {
    const sentinel = { node: "/usr/bin/node", script: "/usr/lib/node_modules/kowawa/cli.js", dataDir: "/home/kowawa/My Data", home: "/home/kowawa", out: "/home/kowawa/.local/state/kowawa-sentinel" };
    const unit = sentinelSystemdService(sentinel);
    expect(unit).toContain("Type=oneshot");
    expect(unit).toContain('ExecStart=/usr/bin/node /usr/lib/node_modules/kowawa/cli.js sentinel --once --data-dir "/home/kowawa/My Data" --out /home/kowawa/.local/state/kowawa-sentinel');
    expect(unit).not.toContain("User=");
    expect(sentinelSystemdTimer()).toContain("OnUnitActiveSec=120s");
    expect(sentinelSystemdTimer()).toContain("WantedBy=timers.target");
    const linux = sentinelServicePlan("linux", sentinel.out, "/home/kowawa");
    expect(linux?.files.map((file) => file.installed)).toEqual(["/home/kowawa/.config/systemd/user/kowawa-sentinel.service", "/home/kowawa/.config/systemd/user/kowawa-sentinel.timer"]);
    expect(linux?.activate[0]).toContain("cp /home/kowawa/.local/state/kowawa-sentinel/kowawa-sentinel.service");
    expect(linux?.activate.join("\n")).toContain("systemctl --user enable --now kowawa-sentinel.timer");
    expect(linux?.activate.join("\n")).not.toContain("sudo");
    expect(sentinelServicePlan("win32", "C:\\x")).toBeNull();
  });

  it("finds the CLI the installed desktop app ships, and runs it as Node", () => {
    const app = "/Applications/Kowawa.app/Contents";
    const present = new Set([`${app}/MacOS/Kowawa`, `${app}/Resources/server/kowawa.js`]);
    expect(shippedSentinelCli("darwin", "/Users/kowawa", (path) => present.has(path))).toEqual({ node: `${app}/MacOS/Kowawa`, script: `${app}/Resources/server/kowawa.js` });
    const user = "/Users/kowawa/Applications/Kowawa.app/Contents";
    expect(shippedSentinelCli("darwin", "/Users/kowawa", (path) => path.startsWith(user))?.script).toBe(`${user}/Resources/server/kowawa.js`);
    expect(shippedSentinelCli("linux", "/home/kowawa", (path) => path.startsWith("/opt/Kowawa/"))).toEqual({ node: "/opt/Kowawa/kowawa", script: "/opt/Kowawa/resources/server/kowawa.js" });
    // an app with its script missing, or one released before Sentinel, is no CLI for it
    expect(shippedSentinelCli("darwin", "/Users/kowawa", (path) => path.endsWith("MacOS/Kowawa"))).toBeNull();
    expect(shippedSentinelCli("darwin", "/Users/kowawa", (path) => present.has(path), () => false)).toBeNull();
    expect(shippedSentinelCli("win32", "C:\\Users\\kowawa", () => true)).toBeNull();

    const spec = { node: `${app}/MacOS/Kowawa`, script: `${app}/Resources/server/kowawa.js`, dataDir: "/Users/kowawa/.kowawa", home: "/Users/kowawa", out: "/tmp/s", electronRunAsNode: true };
    expect(sentinelLaunchdPlist(spec)).toContain("<key>ELECTRON_RUN_AS_NODE</key>\n\t\t<string>1</string>");
    expect(sentinelSystemdService(spec)).toContain("Environment=ELECTRON_RUN_AS_NODE=1");
    expect(sentinelLaunchdPlist({ ...spec, electronRunAsNode: false })).not.toContain("ELECTRON_RUN_AS_NODE");
  });

  it("keeps every path one quoted value in the systemd unit, and refuses one no unit can hold", () => {
    const spec = { node: "/usr/bin/node", script: "/srv/kowawa/cli.js", dataDir: "/home/kowawa/100% $HOME\\", home: "/home/my kowawa", out: "/home/my kowawa/.local/state/kowawa-sentinel" };
    const unit = sentinelSystemdService(spec);
    expect(unit).toContain('Environment="HOME=/home/my kowawa"');
    // % is no specifier, $ no variable, and the trailing backslash no continuation
    expect(unit).toContain('"/home/kowawa/100%% $$HOME\\\\"');
    expect(sentinelUnitCommand(unit)).toEqual({ node: "/usr/bin/node", script: "/srv/kowawa/cli.js" });
    expect(sentinelUnitCommand(sentinelSystemdService({ ...spec, script: "/srv/100% $x/cli.js" }))?.script).toBe("/srv/100% $x/cli.js");
    for (const bad of ["/home/kowawa\n[Service]\nExecStartPre=/bin/true", "/home/kowawa\r", "/home/\0kowawa"]) {
      expect(() => sentinelSystemdService({ ...spec, home: bad })).toThrow(/line break or NUL/);
      expect(() => sentinelLaunchdPlist({ ...spec, dataDir: bad })).toThrow(/line break or NUL/);
    }
  });

  it("reads back what an installed unit runs, and calls it stale when either path is gone", () => {
    const spec = { node: "/opt/node & co/bin/node", script: "/srv/kowawa/cli.js", dataDir: "/home/kowawa/My Data", home: "/home/kowawa", out: "/home/kowawa/.local/state/kowawa-sentinel" };
    expect(sentinelUnitCommand(sentinelLaunchdPlist(spec))).toEqual({ node: "/opt/node & co/bin/node", script: "/srv/kowawa/cli.js" });
    expect(sentinelUnitCommand(sentinelSystemdService(spec))).toEqual({ node: "/opt/node & co/bin/node", script: "/srv/kowawa/cli.js" });
    expect(sentinelUnitCommand("[Service]\nType=oneshot\n")).toBeNull();

    const unit = "/home/kowawa/.config/systemd/user/kowawa-sentinel.service";
    const timer = "/home/kowawa/.config/systemd/user/kowawa-sentinel.timer";
    const files = new Map([[unit, sentinelSystemdService(spec)]]);
    const fs = (present: string[]) => ({ exists: (path: string) => files.has(path) || present.includes(path), read: (path: string) => files.get(path)! });
    expect(checkSentinelInstall("linux", "/home/kowawa", fs([spec.node, spec.script, timer]))).toMatchObject({ status: "ok", unit });
    expect(checkSentinelInstall("linux", "/home/kowawa", fs([spec.node, timer]))).toMatchObject({ status: "stale", missing: ["/srv/kowawa/cli.js"] });
    // the service without its timer never runs
    expect(checkSentinelInstall("linux", "/home/kowawa", fs([spec.node, spec.script]))).toMatchObject({ status: "stale", missing: [timer] });
    expect(checkSentinelInstall("darwin", "/Users/kowawa", fs([]))).toEqual({ status: "not_installed", unit: "/Users/kowawa/Library/LaunchAgents/com.kowawa.sentinel.plist" });
    files.set(unit, "garbage");
    expect(checkSentinelInstall("linux", "/home/kowawa", fs([]))).toEqual({ status: "unreadable", unit });
    expect(checkSentinelInstall("win32", "C:\\Users\\kowawa", fs([]))).toEqual({ status: "unsupported" });
  });
});
