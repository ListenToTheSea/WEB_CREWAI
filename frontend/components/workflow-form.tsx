'use client';

import { useState } from "react";
import { createWorkflow, type WorkflowMode } from "@/lib/api";
import clsx from "clsx";

const modes: { value: WorkflowMode; label: string; description: string }[] = [
  {
    value: "preset",
    label: "预设流程",
    description: "按顺序执行全流程，适合完整评估。"
  },
  {
    value: "autonomous",
    label: "自主调度",
    description: "根据需求动态分配任务，更灵活高效。"
  }
];

export default function WorkflowForm() {
  const [waterParams, setWaterParams] = useState("");
  const [requirement, setRequirement] = useState("");
  const [mode, setMode] = useState<WorkflowMode>("preset");
  const [state, setState] = useState<{
    type: "idle" | "loading" | "success" | "error";
    message?: string;
  }>({ type: "idle" });

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const sections: string[] = [];
    if (waterParams.trim()) {
      sections.push(`水质参数输入:\n${waterParams.trim()}`);
    }
    if (requirement.trim()) {
      sections.push(`水质处理需求:\n${requirement.trim()}`);
    }
    const combinedRequirement = sections.join("\n\n");

    if (!combinedRequirement) {
      setState({ type: "error", message: "请填写水质参数或水质处理需求。" });
      return;
    }

    try {
      setState({ type: "loading" });
      const result = await createWorkflow({
        requirement: combinedRequirement,
        mode
      });
      setState({
        type: "success",
        message: `任务已创建 (ID: ${result.id})。`
      });
      setWaterParams("");
      setRequirement("");
    } catch (error) {
      setState({
        type: "error",
        message:
          error instanceof Error ? error.message : "任务创建失败，请重试。"
      });
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h2 className="text-xl font-semibold text-slate-900">提交新任务</h2>
      <p className="mt-2 text-sm text-slate-500">
        填写水质参数与处理目标，包含生物药剂筛选需求，系统将自动调度多智能体。
      </p>

      <label className="mt-6 block text-sm font-medium text-slate-700">
        水质参数输入
        <textarea
          value={waterParams}
          onChange={(event) => setWaterParams(event.target.value)}
          placeholder="例如：COD 120 mg/L，氨氮 15 mg/L，余氯 0.5 mg/L，pH 6.8……"
          className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-sm text-slate-900 outline-none transition focus:border-primary-500 focus:bg-white focus:shadow"
          rows={4}
        />
      </label>

      <label className="mt-6 block text-sm font-medium text-slate-700">
        水质处理需求
        <textarea
          value={requirement}
          onChange={(event) => setRequirement(event.target.value)}
          placeholder="例如：需要兼顾低温运行、选择性去除圾养藻生物药剂、兼容单原子催化剂的协同方案……"
          className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-sm text-slate-900 outline-none transition focus:border-primary-500 focus:bg-white focus:shadow"
          rows={5}
        />
      </label>

      <div className="mt-6 space-y-3">
        <span className="text-sm font-medium text-slate-700">工作模式</span>
        {modes.map((item) => (
          <label
            key={item.value}
            className={clsx(
              "flex cursor-pointer flex-col rounded-xl border p-3",
              mode === item.value
                ? "border-primary-500 bg-primary-50"
                : "border-slate-200 bg-slate-50"
            )}
          >
            <input
              type="radio"
              name="mode"
              value={item.value}
              checked={mode === item.value}
              onChange={() => setMode(item.value)}
              className="hidden"
            />
            <span className="text-sm font-semibold text-slate-900">
              {item.label}
            </span>
            <span className="text-xs text-slate-500">{item.description}</span>
          </label>
        ))}
      </div>

      <button
        type="submit"
        disabled={state.type === "loading"}
        className="mt-6 w-full rounded-xl bg-primary-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-500/30 transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {state.type === "loading" ? "提交中..." : "启动工作流"}
      </button>

      {state.type !== "idle" && (
        <p
          className={clsx(
            "mt-4 text-sm",
            state.type === "success" ? "text-emerald-600" : "text-rose-600"
          )}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
