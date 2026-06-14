// 伤病筛查 — 复刻 pages/3_伤病筛查.py
// 两个 tab: 填写症状表单 / 多轮 AI 对话
import { loadChat } from "@/lib/chat";
import { ChatBox } from "@/components/chat-box";
import { submitInjuryForm } from "./actions";
import { Tabs } from "@/components/tabs";
import { SaveForm } from "@/components/save-form";

export const dynamic = "force-dynamic";

const AREAS = ["膝关节", "肩关节", "腰部/脊柱", "肘关节", "踝关节", "髋关节", "颈部", "其他部位"];
const PAIN_TYPES = ["刺痛(急性、尖锐)", "酸痛(肌肉疲劳感)", "胀痛(持续性肿胀感)", "灼烧感(神经相关)", "钝痛(慢性不适)", "运动时痛、休息不痛", "休息时也痛"];
const DURATIONS = ["刚刚发生(<24小时)", "几天(1-7天)", "几周(1-4周)", "超过1个月", "超过3个月(慢性)"];
const TRIGGERS = ["训练中突然受伤", "训练后逐渐出现", "长期积累,无明显诱因", "日常生活动作引起", "旧伤复发"];
const QUICK_QS = ["膝盖深蹲时疼痛怎么办?", "RICE原则是什么?", "肩袖损伤如何康复?", "腰痛能继续训练吗?"];

export default async function InjuryPage() {
  const history = await loadChat("injury", 100);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl bg-gradient-to-r from-rose-brand to-amber-400 bg-clip-text text-transparent">
          🩺 伤病筛查
        </h1>
        <p className="text-slate-400 text-sm mt-2">描述症状 → 点击 AI 评估 → 查看结果(不替代医生诊断)</p>
      </header>

      <Tabs
        defaultValue="form"
        items={[
          { value: "form", label: "📋 填写症状(点这里开始)" },
          { value: "chat", label: "💬 对话记录" },
        ]}
      >
        {{
          form: (
            <SaveForm action={submitInjuryForm} successMsg="✅ 已提交,请去对话 Tab 让 AI 评估" className="card space-y-4">
              <div className="grid md:grid-cols-2 gap-3">
                <SelectField label="受伤/疼痛部位" name="area" options={AREAS} />
                <SelectField label="持续时间" name="duration" options={DURATIONS} />
                <SelectField label="疼痛性质" name="painType" options={PAIN_TYPES} />
                <SelectField label="触发原因" name="trigger" options={TRIGGERS} />
              </div>
              <Slider label="疼痛程度(1 轻微 ～ 10 剧烈)" name="painLevel" min={1} max={10} defaultValue={4} />
              <label className="block">
                <span className="label">补充说明(可选)</span>
                <textarea className="input" name="extra" rows={3} placeholder="有无肿胀?有无弹响?之前是否有过类似情况?" />
              </label>

              <button className="btn-primary w-full">🔍 提交症状(去对话 Tab 让 AI 给评估)</button>

              <div className="text-xs text-slate-500 leading-relaxed bg-rose-brand/5 border-l-2 border-rose-brand/40 p-3 rounded">
                ⚠️ 以下情况请立即就医:剧烈疼痛无法活动 · 明显肿胀变形 · 关节不稳定 · 麻木失去知觉 · 持续疼痛超过 2 周
              </div>
            </SaveForm>
          ),
          chat: (
            <div className="space-y-3">
              <p className="text-slate-300 text-sm">⚡ 快速提问</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {QUICK_QS.map((q) => (
                  <a key={q} href={`?ask=${encodeURIComponent(q)}#chat`} className="card text-xs text-center hover:border-rose-brand/40 transition py-3 break-all">
                    {q}
                  </a>
                ))}
              </div>
              <ChatBox
                module="injury"
                initial={history as any}
                starters={QUICK_QS}
                placeholder="向 AI 康复师继续提问..."
                height={420}
              />
            </div>
          ),
        }}
      </Tabs>
    </div>
  );
}

function SelectField({ label, name, options }: { label: string; name: string; options: string[] }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <select className="input" name={name} defaultValue={options[0]}>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}
function Slider({ label, name, min, max, defaultValue }: { label: string; name: string; min: number; max: number; defaultValue: number }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input type="range" name={name} min={min} max={max} defaultValue={defaultValue} className="w-full accent-rose-brand" />
    </label>
  );
}
