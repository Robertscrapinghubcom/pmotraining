import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * `env.ts` reads process.env at module load, so each case needs a fresh import.
 */
async function loadEnv(vars: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [key, value] of Object.entries(vars)) {
    if (value === undefined) vi.stubEnv(key, "");
    else vi.stubEnv(key, value);
  }
  const mod = await import("./env");
  return mod.env;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("env", () => {
  it("prefers JIRA_API_TOKEN when both names are set", async () => {
    const env = await loadEnv({
      JIRA_API_TOKEN: "proper-name",
      pmotraining2: "legacy-name",
    });
    expect(env.JIRA_API_TOKEN).toBe("proper-name");
  });

  it("falls back to the legacy pmotraining2 alias", async () => {
    const env = await loadEnv({ pmotraining2: "legacy-name" });
    expect(env.JIRA_API_TOKEN).toBe("legacy-name");
  });

  it("leaves the token undefined when neither is set", async () => {
    const env = await loadEnv({});
    expect(env.JIRA_API_TOKEN).toBeUndefined();
  });

  it("defaults the project key to DOD", async () => {
    const env = await loadEnv({});
    expect(env.JIRA_PROJECT_KEY).toBe("DOD");
  });
});
