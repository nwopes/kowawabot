import { CURSOR_STATES, type CursorState } from "@/components/CursorAvatar";
import { botShowsUnread } from "./bot-unread";
import { lastNonReceipt } from "./receipts";
import type { KowawaColor } from "../../shared/wire";
import type { LocaleKey } from "@/locales";
import { botColorHex } from "./rakazo-avatar/bot-avatar-colors";

export { KOWAWA_COLOR_NAMES, type KowawaColor } from "../../shared/wire";

export type KowawaState = CursorState;
export const KOWAWA_STATES = CURSOR_STATES;

/** CursorAvatar ships French group labels; these mirror its STATE_GROUPS memberships exactly. */
export const STATE_GROUPS = {
  Lifecycle: ["sleeping", "waking", "idle", "listening", "thinking", "searching", "working"],
  Reactions: [
    "excited",
    "surprised",
    "suspicious",
    "angry",
    "drowsy",
    "happy",
    "curious",
    "confused",
    "bored",
    "proud",
    "shy",
    "sad",
    "laughing",
    "scared",
    "playful",
    "celebrate",
  ],
  "Agent morphs": ["orbit", "radar", "progress"],
  "Product cycle": [
    "spawning",
    "humming",
    "loading",
    "dictating",
    "writing",
    "sending",
    "receiving",
    "uploading",
    "notifying",
    "alerting",
    "dragging",
    "bouncing",
    "powering-down",
  ],
} satisfies Record<string, KowawaState[]>;

// Bright, flat bot colours (Rakazo / Grok Bot style palette).
export const KOWAWA_COLORS = {
  green: "#00C972",
  blue: "#2A92FE",
  red: "#FF3E51",
  orange: "#FF781C",
  purple: "#A97EFE",
  cyan: "#22D3EE",
  pink: "#FF5EB1",
  yellow: "#FFAF38",
  teal: "#14B8A6",
  coral: "#FF6B57",
  silver: "#94A3B8",
  // "chrome" (the default Chief of Staff) is drawn as a bright orange blob instead of steel.
  chrome: "#FF781C",
} satisfies Record<KowawaColor, string>;

/**
 * The Rakazo palette colour each KOWAWA colour wears on a Rakazo bot avatar
 * (src/components/rakazo). Teal and coral have no Rakazo twin, so they take the nearest one.
 */
export const RAKAZO_AVATAR_COLOR = {
  green: botColorHex("green"),
  blue: botColorHex("blue"),
  red: botColorHex("red"),
  orange: botColorHex("orange"),
  purple: botColorHex("violet"),
  cyan: KOWAWA_COLORS.cyan,
  pink: botColorHex("magenta"),
  yellow: botColorHex("yellow"),
  // Teal and coral have no Rakazo twin: they keep their own colour, so every swatch gives a different avatar.
  teal: KOWAWA_COLORS.teal,
  coral: KOWAWA_COLORS.coral,
  silver: botColorHex("gray"),
  // The default Chief of Staff is Rakazo's Forge Orange.
  chrome: botColorHex("orange"),
} satisfies Record<KowawaColor, string>;

export const KOWAWA_COLOR_LABEL = {
  green: "mascotColor.green", blue: "mascotColor.blue", red: "mascotColor.red", orange: "mascotColor.orange",
  purple: "mascotColor.purple", cyan: "mascotColor.cyan", pink: "mascotColor.pink", yellow: "mascotColor.yellow",
  teal: "mascotColor.teal", coral: "mascotColor.coral", silver: "mascotColor.silver",
  chrome: "mascotColor.chrome",
} as const satisfies Record<KowawaColor, LocaleKey>;

export const CHROME_GRADIENT: [string, string, string] = ["#F1F4F7", "#AEB8C3", "#66717E"];
export const CHROME_EYES = "#1E2833";

export function colorSwatch(color: KowawaColor): string {
  // Kowawa: "chrome" is drawn as the bright orange mascot, so its swatch shows that, with a highlight to tell it from orange.
  if (color !== "chrome") return KOWAWA_COLORS[color];
  return `radial-gradient(circle at 34% 26%, #FFD9B8 0%, ${KOWAWA_COLORS.chrome} 45%, #C2520A 100%)`;
}

export const KOWAWA_MOTIONS = [
  "arrive",
  "switch",
  "customize",
  "alert",
  "thinking",
  "working",
  "launch",
  "success",
  "celebrate",
  "blink",
  "surprise",
  "failure",
] as const;

export type KowawaMotion = "none" | (typeof KOWAWA_MOTIONS)[number];

interface LegacyStates {
  [state: string]: KowawaState;
}

const LEGACY_STATES: LegacyStates = {
  deadpan: "idle",
  friendly: "happy",
  focused: "working",
  thinking: "thinking",
  excited: "excited",
  sleepy: "drowsy",
  surprised: "surprised",
  skeptical: "suspicious",
  worried: "scared",
  mischievous: "playful",
};

const KNOWN_STATES = new Set<string>(KOWAWA_STATES);

export function normalizeState(value: string | null | undefined): KowawaState | null {
  if (!value) return null;
  if (KNOWN_STATES.has(value)) return value as KowawaState;
  return LEGACY_STATES[value] ?? null;
}

export const PICKABLE_STATES: KowawaState[] = [
  "idle",
  "happy",
  "curious",
  "drowsy",
  "working",
  "thinking",
  "listening",
  "sleeping",
  "suspicious",
  "proud",
];

type MascotMessage = {
  kind: string;
  tool?: { ok?: boolean };
};

export type MascotBotProfile = {
  name: string;
  title?: string;
  description?: string;
  mascotExpression?: string | null;
  busy?: boolean;
  unread?: boolean;
  tasks?: Array<{ unread?: boolean; routineRunId?: string }> | null;
  messages?: MascotMessage[];
};

const isFailedStep = (message: MascotMessage | undefined) => message?.kind === "activity" && message.tool?.ok === false;

/** The conversation ended on a failed step: the turn's error row, or a tool that failed with nothing after it. */
export function endedOnFailure(messages: readonly MascotMessage[] | undefined): boolean {
  return isFailedStep(lastNonReceipt(messages));
}

export function stateForBot(bot: MascotBotProfile): KowawaState {
  const pinned = normalizeState(bot.mascotExpression);
  if (pinned) return pinned;

  const last = lastNonReceipt(bot.messages);

  if (isFailedStep(last)) return "alerting";
  if (bot.busy) return "working";
  if (botShowsUnread(bot)) return "notifying";
  if (last?.kind === "options") return "curious";

  const profile = `${bot.name} ${bot.title ?? ""} ${bot.description ?? ""}`.toLowerCase();
  const matches = (words: RegExp) => words.test(profile);

  if (matches(/\b(code|coding|developer|development|engineer|engineering|build|debug|program|software)\b/)) {
    return "working";
  }
  if (matches(/\b(research|researcher|search|investigate|strategy|strategist|study|learn|knowledge)\b/)) {
    return "searching";
  }
  if (matches(/\b(marketing|growth|launch|campaign|social|sales|outreach|brand)\b/)) {
    return "excited";
  }
  if (matches(/\b(overnight|night|background|async|queue|batch|long-running)\b/)) {
    return "drowsy";
  }
  if (matches(/\b(monitor|monitoring|incident|alert|watch|status|uptime)\b/)) {
    return "radar";
  }
  if (matches(/\b(review|reviewer|audit|critic|critique|quality|qa|test|legal)\b/)) {
    return "suspicious";
  }
  if (matches(/\b(security|secure|compliance|risk|privacy|finance|financial)\b/)) {
    return "scared";
  }
  if (matches(/\b(design|designer|creative|brainstorm|art|illustration|music|story)\b/)) {
    return "playful";
  }
  if (matches(/\b(support|help|success|onboarding|coach|teacher|guide|welcome)\b/)) {
    return "happy";
  }

  return "idle";
}
