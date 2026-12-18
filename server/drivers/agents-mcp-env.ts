import { TOOL_BRIDGE_ENV } from "./agents-bridge.ts";
import { TOOL_LIMIT_ENV } from "../tool-count-limit.ts";
import { DEFER_TOOLS_ENV } from "./agents-claude-defer.ts";

/** The settings the harness gives the agents MCP server, and the only ones a request may carry over HTTP. */
export const AGENTS_MCP_ENV = ["KOWAWA_BOT_ID", "KOWAWA_THREAD_ID", "KOWAWA_EXTERNAL_RUNTIME", "KOWAWA_CHIEF_OF_STAFF",
  "KOWAWA_SKILL_AUTHORING_ENABLED", "KOWAWA_MEMORY_ENABLED", "KOWAWA_SHARED_COMPUTERS_ENABLED", "KOWAWA_CLOUD_HOME", "KOWAWA_VOICE_NOTES",
  "KOWAWA_X_RESEARCH", "KOWAWA_RESEARCH", "KOWAWA_TEAM_PEOPLE", "KOWAWA_KOWAWA", "KOWAWA_COMPUTER_SELECTION", "KOWAWA_ROOM", "KOWAWA_IMAGE_GENERATION", "KOWAWA_MEETINGS", "KOWAWA_APP_HOSTING", "KOWAWA_TOOLS_OFF", "KOWAWA_LOCAL_VM", TOOL_BRIDGE_ENV, TOOL_LIMIT_ENV,
  // Claude's deferred catalog: the URL form carries it as the stdio proxy's environment does.
  DEFER_TOOLS_ENV] as const;
