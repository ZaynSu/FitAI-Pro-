// 模块化聊天 — 把对话写入 chat_history,各模块独立
// 数据层已从 Prisma 换成手机本地 IndexedDB (lib/local-db)
import { findMany, insert, deleteMany } from "./local-db";
import { DEFAULT_USER_ID } from "./profile";

export async function saveChat(module: string, role: "user" | "assistant" | "system", content: string) {
  return insert("chatHistory", { userId: DEFAULT_USER_ID, module, role, content });
}

export async function loadChat(module: string, limit = 50) {
  const rows = await findMany("chatHistory", {
    where: { userId: DEFAULT_USER_ID, module },
    orderBy: { id: "desc" },
    take: limit,
  });
  return rows.reverse().map((r) => ({ role: r.role!, content: r.content! }));
}

export async function clearChat(module: string) {
  await deleteMany("chatHistory", { userId: DEFAULT_USER_ID, module });
}
