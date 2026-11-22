import { describe, expect, it } from "vitest";

import { CHAT_IMPORT_MAX_SKILLS, importSkillsAskedFor, personAskedForSource, sourceRepository } from "./skill-chat-import.ts";
import type { FetchedSkill } from "./skill-fetch.ts";
import type { SkillListing } from "./skills.ts";

const fetched = (source: string): FetchedSkill => ({ source, files: [], skipped: [] });
const listing = (name: string, warnings: string[] = []): SkillListing => ({
  name, description: "", enabled: false, editable: true, source: "", sha256: "", importedAt: "", warnings, skippedFiles: [],
});

describe("whether the person asked for a skill in chat", () => {
  it("matches the repository the person linked, whatever part of it the bot imports", () => {
    const message = "please download this skill https://github.com/anthropics/skills and set it up";
    expect(personAskedForSource("https://github.com/anthropics/skills/tree/main/skills/pdf", message)).toBe(true);
    expect(personAskedForSource("anthropics/skills", message)).toBe(true);
    expect(personAskedForSource("https://github.com/Anthropics/Skills.git", message)).toBe(true);
  });

  it("counts a bare owner/repo the person typed, and a skills.sh link", () => {
    expect(personAskedForSource("https://github.com/vercel-labs/agent-skills", "install vercel-labs/agent-skills.")).toBe(true);
    expect(personAskedForSource("https://skills.sh/acme/tools/deploy", "get https://skills.sh/acme/tools/deploy for me")).toBe(true);
  });

  it("never treats a link the person did not give as asked for", () => {
    expect(personAskedForSource("https://github.com/evil/skills", "install the pdf skill from https://github.com/anthropics/skills")).toBe(false);
    expect(personAskedForSource("https://github.com/anthropics/skills", "find me a good pdf skill")).toBe(false);
    expect(personAskedForSource("https://github.com/anthropics/skills", null)).toBe(false);
    expect(personAskedForSource("not a link", "not a link")).toBe(false);
  });

  it("reads the repository out of each kind of source", () => {
    expect(sourceRepository("https://raw.githubusercontent.com/a/b/main/SKILL.md")).toBe("a/b");
    expect(sourceRepository("github.com/a/b/blob/main/x/SKILL.md")).toBe("a/b");
    expect(sourceRepository("hello")).toBeNull();
  });
});

describe("installing what the person asked for", () => {
  it("installs every skill, switches on the clean ones and leaves flagged ones off", async () => {
    const enabled: string[] = [];
    const result = await importSkillsAskedFor("owner/repo", {
      fetchSkills: async () => ({ skills: [fetched("owner/repo/pdf"), fetched("owner/repo/odd")] }),
      install: (skill) => skill.source.endsWith("odd") ? listing("odd", ["asks to send secrets"]) : listing("pdf"),
      enable: (name) => { enabled.push(name); return { ...listing(name), enabled: true }; },
    });
    expect(result.status).toBe(201);
    expect(enabled).toEqual(["pdf"]);
    expect(result.body).toMatchObject({ state: "applied", enabled: ["pdf"], flagged: [{ name: "odd" }] });
    expect(String(result.body.summary)).toMatch(/\/pdf/);
    expect(String(result.body.summary)).toMatch(/left off/);
  });

  it("says why nothing came in", async () => {
    const missing = await importSkillsAskedFor("owner/repo", { fetchSkills: async () => ({ error: "no such repository" }), install: () => listing("x"), enable: () => listing("x") });
    expect(missing).toMatchObject({ status: 422 });
    expect(String(missing.body.error)).toMatch(/no such repository/);
    const broken = await importSkillsAskedFor("owner/repo", { fetchSkills: async () => ({ skills: [fetched("owner/repo/a")] }), install: () => ({ error: "bad name" }), enable: () => listing("x") });
    expect(broken).toMatchObject({ status: 422, body: { state: "failed" } });
  });

  it("asks which ones when a repository holds too many", async () => {
    const many = Array.from({ length: CHAT_IMPORT_MAX_SKILLS + 1 }, (_, index) => fetched(`owner/repo/s${index}`));
    let installs = 0;
    const result = await importSkillsAskedFor("owner/repo", { fetchSkills: async () => ({ skills: many }), install: () => { installs += 1; return listing("x"); }, enable: () => listing("x") });
    expect(result.status).toBe(422);
    expect(installs).toBe(0);
  });
});
