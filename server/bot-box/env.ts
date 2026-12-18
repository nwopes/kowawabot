// The environment a boxed process gets: an allow-list, never the server's whole environment. The drivers already strip
// the workspace credentials and every KOWAWA_CLOUD_ setting before a spawn (server/config.ts stripWorkspaceCredentialEnv);
// this is the second gate, applied at the box boundary, so a name a driver forgot never reaches a bot's shell.

/** Names a bot's engine, its tools and the proxies Kowawa starts inside the box may read. */
export const BOX_ENV_NAMES: ReadonlySet<string> = new Set([
  "PATH", "HOME", "USER", "LOGNAME", "SHELL", "HOSTNAME", "PWD",
  "LANG", "LANGUAGE", "TZ", "TERM", "COLORTERM", "TMPDIR", "NO_COLOR", "FORCE_COLOR", "CI", "DEBUG",
  "NODE_ENV", "NODE_OPTIONS", "NODE_EXTRA_CA_CERTS", "NODE_USE_ENV_PROXY", "SSL_CERT_FILE", "SSL_CERT_DIR", "CURL_CA_BUNDLE",
  "HTTP_PROXY", "HTTPS_PROXY", "NO_PROXY", "ALL_PROXY", "http_proxy", "https_proxy", "no_proxy", "all_proxy",
  "XDG_CONFIG_HOME", "XDG_DATA_HOME", "XDG_CACHE_HOME", "XDG_RUNTIME_DIR", "DISPLAY", "WAYLAND_DISPLAY",
  "AGENT_BROWSER_EXECUTABLE_PATH", "BROWSER", "BASH_MAX_TIMEOUT_MS", "ELECTRON_RUN_AS_NODE", "PYTHONUNBUFFERED", "PYTHONDONTWRITEBYTECODE",
  "GIT_AUTHOR_NAME", "GIT_AUTHOR_EMAIL", "GIT_COMMITTER_NAME", "GIT_COMMITTER_EMAIL",
]);

/** Kowawa's own variables a boxed process reads: what the harness sets for a bot's engine, its hooks and the MCP
 * proxies it starts. Security: no other `KOWAWA_` name passes, whatever the operator set on the server (an SMTP URL, a
 * token); env.test.ts lists every `KOWAWA_` name the server knows, so a new one needs a decision. */
export const BOX_ENV_KOWAWA_NAMES: ReadonlySet<string> = new Set([
  "KOWAWA_HARNESS_URL", "KOWAWA_BOT_ID", "KOWAWA_THREAD_ID", "KOWAWA_COMMS_TOKEN", "KOWAWA_EXTERNAL_RUNTIME",
  "KOWAWA_CHIEF_OF_STAFF", "KOWAWA_KOWAWA", "KOWAWA_SKILL_AUTHORING_ENABLED", "KOWAWA_MEMORY_ENABLED", "KOWAWA_SHARED_COMPUTERS_ENABLED",
  "KOWAWA_VOICE_NOTES", "KOWAWA_X_RESEARCH", "KOWAWA_RESEARCH", "KOWAWA_TEAM_PEOPLE", "KOWAWA_COMPUTER_SELECTION", "KOWAWA_ROOM",
  "KOWAWA_IMAGE_GENERATION", "KOWAWA_MEETINGS", "KOWAWA_APP_HOSTING", "KOWAWA_TOOLS_OFF", "KOWAWA_LOCAL_VM", "KOWAWA_AGENTS_TOOL_BRIDGE", "KOWAWA_AGENTS_DEFER_TOOLS", "KOWAWA_TOOL_LIMIT", "KOWAWA_TOOL_SCHEMA_PROFILE",
  "KOWAWA_MCP_CONFIG", "KOWAWA_MCP_RESTART", "KOWAWA_MCP_RESULT_BUDGET",
  "KOWAWA_HOOK_URL", "KOWAWA_HOOK_TOKEN_FILE", "KOWAWA_HOOK_TIMEOUT_MS", "KOWAWA_PERMISSION_TOOL_SCOPE",
  "KOWAWA_CONNECTOR_UPSTREAM_URL", "KOWAWA_CONNECTOR_UPSTREAM_HEADERS", "KOWAWA_CONNECTOR_TOKEN", "KOWAWA_CONNECTOR_ALLOWED_TOOLS",
  "KOWAWA_CONNECTOR_SERVICE_SLUGS", "KOWAWA_CONNECTOR_APP_TOOLS", "KOWAWA_CONNECTOR_APP_TOOL_NAMES",
  "KOWAWA_GATE_NAME", "KOWAWA_GATE_UPSTREAM", "KOWAWA_GATE_BUDGET", "KOWAWA_GATE_SPILL_DIR", "KOWAWA_GATE_SPILL_HINT", "KOWAWA_GATE_TOOL_SCOPE",
  "KOWAWA_GATE_DIRECTORY", "KOWAWA_GATE_APPS", "KOWAWA_REMOTE_MCP_SERVER", "KOWAWA_REMOTE_MCP_DIRECTORY", "KOWAWA_REMOTE_MCP_APPS",
  "KOWAWA_CONTROL_URL", "KOWAWA_CONTROL_TOKEN", "KOWAWA_COMPUTER_JOURNAL", "KOWAWA_CUA_ARGS", "KOWAWA_CUA_COMMAND", "KOWAWA_CUA_PLATFORM", "KOWAWA_HOST_FILES",
  "KOWAWA_PHONE_TOKEN", "KOWAWA_ADB_PATH", "KOWAWA_RESOURCES_PATH", "KOWAWA_CODEX_AUTH_SOCKET", "KOWAWA_CODEX_AUTH_SECRET",
  "KOWAWA_COPILOT_MCP_CONFIG", "KOWAWA_BROWSER_PROFILE", "KOWAWA_BOX_PROBE", "KOWAWA_EXTRA_PATH", "KOWAWA_TEST_SEALED_PATH",
  "KOWAWA_CODEX_API_KEY", "KOWAWA_CHATGPT_TOKEN", "KOWAWA_COMPANY_API_KEY", "KOWAWA_TRIAL_CREDIT_KEY",
]);
/** Families of the same, one variable per server or kind: a harness MCP server's token, a gated or remote server's config, or engine-scoped keys. */
export const BOX_ENV_KOWAWA_PREFIXES: readonly string[] = [
  "KOWAWA_MCP_TOKEN_", "KOWAWA_GATE_CONFIG_", "KOWAWA_REMOTE_MCP_CONFIG_",
  "KOWAWA_CODEX_", "KOWAWA_LOCAL_", "KOWAWA_QWEN_",
];

/** Prefixes of the engines' own settings and keys (T0b replaces the keys with per-turn broker tokens). */
export const BOX_ENV_PREFIXES: readonly string[] = [
  "LC_", "NPM_CONFIG_", "npm_config_",
  "ANTHROPIC_", "CLAUDE_", "CODEX_", "OPENAI_", "OPENCODE_", "OPENROUTER_", "GEMINI_", "GOOGLE_", "GROK_", "XAI_",
  "MISTRAL_", "CEREBRAS_", "GROQ_", "GREENFERENCE_", "MODELGO_", "META_", "MINIMAX_", "KIMI_", "MOONSHOT_", "CURSOR_", "FACTORY_", "CLINE_", "HERMES_",
  "MUSE_", "PI_", "DWEB_", "UNSLOTH_", "FAKE_CLAUDE_", "MCP_", "ANTIGRAVITY_", "AGY_",
];

/** Never, whatever the allow-list says: the control plane's settings and secrets, and the server's own placement. The
 * CLI's session token and server address (server/headless/client.ts) too: nothing in a box reads them, and one an
 * operator set on the server would otherwise pass under the engines' KOWAWA_ prefix. */
export const BOX_ENV_NEVER: ReadonlySet<string> = new Set([
  "KOWAWA_LICENSE_KEY", "KOWAWA_INSTALLATION_CREDENTIAL", "KOWAWA_LOOPBACK_TRUST", "KOWAWA_CLOUD_SECRETS_FD",
  "KOWAWA_DATA_DIR", "KOWAWA_STATIC_DIR", "KOWAWA_DUCKDB_DIR", "KOWAWA_PORT", "KOWAWA_WEBHOOK_PORT",
  "KOWAWA_TOKEN", "KOWAWA_URL",
]);
export const BOX_ENV_NEVER_PREFIXES: readonly string[] = ["KOWAWA_CLOUD_"];

/** `allow` is what one spawn vouches for: the keys the person saved for its engine, under whatever name that engine reads
 * (NANO_GPT_API_KEY, OPENCODE_API_KEY). Security: it lifts the allow-list and `deny` for that process only, and never for
 * a name of Kowawa's own (`KOWAWA_`) or one on the never-list. */
export function boxEnvironmentAllows(name: string, deny: ReadonlySet<string> = new Set(), allow: ReadonlySet<string> = new Set()): boolean {
  if (BOX_ENV_NEVER.has(name) || BOX_ENV_NEVER_PREFIXES.some((prefix) => name.startsWith(prefix))) return false;
  if (allow.has(name) && !name.startsWith("KOWAWA_")) return true;
  if (deny.has(name)) return false;
  if (name.startsWith("KOWAWA_")) return BOX_ENV_KOWAWA_NAMES.has(name) || BOX_ENV_KOWAWA_PREFIXES.some((prefix) => name.startsWith(prefix));
  return BOX_ENV_NAMES.has(name) || BOX_ENV_PREFIXES.some((prefix) => name.startsWith(prefix));
}

/** The box's environment: the allowed names of `env` with a value, in a fresh object. `deny` adds names (the workspace
 * credentials) that are refused even when a prefix would allow them. */
export function boxEnvironment(
  env: Record<string, string | undefined>,
  deny: ReadonlySet<string> = new Set(),
  allow: ReadonlySet<string> = new Set(),
): Record<string, string> {
  const kept: Record<string, string> = {};
  for (const [name, value] of Object.entries(env)) {
    if (value === undefined || !boxEnvironmentAllows(name, deny, allow)) continue;
    kept[name] = value;
  }
  return kept;
}

/** The names of `env` that hold the value `instance` gave them: what the environment configured for one engine instance
 * (its saved keys) put in a spawn, for that spawn's `allowEnv`. */
export function instanceEnvNames(instance: Readonly<Record<string, string>>, env: Record<string, string | undefined>): string[] {
  return Object.keys(instance).filter((name) => env[name] !== undefined && env[name] === instance[name]);
}
