// DeepSeek API 客户端（OpenAI 兼容协议）
// 文档: https://api-docs.deepseek.com/

// 移动端(静态导出 + Capacitor)里运行在浏览器侧,只有 NEXT_PUBLIC_* 会被打进包。
// 优先读 NEXT_PUBLIC_*,回退到服务端变量(本地 next dev / 全栈分支仍可用)。
const BASE = process.env.NEXT_PUBLIC_DEEPSEEK_BASE_URL ?? process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com";
const KEY = process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY ?? process.env.DEEPSEEK_API_KEY ?? "";
const TEXT_MODEL = process.env.NEXT_PUBLIC_DEEPSEEK_MODEL ?? process.env.DEEPSEEK_MODEL ?? "deepseek-chat";

// ===== 视觉服务(独立 provider) =====
// DeepSeek 官方 API 不支持图片输入,体态评估单独走一个支持多模态的 provider。
// 默认配置为阿里云百炼(通义千问 VL),OpenAI 兼容协议 + base64 data URL。
const VISION_BASE = process.env.NEXT_PUBLIC_VISION_BASE_URL ?? process.env.VISION_BASE_URL ?? "https://dashscope.aliyuncs.com/compatible-mode/v1";
const VISION_KEY = process.env.NEXT_PUBLIC_VISION_API_KEY ?? process.env.VISION_API_KEY ?? "";
const VISION_MODEL = process.env.NEXT_PUBLIC_VISION_MODEL ?? process.env.VISION_MODEL ?? "qwen-vl-max";

export type ChatRole = "system" | "user" | "assistant";
export interface ChatMessage {
  role: ChatRole;
  content: string | Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }>;
}

export function isConfigured() {
  const placeholder = /^sk-x+$/i.test(KEY);
  return Boolean(KEY) && !placeholder;
}

export function isVisionConfigured() {
  const placeholder = /^sk-x+$/i.test(VISION_KEY);
  return Boolean(VISION_KEY) && !placeholder;
}

export async function chat(opts: {
  messages: ChatMessage[];
  model?: string;
  temperature?: number;
  responseFormat?: "json_object" | "text";
}): Promise<string> {
  if (!KEY) throw new Error("DEEPSEEK_API_KEY 未配置");
  const body: any = {
    model: opts.model ?? TEXT_MODEL,
    messages: opts.messages,
    temperature: opts.temperature ?? 0.7,
    stream: false,
  };
  if (opts.responseFormat === "json_object") body.response_format = { type: "json_object" };

  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`DeepSeek 请求失败 ${res.status}: ${text.slice(0, 300)}`);
  }
  const data: any = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

export async function chatStream(opts: {
  messages: ChatMessage[];
  model?: string;
  temperature?: number;
}): Promise<ReadableStream<Uint8Array>> {
  if (!KEY) throw new Error("DEEPSEEK_API_KEY 未配置");
  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({
      model: opts.model ?? TEXT_MODEL,
      messages: opts.messages,
      temperature: opts.temperature ?? 0.7,
      stream: true,
    }),
  });
  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    throw new Error(`DeepSeek 流式请求失败 ${res.status}: ${text.slice(0, 300)}`);
  }
  // 将 SSE 流转换为纯文本增量流。关键：SSE 行可能跨 chunk,必须缓冲到换行才解析,
  // 否则一条 data: {...} 横跨两个 chunk 时 JSON.parse 会失败,内容全部丢失。
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  return new ReadableStream({
    async start(controller) {
      let buf = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          let nl: number;
          while ((nl = buf.indexOf("\n")) !== -1) {
            const line = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (!line.startsWith("data:")) continue;
            const payload = line.slice(5).trim();
            if (payload === "[DONE]") {
              controller.close();
              return;
            }
            try {
              const json = JSON.parse(payload);
              const delta = json.choices?.[0]?.delta?.content;
              if (delta) controller.enqueue(encoder.encode(delta));
            } catch (err) {
              console.warn("[deepseek] bad SSE line:", payload.slice(0, 120));
            }
          }
        }
        controller.close();
      } catch (err) {
        console.error("[deepseek] stream error:", err);
        controller.error(err);
      }
    },
  });
}

/**
 * 视觉模型调用 — 走独立的 VISION provider(默认通义千问 VL)。
 * dataUrls 是 data:image/...;base64,xxx 数组。OpenAI 兼容协议。
 */
export async function visionChat(opts: {
  systemPrompt: string;
  userPrompt: string;
  images: string[]; // data URLs
}): Promise<string> {
  if (!VISION_KEY) throw new Error("VISION_API_KEY 未配置(体态评估需要多模态视觉服务,如通义千问 VL)");
  const content: any[] = [{ type: "text", text: opts.userPrompt }];
  for (const url of opts.images) content.push({ type: "image_url", image_url: { url } });

  const res = await fetch(`${VISION_BASE}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${VISION_KEY}` },
    body: JSON.stringify({
      model: VISION_MODEL,
      messages: [
        { role: "system", content: opts.systemPrompt },
        { role: "user", content },
      ],
      temperature: 0.3,
      stream: false,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`视觉服务请求失败 ${res.status}: ${text.slice(0, 300)}`);
  }
  const data: any = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

export { TEXT_MODEL, VISION_MODEL };
