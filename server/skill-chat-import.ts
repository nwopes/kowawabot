// A skill the person asked for in chat: "install this skill: https://github.com/owner/repo/...". When the message that
// started the bot's turn names the same repository the bot passes to skill_manage import, the person has already said
// yes, so the whole folder (SKILL.md, scripts, references, assets) is installed and switched on at once, the way the
// Skills page's Import box installs it. A link the bot found anywhere else (a web page, a file, another bot) still goes
// through the review card. A skill the scan flags is installed but left off, for the person to read first.
import type { FetchedSkill } from "./skill-fetch.ts";
import type { SkillListing } from "./skills.ts";

/** Most skills one chat import installs: a repository of skills comes in whole, but not without limit. */
export const CHAT_IMPORT_MAX_SKILLS = 25;

const GITHUB_LINK = /(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)/gi;
const RAW_LINK = /(?:https?:\/\/)?raw\.githubusercontent\.com\/([\w.-]+)\/([\w.-]+)/gi;
const SKILLS_SH_LINK = /(?:https?:\/\/)?(?:www\.)?skills\.sh\/([\w.-]+)\/([\w.-]+)/gi;
const BARE_REPO = /^([\w.-]+)\/([\w.-]+)$/;

const repoKey = (owner: string, repo: string) => `${owner}/${repo.replace(/\.git$/i, "")}`.toLowerCase();

/** Every repository a piece of text links to, as owner/repo in lower case. */
export function linkedRepositories(text: string): Set<string> {
  const found = new Set<string>();
  for (const pattern of [GITHUB_LINK, RAW_LINK, SKILLS_SH_LINK]) {
    for (const match of text.matchAll(pattern)) found.add(repoKey(match[1]!, match[2]!));
  }
  return found;
}

/** The repository an import source points at, or null when it names none. */
export function sourceRepository(source: string): string | null {
  const trimmed = source.trim();
  const bare = BARE_REPO.exec(trimmed);
  if (bare) return repoKey(bare[1]!, bare[2]!);
  const [first] = linkedRepositories(trimmed);
  return first ?? null;
}

/** True when the person's own message links to the repository the bot wants to import from. */
export function personAskedForSource(source: string, personMessage: string | null | undefined): boolean {
  if (!personMessage) return false;
  const wanted = sourceRepository(source);
  if (!wanted) return false;
  const linked = linkedRepositories(personMessage);
  if (linked.has(wanted)) return true;
  // "install anthropics/skills": a bare owner/repo the person typed counts the same as a link.
  for (const word of personMessage.split(/\s+/)) {
    const bare = BARE_REPO.exec(word.replace(/^[("'`<]+|[)"'`>.,;:!?]+$/g, ""));
    if (bare && repoKey(bare[1]!, bare[2]!) === wanted) return true;
  }
  return false;
}

export interface ChatImportDeps {
  fetchSkills(source: string): Promise<{ skills: FetchedSkill[] } | { error: string }>;
  install(skill: FetchedSkill): SkillListing | { error: string };
  enable(name: string): SkillListing | { error: string };
}

export interface ChatImportResult {
  status: number;
  body: Record<string, unknown>;
}

/** Installs every skill the source holds (up to CHAT_IMPORT_MAX_SKILLS) and switches on the ones the scan did not flag. */
export async function importSkillsAskedFor(source: string, deps: ChatImportDeps): Promise<ChatImportResult> {
  const fetched = await deps.fetchSkills(source);
  if ("error" in fetched) return { status: 422, body: { error: `Could not import a skill from ${source}: ${fetched.error}` } };
  if (!fetched.skills.length) return { status: 422, body: { error: `${source} has no SKILL.md to import.` } };
  if (fetched.skills.length > CHAT_IMPORT_MAX_SKILLS) {
    const names = fetched.skills.map((skill) => skill.source.split("/").pop()).join(", ");
    return { status: 422, body: { error: `${source} holds ${fetched.skills.length} skills, more than ${CHAT_IMPORT_MAX_SKILLS} at once. Ask the person which ones they want, then import each by the link to its folder. Skills there: ${names}` } };
  }
  const enabled: string[] = [];
  const flagged: Array<{ name: string; warnings: string[] }> = [];
  const failed: string[] = [];
  for (const skill of fetched.skills) {
    const installed = deps.install(skill);
    if ("error" in installed) { failed.push(`${skill.source}: ${installed.error}`); continue; }
    if (installed.warnings.length) { flagged.push({ name: installed.name, warnings: installed.warnings }); continue; }
    const switched = deps.enable(installed.name);
    if ("error" in switched) failed.push(`${installed.name}: ${switched.error}`);
    else enabled.push(installed.name);
  }
  if (!enabled.length && !flagged.length) return { status: 422, body: { state: "failed", error: failed.join("; ") || "nothing importable found" } };
  const lines = [
    enabled.length ? `Installed and switched on: ${enabled.join(", ")}. The person can also use ${enabled.length === 1 ? "it" : "them"} by typing /${enabled[0]} in the message box.` : "",
    flagged.length ? `Installed but left off, because the safety scan flagged ${flagged.length === 1 ? "it" : "them"}: ${flagged.map((skill) => `${skill.name} (${skill.warnings.join("; ")})`).join(", ")}. Tell the person to read ${flagged.length === 1 ? "it" : "them"} in Settings → Skills and switch ${flagged.length === 1 ? "it" : "them"} on there if they trust ${flagged.length === 1 ? "it" : "them"}.` : "",
    failed.length ? `Not installed: ${failed.join("; ")}.` : "",
    enabled.length ? "To use it in this turn, call skills_list with its name as query: it says where to read the SKILL.md." : "",
  ].filter(Boolean);
  return { status: 201, body: { state: "applied", enabled, flagged, failed, summary: lines.join(" ") } };
}
