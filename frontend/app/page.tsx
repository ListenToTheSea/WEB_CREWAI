import Link from "next/link";
import WorkflowForm from "@/components/workflow-form";
import WorkflowTable from "@/components/workflow-table";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <section className="rounded-3xl bg-gradient-to-br from-primary-600 via-primary-500 to-primary-700 p-10 text-white shadow-xl">
        <p className="text-sm uppercase tracking-[0.3em] text-white/70">
          Water Quality Risk Control Engineering
        </p>
        <h1 className="mt-4 text-3xl font-semibold leading-tight lg:text-4xl">
          水清洁多智能体工作台
        </h1>
        <p className="mt-4 max-w-3xl text-base text-white/80">
          调用 Qwen + CrewAI 专家团队，协同完成水质分析、材料设计、生物药剂筛选、
          机理挖掘与运行优化。用浏览器即可提交需求、跟踪进度、汇总决策。
        </p>
        <div className="mt-6 flex flex-wrap gap-4 text-sm text-white/80">
          {["水质分析", "需求调度", "生物处理", "材料设计", "机理挖掘", "运行建议"].map(
            (label) => (
              <span
                key={label}
                className="rounded-full border border-white/30 px-4 py-1"
              >
                {label}
              </span>
            )
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <WorkflowForm />
        <WorkflowTable />
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white/80 p-8 shadow-sm">
        <h2 className="text-2xl font-semibold text-slate-900">使用说明</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {[
            {
              title: "准备环境",
              content:
                "确保 .env 中配置 Qwen、Materials Project、EAS 等密钥，供生物药剂与材料筛选使用。"
            },
            {
              title: "启动 WebAPI",
              content:
                "在 webapi 目录运行 uvicorn app.main:app --reload --port 8000，提供多智能体调度接口。"
            },
            {
              title: "运行前端",
              content:
                "在 frontend 安装依赖后执行 npm run dev，并访问 http://localhost:3000。"
            }
          ].map((item) => (
            <div key={item.title} className="rounded-2xl bg-slate-50 p-4">
              <h3 className="text-base font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-2 text-sm text-slate-500">{item.content}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 text-sm text-slate-500">
          更多细节请参见{" "}
          <Link
            href="/workflows"
            className="font-semibold text-primary-600 hover:underline"
          >
            任务列表
          </Link>
          。
        </div>
      </section>
    </main>
  );
}
