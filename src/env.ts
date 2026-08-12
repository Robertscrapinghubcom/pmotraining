import "server-only";
import { z } from "zod";

/**
 * Typed env module — the single place config is read.
 * Never reach for `process.env` elsewhere in the app.
 *
 * Jira values are optional here on purpose: `next build` imports this module
 * during prerendering, and a hard failure would break builds in environments
 * that legitimately have no Jira credentials. Consumers assert what they need
 * at call time instead — see `requireJiraConfig()` in `@/lib/jira`.
 */
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_NAME: z.string().min(1).default("PMO Training"),

  JIRA_SITE_URL: z.url().default("https://zyte.atlassian.net"),
  JIRA_EMAIL: z.email().optional(),
  JIRA_API_TOKEN: z.string().min(1).optional(),
  JIRA_PROJECT_KEY: z.string().min(1).default("DOD"),

  /**
   * TEMPORARY ALIAS for JIRA_API_TOKEN.
   *
   * The Jira token was first added to Vercel under this name. Vercel marks it
   * "sensitive", which makes the value unreadable via the API and blocks
   * renaming ("You cannot change the key of a Sensitive Environment Variable"),
   * so it cannot be migrated without re-entering the original token.
   *
   * Sensitive vars *are* injected at runtime, so reading it here keeps the
   * deployment working. Remove this once the token is re-added as
   * JIRA_API_TOKEN and `vercel env rm pmotraining2` has run.
   */
  pmotraining2: z.string().min(1).optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(
    `Invalid environment variables:\n${z.prettifyError(parsed.error)}`,
  );
}

export const env = {
  ...parsed.data,
  JIRA_API_TOKEN: parsed.data.JIRA_API_TOKEN ?? parsed.data.pmotraining2,
};
