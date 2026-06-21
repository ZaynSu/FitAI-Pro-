// 客户端 AI 对话 — 替代原 app/api/chat 路由(静态导出无服务端)。
// 在手机上经 CapacitorHttp 走原生 HTTP 直发 DeepSeek(方案甲,非流式)。
import { chat, isConfigured } from "./deepseek";
import { SYSTEM_PROMPTS } from "./prompts";
import { buildUserMemoryPrompt } from "./memory";
import { saveChat, clearChat } from "./chat";
import { stripMarkdown, NO_MARKDOWN_HINT } from "./strip-markdown";

export interface ChatTurn { role: "user" | "assistant"; content: string }

/**
 * 跑一轮对话:保存用户输入 → 注入档案记忆 + 模块系统提示 → 取回 AI 回复 → 保存。
 * 返回完整 assistant 文本(非流式)。
 */
export async function runChat(
  module: string,
  messages: ChatTurn[],
  opts?: { save?: boolean },
): Promise<string> {
  const save = opts?.save ?? true;
  const last = messages[messages.length - 1];
  if (save && last?.role === "user") await saveChat(module, "user", last.content);

  if (!isConfigured()) {
    const text = `AI 暂不可用：打包时未注入 DeepSeek 密钥(NEXT_PUBLIC_DEEPSEEK_API_KEY)。\n\n你刚才说的是:\n> ${last?.content?.slice(0, 200) ?? ""}`;
    if (save) await saveChat(module, "assistant", text);
    return text;
  }

  try {
    const memory = await buildUserMemoryPrompt();
    const sysPrompt = (SYSTEM_PROMPTS[module] ?? SYSTEM_PROMPTS.coach) + "\n\n" + NO_MARKDOWN_HINT + "\n\n" + memory;
    const raw = await chat({
      messages: [{ role: "system", content: sysPrompt }, ...messages],
      temperature: 0.7,
    });
    const reply = stripMarkdown(raw);
    if (save) await saveChat(module, "assistant", reply);
    return reply;
  } catch (err: any) {
    const msg = `[AI 调用失败] ${err?.message ?? err}`;
    if (save) await saveChat(module, "assistant", msg);
    return msg;
  }
}

/** 清空某模块对话 */
export async function clearChatModule(module: string): Promise<void> {
  await clearChat(module);
}
