// Ported from Rakazo (github.com/elie222/rakazo), Apache-2.0
// Avatar parsing from packages/contracts/src/bots/bot-avatar.ts and packages/ui-web/src/bot-avatar.tsx.
import {
  ORGANIC_AVATAR_HEART_FAMILY,
  organicAvatarFamily,
} from "./avatar-shape";
import { SHIPPED_BOT_AVATAR_SHAPE_KEYS } from "./bot-avatar-shapes";

export * from "./avatar-shape";
export * from "./bot-avatar-colors";
export * from "./bot-avatar-shapes";

/** Matches the eight shipped mascot shapes. */
export const BOT_AVATAR_SHAPE_COUNT = SHIPPED_BOT_AVATAR_SHAPE_KEYS.length;

export interface ParsedRakazoAvatar {
  color: string;
  shapeIndex?: number;
  isImage: boolean;
  imageUrl?: string;
}

/** A stored avatar value: `#hex`, `#hex::shape_N` (a shipped mascot) or a data: image. */
export function parseBotAvatar(rawColor: string): ParsedRakazoAvatar {
  if (!rawColor) return { color: "#F97316", isImage: false };
  if (rawColor.startsWith("data:image/")) {
    return { color: "#F97316", isImage: true, imageUrl: rawColor };
  }
  if (rawColor.includes("::shape_")) {
    const parts = rawColor.split("::shape_");
    const rawShapeIdx = parts[1] ?? "0";
    const parsedShapeIdx = /^\d+$/.test(rawShapeIdx) ? Number(rawShapeIdx) : 0;
    const shapeIdx = Number.isSafeInteger(parsedShapeIdx) ? parsedShapeIdx : 0;
    return {
      color: parts[0] || "#F97316",
      shapeIndex: shapeIdx % BOT_AVATAR_SHAPE_COUNT,
      isImage: false,
    };
  }
  return { color: rawColor, isImage: false };
}

/**
 * Rakazo never gives a new bot the heart body: it rerolls the bot's id until the organic family
 * is something else (core/src/bots/bot-look.ts `newBotLook`). Ids here are not ours to reroll, so
 * the identity is suffixed the same way instead; every other identity is drawn unchanged.
 */
export function newBotOrganicIdentity(identity: string): string {
  if (organicAvatarFamily(identity) !== ORGANIC_AVATAR_HEART_FAMILY) return identity;
  for (let index = 1; ; index++) {
    const candidate = `${identity}#${index}`;
    if (organicAvatarFamily(candidate) !== ORGANIC_AVATAR_HEART_FAMILY) return candidate;
  }
}
