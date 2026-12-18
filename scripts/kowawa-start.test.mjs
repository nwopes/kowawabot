import { createRequire } from "node:module";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { dataDirFor, lanAddresses, parseArgs, tunnelAddress } from "./kowawa-start.mjs";

const require = createRequire(import.meta.url);

describe("kowawa-start options", () => {
  it("opens a quick tunnel unless told another way in", () => {
    expect(parseArgs([], {})).toMatchObject({ mode: "tunnel", port: 8799, open: true, problem: null });
    expect(parseArgs(["--lan"], {}).mode).toBe("lan");
    expect(parseArgs(["--local", "--no-open"], {})).toMatchObject({ mode: "local", open: false });
  });

  it("uses a permanent address from the flag or the environment, without its trailing slash", () => {
    expect(parseArgs(["--public-url", "https://kowawa.example.com/"], {})).toMatchObject({ mode: "public-url", publicUrl: "https://kowawa.example.com" });
    expect(parseArgs([], { KOWAWA_PUBLIC_URL: "https://k.example.com" })).toMatchObject({ mode: "public-url", publicUrl: "https://k.example.com" });
  });

  it("says what is wrong with a command line instead of guessing", () => {
    expect(parseArgs(["--public-url", "http://kowawa.example.com"], {}).problem).toMatch(/https/);
    expect(parseArgs(["--port", "zero"], {}).problem).toMatch(/--port/);
    expect(parseArgs(["--port"], {}).problem).toBeTruthy();
    expect(parseArgs(["--frobnicate"], {}).problem).toMatch(/--frobnicate/);
  });

  it("keeps data where it was asked to, then next to the checkout if a folder is already there, then in the home folder", () => {
    expect(dataDirFor({ dataDir: "/tmp/asked" }, { KOWAWA_DATA_DIR: "/tmp/env" }, "/home/me", () => true)).toBe(resolve("/tmp/asked"));
    expect(dataDirFor({ dataDir: null }, { KOWAWA_DATA_DIR: "/tmp/env" }, "/home/me", () => true)).toBe(resolve("/tmp/env"));
    expect(dataDirFor({ dataDir: null }, {}, "/home/me", () => true)).toMatch(/\.kowawa-data$/);
    expect(dataDirFor({ dataDir: null }, {}, "/home/me", () => false)).toBe(resolve("/home/me/.kowawa-data"));
  });
});

describe("kowawa-start addresses", () => {
  it("finds the quick tunnel's address in cloudflared's banner", () => {
    expect(tunnelAddress("2026-11-22T10:00:00Z INF |  https://spice-january-variation-shanghai.trycloudflare.com   |")).toBe("https://spice-january-variation-shanghai.trycloudflare.com");
    expect(tunnelAddress("INF Thank you for trying Cloudflare Tunnel. See https://www.cloudflare.com/website-terms/")).toBeNull();
  });

  it("offers private network addresses only, a home router's first", () => {
    const interfaces = {
      lo: [{ family: "IPv4", internal: true, address: "127.0.0.1" }],
      vpn: [{ family: "IPv4", internal: false, address: "10.8.0.2" }],
      wifi: [{ family: "IPv4", internal: false, address: "192.168.1.20" }, { family: "IPv6", internal: false, address: "fe80::1" }],
      wan: [{ family: "IPv4", internal: false, address: "8.8.8.8" }],
    };
    expect(lanAddresses(interfaces)).toEqual(["192.168.1.20", "10.8.0.2"]);
  });
});

describe("the phone app's scanner", () => {
  it("reads the kind of code the starter prints", () => {
    const QRCode = require("qrcode-terminal/vendor/QRCode");
    const QRErrorCorrectLevel = require("qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel");
    const jsQR = require("../mobile/kowawa-android/www/jsqr.js");
    const link = "https://spice-january-variation-shanghai.trycloudflare.com/pair#code=KPUT-QNQ8-N559";
    const code = new QRCode(-1, QRErrorCorrectLevel.L);
    code.addData(link);
    code.make();
    const cells = code.getModuleCount();
    const scale = 4;
    const quiet = 4;
    const size = (cells + quiet * 2) * scale;
    const pixels = new Uint8ClampedArray(size * size * 4).fill(255);
    for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
      const row = Math.floor(y / scale) - quiet;
      const column = Math.floor(x / scale) - quiet;
      if (row >= 0 && column >= 0 && row < cells && column < cells && code.modules[row][column]) pixels.set([0, 0, 0, 255], (y * size + x) * 4);
    }
    expect(jsQR(pixels, size, size)?.data).toBe(link);
  });
});
