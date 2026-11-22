// Ported from Rakazo (github.com/elie222/rakazo), Apache-2.0
// From packages/ui-web/src/group-avatar.tsx. Members are drawn by the caller, so photo avatars
// and the bot's own colour mapping stay with the host app.
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface RakazoGroupAvatarProps<T> {
  members: readonly T[];
  memberKey: (member: T, index: number) => string | number;
  renderMember: (member: T, size: number) => ReactNode;
  size?: number;
  className?: string;
}

/** Two members sit on a diagonal, three in a triangle; more show two and a count. */
export function RakazoGroupAvatar<T>({
  members,
  memberKey,
  renderMember,
  size = 38,
  className,
}: RakazoGroupAvatarProps<T>) {
  const pair = members.length === 2;
  const miniSize = Math.round(size * (pair ? 0.65 : 0.54));
  const positions: CSSProperties[] = pair
    ? [
        { top: 0, left: 0 },
        { right: 0, bottom: 0 },
      ]
    : [
        { top: 0, left: (size - miniSize) / 2 },
        { bottom: 0, left: 0 },
        { right: 0, bottom: 0 },
      ];
  const visibleMembers = members.slice(0, pair || members.length === 3 ? members.length : 2);

  return (
    <div
      className={cn("rakazo-group-avatar relative rounded-full select-none", className)}
      style={{ width: size, height: size, flex: "none" }}
    >
      {visibleMembers.map((member, index) => (
        <div
          key={memberKey(member, index)}
          className="absolute flex"
          style={{
            ...positions[index],
            zIndex: index + 1,
            filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.6))",
          }}
        >
          {renderMember(member, miniSize)}
        </div>
      ))}
      {members.length > 3 ? (
        <div
          aria-hidden="true"
          className="absolute right-0 bottom-0 z-[3] flex items-center justify-center rounded-full border border-hairline bg-raised text-[10px] font-semibold text-ink-secondary shadow-md"
          style={{ width: miniSize, height: miniSize }}
        >
          {`+${members.length - 2}`}
        </div>
      ) : null}
    </div>
  );
}
