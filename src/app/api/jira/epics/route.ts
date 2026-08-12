import { NextResponse } from "next/server";
import { fetchInProgressEpics } from "@/lib/jira";

export const dynamic = "force-dynamic";

/**
 * GET /api/jira/epics — in-progress epics on the configured Jira project.
 *
 * NOTE: this route is currently unauthenticated. The house style says to
 * auth-guard every route handler, but there is no auth system in this app yet
 * (Auth.js is deferred — see CLAUDE.md). Until one lands, this returns internal
 * Jira data to any caller that can reach it. Do not expose the deployment
 * publicly without either Vercel Deployment Protection or a `requireUser()`
 * guard here.
 */
export async function GET() {
  try {
    const epics = await fetchInProgressEpics();
    return NextResponse.json({ count: epics.length, epics });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[api/jira/epics]", message);
    return NextResponse.json(
      { error: "Failed to load epics from Jira." },
      { status: 502 },
    );
  }
}
