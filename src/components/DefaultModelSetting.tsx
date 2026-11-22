import { useState } from "react";
import { api, useStore, type ModelSelection } from "@/state/store";
import { t } from "@/lib/i18n";
import { engineReady } from "./EngineLibrary";
import { Switch } from "./SettingsPrimitives";

const keyOf = (selection: ModelSelection | null | undefined) => selection?.instanceId && selection.model ? `${selection.instanceId}\u0000${selection.model}` : "";

/** Settings → AI: the model new bots start on (the server's saved defaultModelSelection), instead of whatever the
 * engine itself calls its default. With the switch on, saving also puts every existing bot on it, so a new chat with
 * any of them starts there too (a thread follows its bot's model). */
export function DefaultModelSetting() {
  const { state, dispatch } = useStore();
  const saved = state.config?.defaultModelSelection ?? null;
  const [choice, setChoice] = useState<string>(keyOf(saved));
  const [existing, setExisting] = useState(true);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | string>("idle");
  const engines = state.instances.filter((instance) => engineReady(instance) && instance.models.options.length > 0);
  if (!engines.length) return null;
  const save = async () => {
    const [instanceId, model] = choice ? choice.split("\u0000") : ["", ""];
    if (!instanceId || !model) return;
    const selection: ModelSelection = { instanceId, model };
    setStatus("saving");
    try {
      const config = await api("/api/config", { method: "PUT", body: JSON.stringify({ defaultModelSelection: selection }) });
      dispatch({ type: "configStatus", config } as Parameters<typeof dispatch>[0]);
      if (existing) for (const bot of state.bots) {
        if (bot.modelSelection?.instanceId !== selection.instanceId || bot.modelSelection.model !== selection.model) dispatch({ type: "setModel", botId: bot.id, selection });
      }
      setStatus("saved");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    }
  };
  return (
    <section data-default-model="" className="mx-4 rounded-2xl border border-hairline/50 bg-card p-4">
      <h2 className="text-[15px] font-semibold text-ink">{t("defaultModel.title")}</h2>
      <p className="mt-1 text-[13px] leading-relaxed text-ink-secondary">{t("defaultModel.line")}</p>
      <select aria-label={t("defaultModel.title")} value={choice} onChange={(event) => { setChoice(event.target.value); setStatus("idle"); }}
        className="mt-3 h-11 w-full rounded-xl border border-hairline bg-control px-3 text-[15px] text-ink">
        {!saved && <option value="">{t("defaultModel.auto")}</option>}
        {engines.map((instance) => (
          <optgroup key={instance.instanceId} label={instance.displayName ?? instance.instanceId}>
            {instance.models.options.map((option) => <option key={option.id} value={`${instance.instanceId}\u0000${option.id}`}>{option.label || option.id}</option>)}
          </optgroup>
        ))}
      </select>
      <label className="mt-3 flex items-center justify-between gap-3 text-[14px] text-ink">
        {t("defaultModel.existing")}
        <Switch checked={existing} onClick={() => setExisting(!existing)} aria-label={t("defaultModel.existing")} />
      </label>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" onClick={() => void save()} disabled={status === "saving" || !choice || (choice === keyOf(saved) && !existing)}
          className="h-10 rounded-full bg-accent px-5 text-[14px] font-medium text-accent-ink disabled:opacity-40">{t("common.save")}</button>
        {status === "saved" ? <span role="status" className="text-[13px] text-success">{t("defaultModel.saved")}</span>
          : status !== "idle" && status !== "saving" ? <span role="alert" className="text-[13px] text-danger">{status}</span> : null}
      </div>
    </section>
  );
}
