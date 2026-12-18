import { describe, expect, it } from "vitest";

import { cliCommand, cliPrefix } from "./cli-invocation.ts";

describe("cliPrefix", () => {
  it("prints commands the way the CLI was started", () => {
    expect(cliPrefix({}, "/home/me/.npm/_npx/1a2b/node_modules/kowawa/dist-server/kowawa.js")).toBe("npx kowawa");
    expect(cliPrefix({ npm_command: "exec" }, "/repo/node_modules/vitest/vitest.mjs"), "another tool run by npx").toBe("kowawa");
    expect(cliPrefix({ npm_lifecycle_event: "kowawa" }, "/repo/server/kowawa.ts")).toBe("pnpm kowawa");
    expect(cliPrefix({ KOWAWA_CLI_PREFIX: "docker compose exec kowawa kowawa" }, "/app/dist-server/kowawa.js")).toBe("docker compose exec kowawa kowawa");
    expect(cliPrefix({}, "/usr/lib/node_modules/kowawa/dist-server/kowawa.js")).toBe("kowawa");
    expect(cliCommand("pair", {}, "C:\\Users\\me\\AppData\\Local\\npm-cache\\_npx\\9\\node_modules\\kowawa\\x.js")).toBe("npx kowawa pair");
  });
});
