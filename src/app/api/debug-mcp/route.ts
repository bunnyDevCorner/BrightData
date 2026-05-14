import { NextResponse } from "next/server";
import { openMcpSession } from "@/lib/agent/mcpClient";

export const runtime = "nodejs";

export async function GET() {
  const url = process.env.BRIGHTDATA_MCP_URL;
  if (!url) {
    return NextResponse.json({ ok: false, error: "BRIGHTDATA_MCP_URL not set" }, { status: 500 });
  }
  try {
    const session = await openMcpSession(url);
    const tools = session.tools.map((t) => ({
      name: t.name,
      description: t.description?.slice(0, 200),
    }));
    await session.close();
    return NextResponse.json({ ok: true, toolCount: tools.length, tools });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
