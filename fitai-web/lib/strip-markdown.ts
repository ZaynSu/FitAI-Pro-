// 把 AI 返回的 Markdown 清成纯文本 —— 页面用纯文本渲染(whitespace-pre-wrap),
// 不处理的话 **加粗** ### 标题 等符号会裸露出来。
// 同时在系统提示里要求不用 Markdown(下面的 NO_MARKDOWN_HINT),双保险。

export const NO_MARKDOWN_HINT =
  "【输出格式要求】请用纯文本回答，绝对不要使用任何 Markdown 符号：不要用 # 标题、不要用 * 或 ** 加粗、不要用 ` 反引号、不要用 - 或 * 作列表符号。需要分点时直接用「1. 2. 3.」或「①②③」，需要小标题时直接用中文加冒号。";

export function stripMarkdown(text: string): string {
  if (!text) return text;
  return text
    // 代码围栏 ```lang ... ```
    .replace(/```[a-zA-Z]*\n?/g, "")
    // 行首标题 #### 标题  → 标题
    .replace(/^#{1,6}\s*/gm, "")
    // 行首列表符 *  或 -  或 +  → ·
    .replace(/^(\s*)[*\-+]\s+/gm, "$1· ")
    // 加粗/斜体 **x** *x* __x__ _x_ → x
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    // 残留的孤立 * # `
    .replace(/[*#`]/g, "")
    // 收掉多余空行(3+ 连续换行 → 2)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
