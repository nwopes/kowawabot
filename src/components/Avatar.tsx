import {
  forwardRef,
  memo,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";
import { avatarMarks, type AvatarKind } from "@/lib/avatar-marks";
import { CHROME_EYES, CHROME_GRADIENT, KOWAWA_COLORS, RAKAZO_AVATAR_COLOR, type KowawaColor, type KowawaMotion, type KowawaState } from "@/lib/mascot";
import { CursorAvatar, type CursorAvatarHandle } from "./CursorAvatar";
import { ACTIVE_STATES } from "./mascot-motion";
import { avatarCropRadius, botAvatarProfile, clampAvatarFocus, clampAvatarZoom, mascotFaceInk, type BotAvatarCrop, type MascotFaceColor } from "../../shared/bot-avatar";
import { MASCOT_BODIES, botMascotBody } from "../../shared/mascot-bodies";
import { isCarvedBody, type BotBodyId } from "../../shared/bot-body";
import { useFestivalDress, wornBody } from "@/lib/festival-dress";
import { t } from "@/lib/i18n";
import { CarvedAvatar } from "./CarvedAvatar";
import { steelBodyImage } from "@/lib/steel-body";
import { newBotOrganicIdentity, organicAvatarFamily } from "@/lib/rakazo-avatar";
import { MASCOT_BODY_IDS } from "../../shared/mascot-bodies";
import { RakazoBotAvatar } from "./rakazo/RakazoBotAvatar";

/** Bots (and every KowawaAvatar) wear Rakazo's flat mascots; false brings back the cursor mascot. */
const USE_RAKAZO_AVATARS = true;
/** Pickers read this: Rakazo mascots have one face, so expression, eye colour and costume choices are not offered. */
export const RAKAZO_AVATARS = USE_RAKAZO_AVATARS;

// Rakazo draws ten organic body families; 2 and 8 are the same round blob, so nine look different. Each pickable body
// gets its own family, in order, and the pickers offer only the first nine.
const BODY_FAMILIES = [0, 1, 2, 3, 4, 5, 6, 7, 9, 8];
export const RAKAZO_BODY_CHOICES = 9;
const bodyIdentities = new Map<string, string>();
/** An identity whose Rakazo body is the one this body id stands for. */
export function rakazoBodyIdentity(bodyId: string): string {
  let identity = bodyIdentities.get(bodyId);
  if (identity) return identity;
  const index = (MASCOT_BODY_IDS as readonly string[]).indexOf(bodyId);
  identity = `body:${bodyId}`;
  if (index >= 0) {
    const family = BODY_FAMILIES[index % BODY_FAMILIES.length];
    for (let n = 0; n < 500; n++) {
      if (organicAvatarFamily(`body:${n}`) === family) { identity = `body:${n}`; break; }
    }
  }
  bodyIdentities.set(bodyId, identity);
  return identity;
}

export const EYE_SCALE = 1.12;
export const MOUTH_WEIGHT = 11;

const POINTER_GAZE = { forward: 1, authored: 0.25 };

interface MotionFaces
  extends Partial<
    Record<Exclude<KowawaMotion, "none">, { state?: KowawaState; blink?: boolean; spin?: number }>
  > {}

const MOTION_FACE: MotionFaces = {
  arrive: { state: "spawning", spin: 900 },
  switch: { state: "waking", spin: 620 },
  customize: { state: "proud", blink: true },
  alert: { state: "alerting" },
  thinking: { state: "thinking" },
  working: { state: "working" },
  launch: { state: "loading" },
  success: { state: "happy", blink: true },
  celebrate: { state: "celebrate", spin: 700 },
  blink: { blink: true },
  surprise: { state: "surprised", blink: true },
  failure: { state: "sad" },
};

const MOTION_FACE_MS = 1400;

function mix(hex: string, toward: string, t: number): string {
  const a = Number.parseInt(hex.slice(1), 16);
  const b = Number.parseInt(toward.slice(1), 16);
  const channel = (shift: number) => {
    const va = (a >> shift) & 0xff;
    const vb = (b >> shift) & 0xff;
    return Math.round(va + (vb - va) * t);
  };
  return `#${[channel(16), channel(8), channel(0)]
    .map((part) => part.toString(16).padStart(2, "0"))
    .join("")}`;
}

// Flat fill: one colour across the whole body, like Rakazo's mascots (no glossy 3D gradient).
const FLAT_LOOK = true;
/** Rakazo cuts the eyes out in the page colour. */
const FLAT_EYES = "#0a0a0a";

const gradientFor = (color: KowawaColor): [string, string, string] => {
  if (color === "chrome" && !FLAT_LOOK) return CHROME_GRADIENT;
  const fill = KOWAWA_COLORS[color] ?? KOWAWA_COLORS.green;
  if (FLAT_LOOK) return [fill, fill, fill];
  return [mix(fill, "#ffffff", 0.55), fill, mix(fill, "#000000", 0.42)];
};

const roomGradients = new Map<KowawaColor, [string, string, string]>();

/** One array per colour, so a memoised mascot drawn with it does not draw again. */
export function roomAvatarGradient(color: KowawaColor): [string, string, string] {
  let gradient = roomGradients.get(color);
  if (!gradient) {
    const fill = `var(--identity-${color})`;
    roomGradients.set(color, (gradient = FLAT_LOOK ? [fill, fill, fill] : [`color-mix(in srgb, ${fill} 82%, #ffffff)`, fill, `color-mix(in srgb, ${fill} 82%, #000000)`]));
  }
  return gradient;
}

export type KowawaAvatarHandle = CursorAvatarHandle;

export type KowawaAvatarProps = {
  color: KowawaColor;
  state?: KowawaState;
  expression?: number;
  size?: number;
  label?: string;
  motion?: KowawaMotion;
  motionKey?: number;
  turn?: number;
  gaze?: { x?: number; y?: number };
  spring?: number;
  eyeScale?: number;
  showMouth?: boolean;
  mouthStroke?: number;
  forward?: boolean;
  lookAround?: number;
  trackPointer?: boolean;
  /** Left out, the mascot moves only while its state is an activity or a beat plays; at rest it holds still until the pointer comes near. */
  animated?: boolean;
  bodyId?: BotBodyId;
  gradient?: [string, string, string];
  faceColor?: MascotFaceColor | null;
  /** Whose face this is; a decorative mascot has none. */
  kind?: AvatarKind;
  /** Stable identity (a bot's id) that picks the Rakazo body; left out, the colour picks it, as in Rakazo. */
  identity?: string;
};

function KowawaAvatarComponent(props: KowawaAvatarProps, ref: React.Ref<KowawaAvatarHandle>) {
  const { bodyId, color, size, state, motion, motionKey, gaze, trackPointer, animated, label, kind } = props;
  if (USE_RAKAZO_AVATARS) return <RakazoKowawaAvatar ref={ref} {...props} />;
  if (isCarvedBody(bodyId)) {
    return (
      <CarvedAvatar
        ref={ref}
        body={bodyId}
        color={color}
        faceColor={props.faceColor}
        size={size}
        state={state}
        motion={motion}
        motionKey={motionKey}
        gaze={gaze}
        trackPointer={trackPointer}
        animated={animated}
        label={label}
        kind={kind}
      />
    );
  }
  return <GradientAvatar ref={ref} {...props} />;
}

function GradientAvatarComponent(
  {
    color,
    state = "idle",
    expression,
    size = 44,
    label,
    motion = "none",
    motionKey = 0,
    turn,
    gaze,
    spring,
    eyeScale,
    showMouth,
    mouthStroke,
    forward = true,
    lookAround,
    trackPointer = true,
    animated,
    bodyId,
    gradient,
    faceColor,
    kind,
  }: KowawaAvatarProps,
  ref: React.Ref<KowawaAvatarHandle>,
) {
  const silhouette = MASCOT_BODIES[botMascotBody(bodyId)];
  const chrome = color === "chrome" && !FLAT_LOOK;
  const faceInk = mascotFaceInk(faceColor) ?? (FLAT_LOOK ? FLAT_EYES : null);
  const inner = useRef<CursorAvatarHandle>(null);
  useImperativeHandle(ref, () => ({
    blink: () => inner.current?.blink(),
    spin: (durationMs?: number) => inner.current?.spin(durationMs),
    setExpression: (index: number) => inner.current?.setExpression(index),
  }));

  const [motionState, setMotionState] = useState<KowawaState | null>(null);
  useEffect(() => {
    if (motion === "none" || animated === false) return;
    const beat = MOTION_FACE[motion];
    if (!beat) return;
    if (beat.blink) inner.current?.blink();
    if (beat.spin) inner.current?.spin(beat.spin);
    if (!beat.state) return;
    setMotionState(beat.state);
    const timer = setTimeout(() => setMotionState(null), MOTION_FACE_MS);
    return () => clearTimeout(timer);
  }, [motion, motionKey, animated]);

  const live = animated ?? (ACTIVE_STATES.has(state) || motionState !== null);
  return (
    <span
      {...avatarMarks(kind, "mascot")}
      className="inline-flex shrink-0"
    >
      <CursorAvatar
        ref={inner}
        state={motionState ?? state}
        expression={expression}
        size={size}
        silhouette={silhouette}
        gradient={gradient ?? gradientFor(color)}
        picture={chrome && !faceInk ? steelBodyImage(silhouette.id, size, globalThis.devicePixelRatio ?? 1) : null}
        eyeColor={faceInk ?? (chrome ? CHROME_EYES : undefined)}
        title={label ?? null}
        lookAround={lookAround ?? (forward ? 0 : 1)}
        gaze={gaze}
        turn={turn}
        spring={spring}
        eyeScale={eyeScale}
        showMouth={showMouth}
        mouthStroke={mouthStroke}
        resting={!live}
        pointerGaze={trackPointer ? (forward ? POINTER_GAZE.forward : POINTER_GAZE.authored) : 0}
      />
    </span>
  );
}

const GradientAvatar = forwardRef(GradientAvatarComponent);

function RakazoKowawaAvatarComponent(
  { color, state = "idle", size = 44, label, animated, kind, identity, bodyId }: KowawaAvatarProps,
  ref: React.Ref<KowawaAvatarHandle>,
) {
  // Rakazo mascots have no blink, spin or expression beats; the handle stays so callers keep working.
  useImperativeHandle(ref, () => ({ blink: () => {}, spin: () => {}, setExpression: () => {} }));
  const hex = RAKAZO_AVATAR_COLOR[color] ?? RAKAZO_AVATAR_COLOR.chrome;
  // Rakazo moves a mascot only while its bot works: an explicit `animated`, else an activity state.
  const working = animated ?? ACTIVE_STATES.has(state);
  return (
    <span {...avatarMarks(kind, "mascot")} className="inline-flex shrink-0">
      <RakazoBotAvatar
        color={hex}
        identity={identity?.startsWith("body:") ? identity : identity ? newBotOrganicIdentity(identity) : bodyId ? rakazoBodyIdentity(bodyId) : newBotOrganicIdentity(hex)}
        size={size}
        working={working}
        label={label}
      />
    </span>
  );
}

const RakazoKowawaAvatar = forwardRef(RakazoKowawaAvatarComponent);

export const KowawaAvatar = memo(forwardRef(KowawaAvatarComponent));

export type BotAvatarProps = Omit<KowawaAvatarProps, "color" | "gradient"> & {
  readable?: boolean;
  bot: {
    /** Seeds the Rakazo body, so each bot keeps its shape. */
    id?: string;
    name?: string;
    color: KowawaColor;
    avatarUrl?: string | null;
    avatarCrop?: BotAvatarCrop;
    avatarZoom?: number;
    avatarFocusX?: number;
    avatarFocusY?: number;
    mascotBody?: BotBodyId | null;
    mascotFaceColor?: MascotFaceColor | null;
  };
};

export type BotAvatarOutcome = "flatImage" | "gradientMascot";

/** Mirrored name for name by resolveBotAvatarOutcome in ios/Sources/CompanionCore/BotAvatarRendering.swift. */
export function resolveBotAvatarOutcome(params: {
  avatarCrop: BotAvatarCrop;
  hasUrl: boolean;
  imageFailed: boolean;
}): BotAvatarOutcome {
  const { avatarCrop, hasUrl, imageFailed } = params;
  if (!hasUrl) return "gradientMascot";
  if (avatarCrop === "mascot") return "gradientMascot";
  if (imageFailed) return "gradientMascot";
  return "flatImage";
}

export function BotAvatar({ bot, size = 44, label, readable = false, ...mascotProps }: BotAvatarProps) {
  const profile = botAvatarProfile(bot);
  const festival = useFestivalDress();
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => setImageFailed(false), [profile.avatarUrl]);

  const outcome = resolveBotAvatarOutcome({
    avatarCrop: profile.avatarCrop,
    hasUrl: Boolean(profile.avatarUrl),
    imageFailed,
  });

  if (outcome !== "flatImage") {
    return (
      <KowawaAvatar
        bodyId={wornBody(bot.mascotBody, bot.color, festival)}
        {...mascotProps}
        color={bot.color}
        faceColor={bot.mascotFaceColor}
        gradient={readable ? roomAvatarGradient(bot.color) : undefined}
        size={size}
        label={label ?? bot.name}
        kind="bot"
        // A body the person picked decides the shape; until then each bot keeps the one its id gives it.
        identity={bot.mascotBody ? rakazoBodyIdentity(bot.mascotBody) : bot.id ?? bot.name}
      />
    );
  }

  const radius = avatarCropRadius(profile.avatarCrop);
  const zoom = clampAvatarZoom(bot.avatarZoom ?? 1);
  const focusX = clampAvatarFocus(bot.avatarFocusX ?? 0.5);
  const focusY = clampAvatarFocus(bot.avatarFocusY ?? 0.5);
  const origin = `${focusX * 100}% ${focusY * 100}%`;
  return (
    <span
      {...avatarMarks("bot", "picture")}
      className="relative block shrink-0 overflow-hidden bg-raised"
      style={{ width: size, height: size, borderRadius: radius }}
    >
      <img
        src={profile.avatarUrl}
        alt={label ?? (bot.name ? t("avatar.alt", { name: bot.name }) : t("avatar.altFallback"))}
        width={size}
        height={size}
        draggable={false}
        onError={() => setImageFailed(true)}
        className="block size-full max-w-none object-cover"
        style={{
          width: size,
          height: size,
          objectPosition: origin,
          transform: zoom === 1 ? undefined : `scale(${zoom})`,
          transformOrigin: origin,
        }}
      />
    </span>
  );
}

export function InitialsAvatar({
  initials,
  avatarUrl,
  size = 32,
  fallback,
  fontSize,
  className,
}: {
  initials: string;
  avatarUrl?: string;
  size?: number;
  className?: string;
  /** drawn instead of the initials, for a person with no name or email to take them from */
  fallback?: ReactNode;
  fontSize?: number;
}) {
  // A picture that is gone (a restored backup carries the address, not the file) falls back to the initials.
  const [failed, setFailed] = useState<string | null>(null);
  if (avatarUrl && failed !== avatarUrl) {
    return <img {...avatarMarks("person", "picture")} src={avatarUrl} alt="" onError={() => setFailed(avatarUrl)} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />;
  }
  return (
    <div
      {...avatarMarks("person", "initials")}
      className={cn("flex shrink-0 items-center justify-center rounded-full bg-raised text-ink-secondary font-medium", className)}
      style={{ width: size, height: size, fontSize: fontSize ?? size * 0.38 }}
    >
      {fallback ?? initials}
    </div>
  );
}
