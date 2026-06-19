import { NextRequest } from "next/server";
import { clearChat } from "@/lib/chat";

export async function POST(req: NextRequest) {
  const mod = new URL(req.url).searchParams.get("module") ?? "";
  if (!mod) return new Response("missing module", { status: 400 });
  await clearChat(mod);
  return new Response("ok");
}
