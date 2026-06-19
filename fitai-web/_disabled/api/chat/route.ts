import { NextRequest } from "next/server";
import { chatStream, isConfigured } from "@/lib/deepseek";
import { buildUserMemoryPrompt } from "@/lib/memory";
import { SYSTEM_PROMPTS } from "@/lib/prompts";
import { saveChat } from "@/lib/chat";

export const runtime = "nodejs";

const PLACEHOLDER = /^sk-x+$/i;

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    module: string;
    messages: { role: "user" | "assistant"; content: string }[];
    save?: boolean;
  };
  const key = process.env.DEEPSEEK_API_KEY ?? "";

  // 保存用户输入(可选)
  const last = body.messages.at(-1);
  if (body.save && last?.role === "user") {
    await saveChat(body.module, "user", last.content);
  }

  if (!isConfigured() || PLACEHOLDER.test(key)) {
    const tip = !key
      ? "未在 fitai-web/.env 设置 DEEPSEEK_API_KEY。"
      : "DEEPSEEK_API_KEY 还是模板占位值(sk-xxx...)。";
    const text = `${tip}\n\n你刚才说的是:\n> ${last?.content?.slice(0, 200) ?? ""}`;
    if (body.save) await saveChat(body.module, "assistant", text);
    return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }

  try {
    const memory = await buildUserMemoryPrompt();
    const sysPrompt = (SYSTEM_PROMPTS[body.module] ?? SYSTEM_PROMPTS.coach) + "\n\n" + memory;
    const stream = await chatStream({
      messages: [{ role: "system", content: sysPrompt }, ...body.messages],
      temperature: 0.7,
    });

    // 同时把 assistant 输出累计写库(可选)
    if (body.save) {
      const reader = stream.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      const ts = new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          acc += decoder.decode(chunk, { stream: true });
          controller.enqueue(chunk);
        },
        async flush() {
          await saveChat(body.module, "assistant", acc);
        },
      });
      const passthrough = new ReadableStream({
        async start(controller) {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
          controller.close();
        },
      });
      return new Response(passthrough.pipeThrough(ts), {
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" },
      });
    }

    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" },
    });
  } catch (err: any) {
    const msg = `[DeepSeek 调用失败] ${err.message ?? err}`;
    if (body.save) await saveChat(body.module, "assistant", msg);
    return new Response(msg, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
}
