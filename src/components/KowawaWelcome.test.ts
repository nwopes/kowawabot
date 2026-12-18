import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { t } from "@/lib/i18n";
import { StoreProvider, type Bot } from "@/state/store";
import { draftOf, KowawaWelcomeCard, kowawaWelcomeDue, welcomeName, welcomePatch } from "./KowawaWelcome";

const kowawa = { id: "kowawa", threadId: "t1", name: "Kowawa", title: "", description: "", notifications: true, color: "chrome", mascotBody: null,
  avatarUrl: null, unread: false, modelSelection: { instanceId: "claude", model: "sonnet" }, createdAt: 1, defaultBot: {} } as unknown as Bot;

describe("Kowawa's first-launch welcome", () => {
  it("shows once, after onboarding and its tour, and never again after either choice", () => {
    const due = (bot: Pick<Bot, "welcomed" | "hidden"> | undefined, more: Partial<Parameters<typeof kowawaWelcomeDue>[0]> = {}) =>
      kowawaWelcomeDue({ bot, onboardingDue: false, welcomeOpen: false, tourOpen: false, ...more });
    expect(due({})).toBe(true);
    expect(due({ welcomed: true })).toBe(false);
    expect(due({}, { onboardingDue: true })).toBe(false);
    expect(due({}, { welcomeOpen: true })).toBe(false);
    expect(due({}, { tourOpen: true })).toBe(false);
    expect(due(undefined)).toBe(false);
    expect(due({ hidden: true })).toBe(false);
  });

  it("Add saves the person's changes, pins Kowawa and keeps it in the sidebar", () => {
    expect(welcomePatch(kowawa, { ...draftOf(kowawa), name: " Jarvis ", color: "blue", mascotBody: "blob" }, true))
      .toEqual({ name: "Jarvis", color: "blue", mascotBody: "blob", welcomed: true, sidebarHidden: false, pinned: true });
  });

  it("Add with the panel never opened keeps the chrome-steel defaults", () => {
    expect(welcomePatch(kowawa, draftOf(kowawa), true)).toEqual({ welcomed: true, sidebarHidden: false, pinned: true });
  });

  it("Not now turns Show Kowawa in the sidebar off, keeping what was changed, and nothing unchanged is sent", () => {
    expect(welcomePatch(kowawa, draftOf(kowawa), false)).toEqual({ welcomed: true, sidebarHidden: true });
    expect(welcomePatch(kowawa, { ...draftOf(kowawa), mascotBody: "star" }, false)).toEqual({ mascotBody: "star", welcomed: true, sidebarHidden: true });
  });

  it("saves an empty name as Kowawa and caps a long one at the bot-name limit", () => {
    const jarvis = { ...kowawa, name: "Jarvis" };
    expect(welcomePatch(jarvis, { ...draftOf(jarvis), name: "   " }, true).name).toBe("Kowawa");
    expect(welcomeName("x".repeat(300))).toHaveLength(100);
    expect(welcomeName("  Ada ")).toBe("Ada");
  });

  it("saves an uploaded picture as the bot's own edit screen would, and a colour picked after it goes back to the shape", () => {
    const uploaded = { ...draftOf(kowawa), avatarUrl: "/api/attachments/abc.png", avatarCrop: "circle" as const };
    expect(welcomePatch(kowawa, uploaded, true)).toEqual({ avatarUrl: "/api/attachments/abc.png", avatarCrop: "circle", welcomed: true, sidebarHidden: false, pinned: true });
    expect(welcomePatch(kowawa, { ...uploaded, color: "blue", avatarCrop: "mascot" }, true))
      .toEqual({ avatarUrl: "/api/attachments/abc.png", color: "blue", welcomed: true, sidebarHidden: false, pinned: true });
    const pictured = { ...kowawa, avatarUrl: "/api/attachments/abc.png", avatarCrop: "circle" } as Bot;
    expect(welcomePatch(pictured, { ...draftOf(pictured), avatarUrl: null, avatarCrop: "mascot" }, true))
      .toEqual({ avatarUrl: null, avatarCrop: "mascot", welcomed: true, sidebarHidden: false, pinned: true });
  });

  it("opens on Kowawa's picture alone: the customise panel stays closed until the picture is clicked", () => {
    const html = renderToStaticMarkup(createElement(StoreProvider, null, createElement(KowawaWelcomeCard, { bot: kowawa, onClose: () => {} })));
    expect(html).toContain(`aria-label="${t("kowawaWelcome.customize", { name: "Kowawa" })}"`);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('data-kowawa-welcome-panel="closed"');
    expect(html).toMatch(/data-kowawa-welcome-panel="closed"[^>]*|inert=""[^>]*data-kowawa-welcome-panel="closed"/);
    expect(html).toContain(t("kowawaWelcome.title", { name: "Kowawa" }));
    expect(html).toContain(t("kowawaWelcome.add", { name: "Kowawa" }));
  });
});
