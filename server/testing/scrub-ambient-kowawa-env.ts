// Side-effect import that scrubs ambient KOWAWA env before a module snapshots it (scripts/mcp-server.ts reads
// KOWAWA_URL / KOWAWA_PORT at evaluation). Import order is the contract: keep it above the module under test.
import { isAmbientKowawaKey } from "./kowawa-env.ts";

for (const key of Object.keys(process.env)) {
  if (isAmbientKowawaKey(key)) delete process.env[key];
}
