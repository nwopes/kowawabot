// Kowawa: the Android app is a WebView that opens this server's pages. Its user agent carries "KowawaApp" (set in the
// app's Capacitor config), and its own connect page lives at https://localhost/.
export function inKowawaApp(): boolean {
  return typeof navigator !== "undefined" && /\bKowawaApp\b/.test(navigator.userAgent ?? "");
}

/** A touch-only device (a phone): focusing a text field there opens the keyboard over half the screen. */
export function touchOnly(): boolean {
  return typeof matchMedia === "function" && matchMedia("(hover: none) and (pointer: coarse)").matches;
}

/** The app's own page for typing a different server address. */
export const KOWAWA_APP_CHANGE_SERVER = "https://localhost/index.html?change=1";

const shown = (element: Element) => element.getClientRects().length > 0;
const listButton = () => document.querySelector<HTMLElement>('button[aria-label="Open bot list"]');
const listShown = () => listButton()?.getAttribute("aria-expanded") === "true";

/** The Android back button, asked by the app shell (MainActivity). True when this page did something with it: closed
 * the top menu, sheet, dialog or side panel, or went from a chat back to the bot list. False lets the shell leave the app. */
export function handleAppBack(): boolean {
  const onList = listShown();
  const layers = [...document.querySelectorAll<HTMLElement>(
    '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [data-look="popover"], [data-radix-popper-content-wrapper]',
  )].filter(shown);
  const top = layers.at(-1);
  if (top) {
    // A page inside a sheet (a Settings page) steps back to the sheet's list before the sheet closes.
    const stepBack = [...top.querySelectorAll<HTMLElement>('button[data-settings-back], button[aria-label="Back"], button[aria-label^="Back to"]')].find(shown);
    if (stepBack) { stepBack.click(); return true; }
    const close = [...top.querySelectorAll<HTMLElement>('button[aria-label^="Close"], button[aria-label="Cancel"], button[data-close]')].find(shown);
    if (close) { close.click(); return true; }
    const target = top.contains(document.activeElement) ? document.activeElement! : top;
    const escape = { key: "Escape", code: "Escape", keyCode: 27, which: 27, bubbles: true, cancelable: true };
    target.dispatchEvent(new KeyboardEvent("keydown", escape));
    target.dispatchEvent(new KeyboardEvent("keyup", escape));
    // The bot list also listens for Escape and would close with its menu: put it back.
    if (onList) setTimeout(() => { if (!listShown()) listButton()?.click(); }, 60);
    return true;
  }
  // Things that are open without being a layer: the find bar, a message being edited, a search with text in it.
  const quick = [...document.querySelectorAll<HTMLElement>("[data-back-close]")].filter(shown).at(-1);
  if (quick) { quick.click(); return true; }
  // Full-screen panels (Inspector, Activity, the bot's screen, the find bar) are not dialogs but have a Close button.
  if (!onList) {
    const panelClose = [...document.querySelectorAll<HTMLElement>('button[aria-label^="Close"]')].filter(shown).at(-1);
    if (panelClose) { panelClose.click(); return true; }
    const toList = listButton();
    if (toList && shown(toList)) { toList.click(); return true; }
  }
  return false;
}

export function installAppBack(): void {
  if (typeof window === "undefined" || !inKowawaApp()) return;
  (window as unknown as { __kowawaBack?: () => boolean }).__kowawaBack = handleAppBack;
}
