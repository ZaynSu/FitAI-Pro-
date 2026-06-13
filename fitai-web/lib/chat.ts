// 模块化聊天 — 把对话写入 chat_history,各模块独立
import { prisma, DEFAULT_USER_ID } from "./prisma";

export async function saveChat(module: string, role: "user" | "assistant" | "system", content: string) {
  return prisma.chatHistory.create({
    data: { userId: DEFAULT_USER_ID, module, role, content },
  });
}

export async function loadChat(module: string, limit = 50) {
  const rows = await prisma.chatHistory.findMany({
    where: { userId: DEFAULT_USER_ID, module },
    orderBy: { id: "desc" },
    take: limit,
  });
  return rows.reverse().map((r) => ({ role: r.role!, content: r.content! }));
}

export async function clearChat(module: string) {
  await prisma.chatHistory.deleteMany({ where: { userId: DEFAULT_USER_ID, module } });
}
