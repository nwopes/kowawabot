import { describe, expect, it } from "vitest";

import { defaultSentinelOut, isInside } from "./paths.ts";

describe("sentinel paths", () => {
  it("keeps Sentinel's files in the platform's state folder, outside the data dir", () => {
    expect(defaultSentinelOut("/Users/kowawa/.kowawa", "darwin", "/Users/kowawa", {})).toBe("/Users/kowawa/Library/Application Support/kowawa-sentinel");
    expect(defaultSentinelOut("/home/kowawa/.kowawa", "linux", "/home/kowawa", {})).toBe("/home/kowawa/.local/state/kowawa-sentinel");
    expect(defaultSentinelOut("/home/kowawa/.kowawa", "linux", "/home/kowawa", { XDG_STATE_HOME: "/var/state/kowawa" })).toBe("/var/state/kowawa/kowawa-sentinel");
    // a relative XDG_STATE_HOME is invalid by the spec and ignored
    expect(defaultSentinelOut("/home/kowawa/.kowawa", "linux", "/home/kowawa", { XDG_STATE_HOME: "state" })).toBe("/home/kowawa/.local/state/kowawa-sentinel");
    expect(defaultSentinelOut("C:\\Users\\kowawa\\.kowawa", "win32", "C:\\Users\\kowawa", { LOCALAPPDATA: "D:\\Local" })).toBe("D:\\Local\\kowawa-sentinel");
  });

  it("gives any other data dir its own subfolder, the same one every time", () => {
    const other = defaultSentinelOut("/srv/kowawa-data", "linux", "/home/kowawa", {});
    expect(other).toMatch(/^\/home\/kowawa\/\.local\/state\/kowawa-sentinel\/data-[0-9a-f]{12}$/);
    expect(defaultSentinelOut("/srv/kowawa-data", "linux", "/home/kowawa", {})).toBe(other);
    expect(defaultSentinelOut("/srv/kowawa-data-2", "linux", "/home/kowawa", {})).not.toBe(other);
  });

  it("knows when a folder is inside another", () => {
    expect(isInside("/d/kowawa/sentinel", "/d/kowawa", "linux")).toBe(true);
    expect(isInside("/d/kowawa", "/d/kowawa", "linux")).toBe(true);
    expect(isInside("/d/kowawa-sentinel", "/d/kowawa", "linux")).toBe(false);
    expect(isInside("/d", "/d/kowawa", "linux")).toBe(false);
    expect(isInside("C:\\d\\kowawa\\x", "C:\\d\\kowawa", "win32")).toBe(true);
  });
});
