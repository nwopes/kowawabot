// Ported from Rakazo (github.com/elie222/rakazo), Apache-2.0
// From packages/ui-web/src/bot-avatar.tsx: shipped mascot shapes (`#hex::shape_N`) and organic
// bodies seeded from the bot's identity, with cut-out bar eyes and working-state motion.
// The "rakazo" logo avatar set and the photo-avatar working ring are not ported.
import type { CSSProperties } from "react";
import { memo, useEffect, useMemo, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import {
  type AvatarEyes,
  avatarEyeRects,
  avatarIdentitySeed,
  botEyeTone,
  DEFAULT_BOT_AVATAR_COLOR,
  ORGANIC_AVATAR_EYES,
  ORGANIC_AVATAR_VIEWBOX,
  organicAvatarEyeTilt,
  organicAvatarPath,
  parseBotAvatar,
  resolvePersonaColorDef,
  SHIPPED_BOT_AVATAR_EYES,
  SHIPPED_BOT_AVATAR_VIEWBOX,
  shippedBotAvatarShapePath,
} from "@/lib/rakazo-avatar";
import { useAvatarMotionVisibility } from "./use-avatar-motion-visibility";
import "./rakazo-avatar.css";

export interface RakazoBotAvatarProps {
  /** `#hex`, `#hex::shape_N` or a palette id/name. */
  color: string;
  size?: number;
  /** Moves and glows like a Rakazo bot whose run is working. */
  working?: boolean;
  /** The bot's id; it picks the organic body and the motion. */
  identity?: string;
  label?: string;
  className?: string;
}

export const RakazoBotAvatar = memo(function RakazoBotAvatar({
  color,
  size = 36,
  working = false,
  identity = "",
  label,
  className,
}: RakazoBotAvatarProps) {
  const parsed = useMemo(() => parseBotAvatar(color), [color]);
  const effectiveId = identity || parsed.color || "agent";
  const colorDef = useMemo(
    () => resolvePersonaColorDef(effectiveId, parsed.color),
    [effectiveId, parsed.color],
  );

  if (parsed.isImage && parsed.imageUrl) {
    return (
      <span
        className={cn("relative block shrink-0 overflow-hidden rounded-full select-none", className)}
        style={{ width: size, height: size }}
      >
        <img src={parsed.imageUrl} alt={label ?? ""} className="h-full w-full object-cover" />
      </span>
    );
  }

  if (parsed.shapeIndex === undefined) {
    return (
      <OrganicAvatar
        color={colorDef.hex}
        identity={effectiveId}
        size={size}
        isWorking={working}
        label={label}
        className={className}
      />
    );
  }

  return (
    <MascotAvatar
      color={colorDef.hex}
      seed={avatarIdentitySeed(effectiveId)}
      body={shippedBotAvatarShapePath(parsed.shapeIndex)}
      viewBox={SHIPPED_BOT_AVATAR_VIEWBOX}
      eyes={SHIPPED_BOT_AVATAR_EYES}
      size={size}
      isWorking={working}
      label={label}
      className={cn("rakazo-shape-avatar", className)}
    />
  );
});

function OrganicAvatar({
  color,
  identity,
  className,
  ...props
}: {
  color: string;
  identity?: string;
  size: number;
  isWorking: boolean;
  label?: string;
  className?: string;
}) {
  const seed = avatarIdentitySeed(identity || color || DEFAULT_BOT_AVATAR_COLOR);
  const body = useMemo(() => organicAvatarPath(seed), [seed]);
  const morph = useMemo(() => organicAvatarPath(seed, 0.42), [seed]);
  return (
    <MascotAvatar
      {...props}
      color={color}
      seed={seed}
      body={body}
      morph={morph}
      viewBox={ORGANIC_AVATAR_VIEWBOX}
      eyes={ORGANIC_AVATAR_EYES}
      eyeTilt={organicAvatarEyeTilt(seed)}
      className={cn("rakazo-organic-avatar", className)}
    />
  );
}

/** A body with bar eyes that moves while its bot works; the seed picks the motion. */
function MascotAvatar({
  color,
  seed,
  body,
  morph,
  viewBox,
  eyes,
  eyeTilt = 0,
  size,
  isWorking,
  label,
  className,
}: {
  color: string;
  seed: number;
  body: string;
  morph?: string;
  viewBox: string;
  eyes: AvatarEyes;
  eyeTilt?: number;
  size: number;
  isWorking: boolean;
  label?: string;
  className?: string;
}) {
  const reducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    reducedMotionSnapshot,
    () => false,
  );
  const { ref, visible } = useAvatarMotionVisibility(!reducedMotion);
  useEffect(() => {
    if (visible) ref.current?.unpauseAnimations?.();
    else ref.current?.pauseAnimations?.();
  }, [ref, visible]);
  const duration = `${4.8 + (seed % 24) / 10}s`;
  const eyeOrigin = `${(eyes.leftCx + eyes.rightCx) / 2}px ${eyes.cy}px`;
  const unit = viewBoxWidth(viewBox) / viewBoxWidth(ORGANIC_AVATAR_VIEWBOX);
  const eyeClass = eyeFill(color);

  return (
    <svg
      ref={ref}
      viewBox={viewBox}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={cn("rakazo-mascot-avatar shrink-0 overflow-visible select-none", className)}
      data-working={isWorking}
      data-paused={!visible}
      data-shape-family={seed % 10}
      data-eye-pattern={seed % 4}
      // Inline size so a parent's icon sizing cannot shrink it.
      style={
        {
          width: size,
          height: size,
          flex: "none",
          "--rakazo-mascot-unit": `${unit}px`,
        } as CSSProperties
      }
    >
      {(["idle", "working"] as const).map((mode) => (
        <path
          key={mode}
          className={`rakazo-mascot-avatar-body rakazo-mascot-avatar-body-${mode}`}
          d={body}
          fill={color}
          style={
            {
              "--rakazo-mascot-path": `path("${body}")`,
              filter:
                mode === "working"
                  ? `drop-shadow(0 0 ${Math.round(size * 0.16 * unit)}px ${color})`
                  : "drop-shadow(0 calc(2 * var(--rakazo-mascot-unit)) calc(3 * var(--rakazo-mascot-unit)) rgba(0,0,0,.34))",
            } as CSSProperties
          }
        >
          {/* Only a working body morphs. A late <animate> joins the svg clock mid-loop. */}
          {morph && !reducedMotion && mode === "working" && isWorking ? (
            <animate
              attributeName="d"
              values={`${body};${morph};${body}`}
              dur={duration}
              repeatCount="indefinite"
            />
          ) : null}
        </path>
      ))}
      <g transform={`rotate(${eyeTilt})`}>
        {(["idle", "working"] as const).map((mode) => (
          <g
            key={mode}
            className={`rakazo-mascot-avatar-eyes rakazo-mascot-avatar-eyes-${mode} ${eyeClass}`}
            style={{ transformOrigin: eyeOrigin }}
          >
            <BarEyes eyes={eyes} />
          </g>
        ))}
      </g>
    </svg>
  );
}

function viewBoxWidth(viewBox: string): number {
  return Number(viewBox.split(" ")[2]);
}

function BarEyes({ eyes }: { eyes: AvatarEyes }) {
  return avatarEyeRects(eyes).map((rect) => <rect key={rect.x} {...rect} />);
}

/** Eyes are cut-outs in the page color unless the body is nearly white or black. */
function eyeFill(bodyHex: string): string {
  const tone = botEyeTone(bodyHex);
  if (tone === "dark") return "rakazo-mascot-eyes-dark";
  if (tone === "light") return "rakazo-mascot-eyes-light";
  return "rakazo-mascot-eyes-page";
}

const reducedMotionMedia = "(prefers-reduced-motion: reduce)";

function reducedMotionSnapshot(): boolean {
  return window.matchMedia(reducedMotionMedia).matches;
}

function subscribeToReducedMotion(onChange: () => void): () => void {
  const media = window.matchMedia(reducedMotionMedia);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
