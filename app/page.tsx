"use client";
// 首页 — 完整复刻 app.py 的布局
// 顶部状态栏 / 欢迎栏 / 经期关怀 / 今日训练大卡片 / 5 模块入口 / 社区 Demo
// 数据层改手机本地 IndexedDB，页面改客户端组件 (useLocalData)
import Link from "next/link";
import { loadProfile } from "@/lib/profile";
import { listSessions, getTodaySession, getSchedulesByDate, resolveDayInfoSync } from "@/lib/sessions";
import { getDueSchedules } from "@/lib/plans";
import { isNearPeriod } from "@/lib/period";
import { isConfigured as aiConfigured } from "@/lib/deepseek";
import { toLocalIso } from "@/lib/dates";
import { TrainingReminders } from "@/components/training-reminder";
import { useLocalData, LoadingShell } from "@/lib/use-local-data";

const WEEKDAY_NAMES = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

function greeting(): string {
  const h = new Date().getHours();
  if (h < 6) return "凌晨好";
  if (h < 12) return "早上好";
  if (h < 14) return "中午好";
  if (h < 18) return "下午好";
  if (h < 22) return "晚上好";
  return "夜深了";
}

export default function HomePage() {
  const { data, loading, reload } = useLocalData(async () => {
    const profile = await loadProfile();
    const today = new Date();
    const todayIso = toLocalIso(today);
    const sessions = profile ? await listSessions(100) : [];
    const inProgress = profile ? await getTodaySession() : null;
    const todaySchedules = profile ? await getSchedulesByDate(todayIso) : [];
    const dueSchedules = profile ? await getDueSchedules() : [];
    let periodStatus: string | null = null;
    if (profile?.gender === "女") {
      try { periodStatus = await isNearPeriod(today); } catch {}
    }
    return { profile, sessions, inProgress, todaySchedules, dueSchedules, periodStatus };
  });

  if (loading || !data) return <LoadingShell />;
  const { profile, sessions, inProgress, todaySchedules, dueSchedules, periodStatus } = data;

  const aiOk = aiConfigured();
  const today = new Date();
  const todayIso = toLocalIso(today);
  const weekdayIdx = (today.getDay() + 6) % 7;
  const weekdayName = WEEKDAY_NAMES[weekdayIdx];

  const totalSessions = sessions.length;
  const totalVolume = sessions.reduce((acc: number, s: any) => acc + (s.totalVolume ?? 0), 0);
  const weekStartDate = new Date(today);
  weekStartDate.setDate(today.getDate() - weekdayIdx);
  const weekStartIso = toLocalIso(weekStartDate);
  const weekCount = sessions.filter((s: any) => (s.sessionDate ?? "") >= weekStartIso).length;

  return (
    <div className="space-y-6">
      {/* 顶部状态栏 */}
      <div className="flex justify-between items-center text-sm text-slate-400">
        <span className="flex items-center gap-2">
          <span className={`inline-block w-2 h-2 rounded-full ${aiOk ? "bg-mint-brand shadow-[0_0_6px_#00f5a0]" : "bg-rose-brand"}`} />
          {aiOk ? "AI 服务已配置" : "AI 未配置"}
        </span>
        <span>📅 {todayIso} · {weekdayName}</span>
      </div>

      {/* 欢迎栏 */}
      {profile ? (
        <section className="rounded-2xl border border-cyan-brand/20 bg-gradient-to-br from-cyan-brand/[0.08] to-violet-brand/[0.08] p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs tracking-[0.3em] text-slate-400">{greeting()}</div>
            <div className="font-display text-3xl text-cyan-brand mt-1">{profile.name}</div>
            <div className="text-sm text-slate-300 mt-1">
              目标：{profile.goal ?? "增肌"} · 健身水平：{profile.fitnessLevel ?? "新手"}
            </div>
          </div>
          <div className="flex gap-8">
            <Stat value={weekCount} label="本周训练" />
            <Stat value={totalSessions} label="累计次数" />
            <Stat value={`${(totalVolume / 1000).toFixed(1)}`} suffix="t" label="累计容量" />
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-cyan-brand/20 bg-gradient-to-br from-cyan-brand/[0.08] to-violet-brand/[0.08] p-6">
          <div className="text-xs tracking-[0.3em] text-slate-400">欢迎</div>
          <div className="font-display text-3xl text-cyan-brand mt-1">FitAI Pro</div>
          <div className="text-sm text-slate-300 mt-1">运动营养 · 补剂推荐 · 伤病筛查 · 力量训练</div>
          <div className="mt-4 text-sm text-amber-300 bg-amber-300/10 border border-amber-300/30 rounded-lg px-3 py-2">
            👆 请先点击 <Link href="/profile" className="underline">用户档案</Link> 填写个人信息,AI 才能给出个性化建议。
          </div>
        </section>
      )}

      {/* 训练提醒(接近/到点) */}
      <TrainingReminders dueSchedules={dueSchedules} gender={profile?.gender} onChanged={reload} />

      {/* 经期关怀 */}
      {periodStatus && <PeriodCard status={periodStatus} />}

      {/* 今日训练大卡片 */}
      {profile && <TodayCard inProgress={inProgress} schedules={todaySchedules} weekdayName={weekdayName} gender={profile.gender} />}

      {/* 5 模块入口 */}
      <section>
        <p className="font-display text-xl text-cyan-brand mt-2 mb-3">⚡ 功能模块</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <ModuleCard href="/profile" emoji="👤" title="用户档案" sub="身高体重 · 健身目标" />
          <ModuleCard href="/training" emoji="🏋️" title="力量训练" sub="AI 教练 · 训练日历 · 打卡" />
          <ModuleCard href="/posture" emoji="🧍" title="体态评估" sub="拍照 AI 体态识别" />
          <ModuleCard href="/supplements" emoji="💊" title="补剂推荐" sub="个性化补剂 · AI 营养师" />
          <ModuleCard href="/equipment" emoji="🛡️" title="辅助工具" sub="护具 · 助力带 · 恢复" />
          <ModuleCard href="/injury" emoji="🩺" title="伤病筛查" sub="AI 康复师 · 风险评估" />
        </div>
      </section>

      {/* 社区 Demo */}
      <section>
        <p className="font-display text-xl text-cyan-brand mt-4 mb-3">🌟 健身圈动态</p>
        <div className="rounded-xl border border-dashed border-ink-600 bg-ink-700/30 px-4 py-3 text-center text-slate-400 text-sm">
          🚧 社区功能开发中 · 即将上线 — 训练分享、饮食日记、补剂测评、伤病恢复经验，纯粹的健身自律平台
        </div>
        <div className="mt-3 space-y-3">
          {DEMO_POSTS.map((p, i) => (
            <article key={i} className="rounded-xl border border-ink-600 bg-ink-700/40 p-4">
              <header className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-cyan-brand/20 border border-cyan-brand/40 flex items-center justify-center text-cyan-brand font-display">{p.avatar}</div>
                <div>
                  <div className="font-display text-slate-100">{p.username}</div>
                  <div className="text-xs text-slate-500">{p.time}</div>
                </div>
              </header>
              <div className="text-sm text-slate-200 leading-relaxed">{p.content}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {p.tags.map((t) => <span key={t} className="pill bg-cyan-brand/10 border border-cyan-brand/30 text-cyan-brand text-xs">{t}</span>)}
              </div>
              <div className="mt-2 flex gap-5 text-xs text-slate-500">
                <span>❤️ {p.likes}</span>
                <span>💬 {p.comments}</span>
                <span>🔄 {p.shares}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ value, suffix, label }: { value: number | string; suffix?: string; label: string }) {
  return (
    <div className="text-center">
      <div className="font-display text-3xl text-mint-brand">
        {value}
        {suffix && <span className="text-sm text-slate-400 ml-0.5">{suffix}</span>}
      </div>
      <div className="text-[10px] tracking-[0.25em] text-slate-500 mt-0.5">{label}</div>
    </div>
  );
}

function ModuleCard({ href, emoji, title, sub }: { href: string; emoji: string; title: string; sub: string }) {
  return (
    <Link href={href} className="card hover:border-cyan-brand/60 hover:shadow-glow transition block text-center">
      <div className="text-3xl">{emoji}</div>
      <div className="font-display text-lg text-slate-100 mt-2">{title}</div>
      <div className="text-xs text-slate-400 mt-1">{sub}</div>
    </Link>
  );
}

function PeriodCard({ status }: { status: string }) {
  if (status === "in_period") {
    return (
      <section className="rounded-2xl border px-5 py-4" style={{ borderColor: "rgba(255,121,180,.3)", background: "linear-gradient(135deg, rgba(255,121,180,.12), rgba(255,121,180,.04))" }}>
        <div className="flex items-center gap-2">
          <span className="text-2xl">🌸</span>
          <span className="text-[#ff79b4] font-bold">温柔关怀</span>
        </div>
        <div className="text-slate-300 text-sm mt-2 leading-relaxed">
          今天身体可能比较辛苦,多喝温水,少喝冷饮 💕<br />
          可以选择休息或做一些轻度瑜伽、拉伸。无论选什么都好,照顾自己最重要。
        </div>
      </section>
    );
  }
  if (status.startsWith("pre_")) {
    const d = status.split("_")[1];
    return (
      <section className="rounded-2xl border px-5 py-3" style={{ borderColor: "rgba(255,170,60,.3)", background: "linear-gradient(135deg, rgba(255,170,60,.10), rgba(255,170,60,.03))" }}>
        <div className="text-sm text-[#ffaa3c]">
          💗 预计 <b>{d} 天后</b> 经期来潮 · 这几天可以适当降低训练强度,多注意保暖
        </div>
      </section>
    );
  }
  if (status.startsWith("post_")) {
    const d = status.split("_")[1];
    return (
      <section className="rounded-2xl border px-5 py-3" style={{ borderColor: "rgba(0,217,245,.25)", background: "linear-gradient(135deg, rgba(0,217,245,.08), rgba(0,217,245,.03))" }}>
        <div className="text-sm text-cyan-brand">
          🌿 经期已结束 <b>{d} 天</b> · 身体逐渐恢复中,建议从轻量训练开始,循序渐进
        </div>
      </section>
    );
  }
  return null;
}

function TodayCard({ inProgress, schedules, weekdayName, gender }: any) {
  if (inProgress) {
    let exercises: any[] = [];
    try { exercises = JSON.parse(inProgress.exercisesData); } catch {}
    const exCount = exercises.length;
    const doneSets = exercises.reduce((acc, ex) => acc + (ex.set_logs?.filter((sl: any) => sl.done).length ?? 0), 0);
    const totalSets = exercises.reduce((acc, ex) => acc + (ex.set_logs?.length ?? 0), 0);
    const progress = totalSets ? Math.round((doneSets / totalSets) * 100) : 0;
    return (
      <>
        <p className="font-display text-xl text-cyan-brand mb-2">🎯 训练进行中</p>
        <section className="card border-cyan-brand/40">
          <div className="text-xs tracking-[0.25em] text-slate-400">⏳ 进行中</div>
          <h2 className="font-display text-3xl bg-gradient-to-r from-cyan-brand to-violet-brand bg-clip-text text-transparent mt-1">
            {inProgress.planName}
          </h2>
          <span className="pill bg-mint-brand/15 border border-mint-brand/40 text-mint-brand text-xs mt-2">
            {inProgress.targetMuscle ?? "训练"}
          </span>
          <div className="text-sm text-slate-300 mt-3">
            进度:{doneSets} / {totalSets} 组({progress}%) · {exCount} 个动作
          </div>
          <Link href="/training?tab=today" className="btn-primary mt-4">➜ 继续训练</Link>
        </section>
      </>
    );
  }

  if (schedules.length) {
    const pending = schedules.filter((s: any) => s.status === "pending")[0];
    if (pending) {
      const di = resolveDayInfoSync(pending, gender);
      const isRest = di.is_rest;
      if (isRest) {
        return (
          <>
            <p className="font-display text-xl text-cyan-brand mb-2">📅 今日</p>
            <section className="card border-slate-500/30">
              <div className="text-xs tracking-[0.25em] text-slate-400">💤 休息日</div>
              <h2 className="font-display text-3xl text-slate-300 mt-1">好好休息</h2>
              <span className="pill bg-slate-500/15 border border-slate-500/40 text-slate-300 text-xs mt-2">恢复中</span>
              <div className="text-sm text-slate-300 mt-3 leading-relaxed">
                今天是计划安排的休息日,肌肉需要 48 小时恢复时间。<br />
                建议:充足睡眠、补充蛋白质、轻度拉伸放松。
              </div>
            </section>
          </>
        );
      }
      return (
        <>
          <p className="font-display text-xl text-cyan-brand mb-2">🎯 今日训练</p>
          <section className="card border-cyan-brand/40">
            <div className="text-xs tracking-[0.25em] text-slate-400">📅 {weekdayName} · {pending.scheduleTime}</div>
            <h2 className="font-display text-3xl bg-gradient-to-r from-cyan-brand to-violet-brand bg-clip-text text-transparent mt-1">
              {pending.plan?.planName ?? "训练"}
            </h2>
            <span className="pill bg-mint-brand/15 border border-mint-brand/40 text-mint-brand text-xs mt-2">{di.muscle_group}</span>
            <div className="text-sm text-slate-300 mt-3">
              本次将完成 <b className="text-mint-brand">{(di.exercises ?? []).length}</b> 个动作。<br />
              预计训练时长 45-60 分钟。
            </div>
            <Link href="/training?tab=today" className="btn-primary mt-4">➜ 开始训练</Link>
          </section>
        </>
      );
    }
  }

  return (
    <>
      <p className="font-display text-xl text-cyan-brand mb-2">📅 今日</p>
      <section className="card">
        <div className="text-xs tracking-[0.25em] text-slate-400">😴 今日未安排</div>
        <h2 className="font-display text-3xl text-slate-100 mt-1">还没安排训练</h2>
        <div className="text-sm text-slate-400 mt-3">
          前往「力量训练」让 AI 生成计划,并在日历中一键安排到本周。
        </div>
        <Link href="/training" className="btn-primary mt-4">➜ 去安排训练</Link>
      </section>
    </>
  );
}

const DEMO_POSTS = [
  { avatar: "粟", username: "粟展", time: "2 分钟前", content: "今天完成了胸+三头训练,史密斯架卧推突破 50kg 了！💪 训练 45 分钟,状态在线。", tags: ["#训练日常", "#胸肌"], likes: 18, comments: 3, shares: 1 },
  { avatar: "L", username: "Lina_健身", time: "1 小时前", content: "分享一下我的经期训练心得:经期前 3 天可以保持轻强度的瑜伽,经期 1-3 天完全休息,后期再恢复力量训练。听身体的话很重要🌷", tags: ["#女性健身", "#经期管理"], likes: 86, comments: 24, shares: 12 },
  { avatar: "T", username: "Tom_健身", time: "3 小时前", content: "测评了 ON 金标乳清和 Dymatize ISO100,详细对比口感、溶解度、性价比。我个人觉得 ISO100 更适合饭后补充,金标早晨喝更好...", tags: ["#补剂测评", "#蛋白粉"], likes: 142, comments: 38, shares: 25 },
  { avatar: "K", username: "康复教练Kai", time: "5 小时前", content: "肩部不适怎么办？我整理了一份「肩袖肌群激活+预防」的简单方案,适合所有训练前热身使用,每个动作 30 秒,全程不到 5 分钟。", tags: ["#伤病恢复", "#肩部"], likes: 67, comments: 9, shares: 18 },
];
