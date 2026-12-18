// Kowawa bot avatar parsing and identity helpers.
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

export interface ParsedKowawaAvatar {
  color: string;
  shapeIndex?: number;
  isImage: boolean;
  imageUrl?: string;
}

/** A stored avatar value: `#hex`, `#hex::shape_N` (a shipped mascot) or a data: image. */
export function parseBotAvatar(rawColor: string): ParsedKowawaAvatar {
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
 * New bots avoid the heart body by suffixing the identity until the organic family
 * is another shape; every other identity is drawn unchanged.
 */
export function newBotOrganicIdentity(identity: string): string {
  if (organicAvatarFamily(identity) !== ORGANIC_AVATAR_HEART_FAMILY) return identity;
  for (let index = 1; ; index++) {
    const candidate = `${identity}#${index}`;
    if (organicAvatarFamily(candidate) !== ORGANIC_AVATAR_HEART_FAMILY) return candidate;
  }
}
