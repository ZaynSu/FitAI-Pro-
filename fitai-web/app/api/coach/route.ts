import { NextRequest } from "next/server";
import { chatStream, isConfigured } from "@/lib/deepseek";
import { buildUserMemoryPrompt } from "@/lib/memory";

export const runtime = "nodejs";

const PLACEHOLDER = /^sk-x+$/i;

export async function POST(req: NextRequest) {
  const { messages } = (await req.json()) as { messages: { role: "user" | "assistant"; content: string }[] };
  const key = process.env.DEEPSEEK_API_KEY ?? "";

  if (!isConfigured() || PLACEHOLDER.test(key)) {
    const tip = !key
      ? "未在 fitai-web/.env 设置 DEEPSEEK_API_KEY。"
      : "DEEPSEEK_API_KEY 还是模板占位值(sk-xxx...)，请改成你的真实 key 再重启服务。";
    return new Response(
      `${tip}\n\n你刚才说的是:\n> ${messages.at(-1)?.content?.slice(0, 200) ?? ""}`,
      { headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  }

  try {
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
  } catch (err: any) {
    console.error("[coach] error:", err);
    return new Response(`[DeepSeek 调用失败] ${err.message ?? err}`, {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
