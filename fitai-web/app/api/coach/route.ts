import { NextRequest } from "next/server";
import { chatStream, isConfigured } from "@/lib/deepseek";
import { buildUserMemoryPrompt } from "@/lib/memory";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { messages } = (await req.json()) as { messages: { role: "user" | "assistant"; content: string }[] };

  if (!isConfigured()) {
    return new Response(
      `（未配置 DEEPSEEK_API_KEY，无法调用真实 AI。请在 fitai-web/.env.local 填入 DEEPSEEK_API_KEY 后重启。）

你刚才说的是：
> ${messages.at(-1)?.content?.slice(0, 200) ?? ""}`,
      { headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  }

  const memory = await buildUserMemoryPrompt();
  const stream = await chatStream({
    messages: [{ role: "system", content: memory }, ...messages],
    temperature: 0.7,
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Accel-Buffering": "no",
    },
  });
}
