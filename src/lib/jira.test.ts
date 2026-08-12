import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockEnv = {
  NODE_ENV: "test" as const,
  APP_NAME: "PMO Training",
  JIRA_SITE_URL: "https://zyte.atlassian.net",
  JIRA_EMAIL: "robert@zyte.com" as string | undefined,
  JIRA_API_TOKEN: "test-token" as string | undefined,
  JIRA_PROJECT_KEY: "DOD",
};

vi.mock("@/env", () => ({
  get env() {
    return mockEnv;
  },
}));

const {
  escapeJqlValue,
  inProgressEpicsJql,
  toEpic,
  requireJiraConfig,
  fetchInProgressEpics,
} = await import("./jira");

function issue(key: string, overrides: Record<string, unknown> = {}) {
  return {
    id: key.replace(/\D/g, ""),
    key,
    fields: {
      summary: `Summary for ${key}`,
      status: { name: "In Progress", statusCategory: { key: "indeterminate" } },
      assignee: { displayName: "Samanta Amaral", emailAddress: "s@zyte.com" },
      priority: { name: "Medium" },
      updated: "2026-08-11T09:00:00.000Z",
      created: "2026-01-01T09:00:00.000Z",
      ...overrides,
    },
  };
}

function jsonResponse(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    statusText: init.status === 401 ? "Unauthorized" : "OK",
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

beforeEach(() => {
  mockEnv.JIRA_EMAIL = "robert@zyte.com";
  mockEnv.JIRA_API_TOKEN = "test-token";
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("escapeJqlValue", () => {
  it("escapes quotes", () => {
    expect(escapeJqlValue('DO"D')).toBe('DO\\"D');
  });

  it("escapes backslashes before quotes so the escape is not doubled up", () => {
    expect(escapeJqlValue('a\\"b')).toBe('a\\\\\\"b');
  });
});

describe("inProgressEpicsJql", () => {
  it("filters on the literal status, not the status category", () => {
    const jql = inProgressEpicsJql("DOD");
    expect(jql).toBe(
      'project = "DOD" AND issuetype = Epic AND status = "In Progress" ORDER BY updated DESC',
    );
    expect(jql).not.toContain("statusCategory");
  });

  it("escapes the project key", () => {
    expect(inProgressEpicsJql('E"VIL')).toContain('project = "E\\"VIL"');
  });
});

describe("requireJiraConfig", () => {
  it("names every missing variable", () => {
    mockEnv.JIRA_EMAIL = undefined;
    mockEnv.JIRA_API_TOKEN = undefined;
    expect(() => requireJiraConfig()).toThrow(/JIRA_EMAIL, JIRA_API_TOKEN/);
  });

  it("strips trailing slashes from the site URL", () => {
    mockEnv.JIRA_SITE_URL = "https://zyte.atlassian.net///";
    expect(requireJiraConfig().siteUrl).toBe("https://zyte.atlassian.net");
    mockEnv.JIRA_SITE_URL = "https://zyte.atlassian.net";
  });
});

describe("toEpic", () => {
  it("builds a browse URL and flattens nested fields", () => {
    const epic = toEpic(issue("DOD-14529"), "https://zyte.atlassian.net");
    expect(epic).toMatchObject({
      key: "DOD-14529",
      url: "https://zyte.atlassian.net/browse/DOD-14529",
      status: "In Progress",
      assignee: "Samanta Amaral",
      priority: "Medium",
    });
  });

  it("tolerates an unassigned epic with no priority", () => {
    const epic = toEpic(
      issue("DOD-1", { assignee: null, priority: null }),
      "https://zyte.atlassian.net",
    );
    expect(epic.assignee).toBeNull();
    expect(epic.priority).toBeNull();
  });

  it("falls back when the summary is blank", () => {
    const epic = toEpic(issue("DOD-2", { summary: "   " }), "https://x.net");
    expect(epic.summary).toBe("(no summary)");
  });
});

describe("fetchInProgressEpics", () => {
  it("sends Basic auth built from email:token", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ issues: [issue("DOD-1")], isLast: true }));

    await fetchInProgressEpics();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://zyte.atlassian.net/rest/api/3/search/jql");

    const auth = (init.headers as Record<string, string>).Authorization;
    expect(auth).toBe(
      `Basic ${Buffer.from("robert@zyte.com:test-token").toString("base64")}`,
    );
  });

  it("follows nextPageToken until the last page", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        jsonResponse({ issues: [issue("DOD-1")], nextPageToken: "tok-2" }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ issues: [issue("DOD-2")], isLast: true }),
      );

    const epics = await fetchInProgressEpics();

    expect(epics.map((e) => e.key)).toEqual(["DOD-1", "DOD-2"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const secondBody = JSON.parse(
      (fetchMock.mock.calls[1]![1] as RequestInit).body as string,
    );
    expect(secondBody.nextPageToken).toBe("tok-2");
  });

  it("stops when no nextPageToken is returned, even without isLast", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ issues: [issue("DOD-1")] }));

    await fetchInProgressEpics();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("surfaces the status code when Jira rejects the credentials", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ errorMessages: ["Client must be authenticated"] }, {
        ok: false,
        status: 401,
      }),
    );

    await expect(fetchInProgressEpics()).rejects.toThrow(/401 Unauthorized/);
  });

  it("throws a configuration error before making a request", async () => {
    mockEnv.JIRA_API_TOKEN = undefined;
    const fetchMock = vi.spyOn(globalThis, "fetch");

    await expect(fetchInProgressEpics()).rejects.toThrow(/JIRA_API_TOKEN/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("requests exactly the fields the UI renders", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ issues: [], isLast: true }));

    await fetchInProgressEpics();

    const body = JSON.parse(
      (fetchMock.mock.calls[0]![1] as RequestInit).body as string,
    );
    expect(body.fields).toEqual([
      "summary",
      "status",
      "assignee",
      "priority",
      "updated",
      "created",
    ]);
    expect(body.jql).toContain('status = "In Progress"');
  });
});
