import { prisma, DEFAULT_USER_ID } from "@/lib/prisma";
import { saveProfile } from "./actions";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await prisma.user.findUnique({ where: { id: DEFAULT_USER_ID } });

  return (
    <div className="space-y-6">
      <header>
        <div className="card-title">PROFILE</div>
        <h1 className="display text-3xl text-cyan-brand mt-1">用户档案</h1>
        <p className="text-slate-400 text-sm mt-1">所有 AI 智能体都会基于这份档案为你做个性化回答。</p>
      </header>

      <form action={saveProfile} className="card grid md:grid-cols-2 gap-4">
        <Field label="姓名" name="name" defaultValue={user?.name ?? ""} />
        <Field label="年龄" name="age" type="number" defaultValue={user?.age ?? ""} />
        <Select label="性别" name="gender" defaultValue={user?.gender ?? "male"}
          options={[["male", "男"], ["female", "女"], ["other", "其他"]]} />
        <Field label="身高 (cm)" name="heightCm" type="number" step="0.1" defaultValue={user?.heightCm ?? ""} />
        <Field label="体重 (kg)" name="weightKg" type="number" step="0.1" defaultValue={user?.weightKg ?? ""} />
        <Select label="训练目标" name="goal" defaultValue={user?.goal ?? "肌肥大"}
          options={[["肌肥大", "肌肥大"], ["减脂", "减脂"], ["力量", "力量"], ["运动表现", "运动表现"], ["健康", "健康"]]} />
        <Select label="训练水平" name="fitnessLevel" defaultValue={user?.fitnessLevel ?? "进阶"}
          options={[["新手", "新手 (<1 年)"], ["进阶", "进阶 (1-3 年)"], ["高阶", "高阶 (3 年+)"]]} />
        <Field label="训练年限 (年)" name="trainingYears" type="number" step="0.5" defaultValue={user?.trainingYears ?? ""} />

        <div className="md:col-span-2 flex justify-end">
          <button className="btn-primary">保存档案</button>
        </div>
      </form>
    </div>
  );
}

function Field(props: { label: string; name: string; type?: string; step?: string; defaultValue?: any }) {
  return (
    <label>
      <span className="label">{props.label}</span>
      <input
        className="input"
        name={props.name}
        type={props.type ?? "text"}
        step={props.step}
        defaultValue={props.defaultValue ?? ""}
      />
    </label>
  );
}

function Select(props: { label: string; name: string; defaultValue: string; options: [string, string][] }) {
  return (
    <label>
      <span className="label">{props.label}</span>
      <select className="input" name={props.name} defaultValue={props.defaultValue}>
        {props.options.map(([v, t]) => (
          <option key={v} value={v}>{t}</option>
        ))}
      </select>
    </label>
  );
}
