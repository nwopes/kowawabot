import { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import { Layer } from "./Layer";
import type { SidebarMenuItem } from "./SidebarPopoverMenu";

/** What a phone's chat ⋯ keeps in its short menu; everything else is on the All options page. */
export const PHONE_ESSENTIAL_ITEMS = ["new-thread", "threads", "find", "clear-chat", "model"];

/** A phone's full page of the chat's options: every ⋯ item the short menu leaves out, as rows under their headings. A
 * row with a submenu (the threads) opens in place; a choice that keeps its menu open keeps this page open too. */
export function PhoneChatOptions({ title, items, onClose }: { title: string; items: SidebarMenuItem[]; onClose: () => void }) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  const choose = (item: SidebarMenuItem) => {
    if (item.disabled) return;
    if (item.submenu?.length) { setOpenKey(openKey === item.key ? null : item.key); return; }
    item.onSelect();
    if (!item.keepOpen) onClose();
  };
  const row = (item: SidebarMenuItem, nested = false) => (
    <button key={item.key} type="button" disabled={item.disabled} title={item.title} onClick={() => choose(item)}
      aria-expanded={item.submenu?.length ? openKey === item.key : undefined}
      aria-pressed={item.checked === undefined ? undefined : item.checked}
      className={cn("flex min-h-12 w-full items-center gap-3 px-4 text-left text-[16px] text-ink active:bg-menu-active disabled:opacity-40",
        nested && "pl-11 text-[15px]", item.active && "text-accent")}>
      {!nested && <span className="flex size-5 shrink-0 items-center justify-center text-ink-secondary" aria-hidden="true">{item.icon}</span>}
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.trailing}
      {item.value && <span className="shrink-0 text-[14px] text-ink-secondary">{item.value}</span>}
      {item.checked !== undefined && <Check size={18} aria-hidden="true" className={cn("shrink-0", item.checked ? "text-accent" : "opacity-0")} />}
      {item.submenu?.length ? <ChevronDown size={16} aria-hidden="true" className={cn("shrink-0 text-ink-secondary transition-transform", openKey === item.key && "rotate-180")} />
        : item.chevron ? <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-ink-secondary" /> : null}
    </button>
  );
  // Rows grouped where the menu draws a separator, each group on its own card.
  const groups: SidebarMenuItem[][] = [];
  for (const item of items) {
    if (!groups.length || item.separatorBefore || item.heading) groups.push([]);
    groups.at(-1)!.push(item);
  }
  return (
    <Layer modal>
      <div role="dialog" aria-modal="true" aria-label={title} data-testid="phone-chat-options"
        className="fixed inset-0 z-[60] flex flex-col bg-app pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <header className="flex h-14 shrink-0 items-center gap-2 px-2">
          <button type="button" onClick={onClose} aria-label={t("rail.back")} title={t("rail.back")}
            className="flex size-10 items-center justify-center rounded-full text-ink active:bg-menu-active"><ChevronLeft size={22} aria-hidden="true" /></button>
          <h2 className="min-w-0 flex-1 truncate text-[17px] font-semibold text-ink">{title}</h2>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
          {groups.map((group, index) => (
            <section key={group[0].key} className={cn(index > 0 && "mt-5")}>
              {group[0].heading && <h3 className="px-1 pb-1.5 text-[13px] font-medium text-ink-secondary">{group[0].heading}</h3>}
              <div className="overflow-hidden rounded-2xl bg-card divide-y divide-hairline/40">
                {group.map((item) => <div key={item.key}>{row(item)}{openKey === item.key && item.submenu?.map((sub) => row(sub, true))}</div>)}
              </div>
            </section>
          ))}
        </div>
      </div>
    </Layer>
  );
}
