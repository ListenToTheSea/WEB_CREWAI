'use client';

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  fetchWorkflowDetail,
  fetchWorkflows,
  type WorkflowDetail
} from "@/lib/api";

const statusMap: Record<
  WorkflowDetail["status"],
  { label: string; className: string }
> = {
  queued: { label: "排队", className: "bg-slate-200 text-slate-700" },
  running: { label: "运行中", className: "bg-amber-100 text-amber-700" },
  succeeded: { label: "完成", className: "bg-emerald-100 text-emerald-700" },
  failed: { label: "失败", className: "bg-rose-100 text-rose-700" }
};

type AgentStageState = { id: string; label: string };

type AgentProgress = {
  percent: number;
  agent: string;
  label: string;
  badge?: string;
  description?: string;
  stage?: string;
};

type AgentState = {
  progress: AgentProgress;
  history: AgentStageState[];
  current?: AgentStageState;
};

const stageOrder = [
  "Creative_Designing_agent",
  "Assessment_Screening_agent_A",
  "Assessment_Screening_agent_B",
  "Assessment_Screening_agent_C",
  "Assessment_Screening_agent_Overall",
  "Synthesis_Guiding_agent",
  "Mechanism_Mining_agent",
  "Operation_Suggesting_agent"
] as const;

type StageKey = (typeof stageOrder)[number];

const agentLookup: Record<
  StageKey,
  {
    percent: number;
    agent: string;
    label: string;
    badge: string;
    description: string;
  }
> = {
  Creative_Designing_agent: {
    percent: 10,
    agent: "智能设计中",
    label: "执行中",
    badge: "创意设计",
    description: "依据水质参数生成材料/生物协同方案"
  },
  Assessment_Screening_agent_A: {
    percent: 15,
    agent: "专家A评估中",
    label: "执行中",
    badge: "评估A",
    description: "安全性/毒理方向评估"
  },
  Assessment_Screening_agent_B: {
    percent: 20,
    agent: "专家B评估中",
    label: "执行中",
    badge: "评估B",
    description: "材料性能与稳定性评估"
  },
  Assessment_Screening_agent_C: {
    percent: 30,
    agent: "专家C评估中",
    label: "执行中",
    badge: "评估C",
    description: "环境适配与工艺兼容性评估"
  },
  Assessment_Screening_agent_Overall: {
    percent: 40,
    agent: "最终评估中",
    label: "执行中",
    badge: "综合评估",
    description: "综合汇总所有专家意见"
  },
  Synthesis_Guiding_agent: {
    percent: 60,
    agent: "设计材料合成中",
    label: "执行中",
    badge: "合成设计",
    description: "输出可行的材料/生物剂合成路线"
  },
  Mechanism_Mining_agent: {
    percent: 75,
    agent: "机理挖掘中",
    label: "执行中",
    badge: "机理挖掘",
    description: "分析反应路径与催化机理"
  },
  Operation_Suggesting_agent: {
    percent: 90,
    agent: "运行建议设计中",
    label: "执行中",
    badge: "运行建议",
    description: "生成运行/维护/生物剂投加建议"
  }
};

export default function WorkflowTable() {
  const [workflows, setWorkflows] = useState<WorkflowDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [agentMap, setAgentMap] = useState<Record<string, AgentState>>({});

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        const data = await fetchWorkflows();
        if (!cancelled) {
          setWorkflows(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "加载失败");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    const interval = setInterval(load, 10000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const pending = workflows.filter(
      (workflow) =>
        workflow.status === "queued" ||
        workflow.status === "running" ||
        (workflow.status === "succeeded" && !workflow.result_file)
    );

    if (!pending.length) return;

    let cancelled = false;
    const fetchAgents = async () => {
      const details: Record<string, WorkflowDetail | null> = {};
      await Promise.all(
        pending.map(async (workflow) => {
          try {
            details[workflow.id] = await fetchWorkflowDetail(workflow.id);
          } catch {
            details[workflow.id] = null;
          }
        })
      );

      if (cancelled) return;

      setAgentMap((prev) => {
        const next = { ...prev };
        pending.forEach((workflow) => {
          const detail = details[workflow.id];
          if (detail) {
            next[workflow.id] = buildAgentState(detail, prev[workflow.id]);
          }
        });
        return next;
      });
    };

    fetchAgents();
    const interval = setInterval(fetchAgents, 6000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [workflows]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">运行状态</h2>
          <p className="text-sm text-slate-500">10 秒自动刷新一次</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {loading ? "更新中..." : "最新"}
        </span>
      </div>

      {error && (
        <p className="mt-4 text-sm text-rose-600">无法加载任务：{error}</p>
      )}

      <div className="mt-4 space-y-3">
        {workflows.length === 0 && !loading && (
          <p className="text-sm text-slate-500">暂无运行记录。</p>
        )}

        {workflows.map((workflow) => {
          const parsed = parseRequirement(workflow.requirement);
          const state =
            agentMap[workflow.id] ?? {
              progress: defaultProgress(workflow.status),
              history: [],
              current: undefined
            };

          return (
            <div
              key={workflow.id}
              className="rounded-xl border border-slate-100 bg-slate-50/80 p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-900">
                    {parsed.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    模式：{workflow.mode === "preset" ? "预设" : "自主"} ·{" "}
                    {new Date(workflow.created_at).toLocaleString("zh-CN")}
                  </p>
                  <div className="mt-3 grid gap-2 text-xs text-slate-600 md:grid-cols-2">
                    <RequirementBlock
                      label="水质参数输入"
                      content={parsed.water}
                    />
                    <RequirementBlock
                      label="水质处理需求"
                      content={parsed.treatment}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1 text-xs text-slate-500">
                    {workflow.logs.slice(-2).map((log, index) => (
                      <span key={index} className="rounded bg-white px-2 py-0.5">
                        {log}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${statusMap[workflow.status].className}`}
                  >
                    {statusMap[workflow.status].label}
                  </span>
                  <Link
                    href={`/workflows/${workflow.id}`}
                    className="text-xs font-semibold text-primary-600 hover:underline"
                  >
                    查看详情
                  </Link>
                </div>
              </div>

              <WorkflowProgress
                status={workflow.status}
                state={state}
                logs={workflow.logs}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RequirementBlock({ label, content }: { label: string; content: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white/80 p-2">
      <p className="text-[11px] font-semibold text-slate-500">{label}</p>
      <p className="mt-1 whitespace-pre-line text-[12px] text-slate-700">
        {content || "—"}
      </p>
    </div>
  );
}

function parseRequirement(text: string) {
  const waterMatch = text.match(
    /水质参数输入[:：]?\s*([\s\S]*?)(?=\n{2,}水质处理需求[:：]|$)/
  );
  const treatmentMatch = text.match(/水质处理需求[:：]?\s*([\s\S]*)/);

  const water = waterMatch?.[1]?.trim() ?? "";
  const treatment = treatmentMatch?.[1]?.trim() ?? "";
  const titleCandidate = text.split("\n")[0]?.trim();
  const summary = water
    ? `水质参数: ${water.split("\n")[0]?.slice(0, 30) ?? ""}`
    : treatment
      ? `处理需求: ${treatment.split("\n")[0]?.slice(0, 30) ?? ""}`
      : titleCandidate?.slice(0, 80) ?? "水质任务";

  return {
    title: summary,
    water,
    treatment
  };
}

function resolveProgress(detail: WorkflowDetail): AgentProgress {
  if (detail.status === "succeeded") {
    return {
      percent: 100,
      agent: "流程已完成",
      label: "完成",
      badge: "完成",
      description: "任务完成，等待结果查阅"
    };
  }

  if (detail.status === "failed") {
    return {
      percent: 100,
      agent: detail.error || "流程失败",
      label: "失败",
      badge: "异常",
      description: "任务失败，请检查日志"
    };
  }

  const normalized = normalizeStageName(detail.current_agent);
  if (normalized && agentLookup[normalized as StageKey]) {
    const stage = normalized as StageKey;
    return { ...agentLookup[stage], stage };
  }

  return defaultProgress(detail.status);
}

function normalizeStageName(name?: string | null): string | null {
  if (!name) return null;
  const trimmed = name.trim();
  if (agentLookup[trimmed as StageKey]) return trimmed;
  const found = stageOrder.find(
    (key) =>
      key.toLowerCase() === trimmed.toLowerCase() ||
      key.replace(/_/g, "").toLowerCase() === trimmed.toLowerCase()
  );
  return found ?? trimmed;
}

function defaultProgress(status: WorkflowDetail["status"]): AgentProgress {
  switch (status) {
    case "queued":
      return {
        percent: 5,
        agent: "排队等待",
        label: "准备中",
        badge: "等待",
        description: "即将启动调度"
      };
    case "running":
      return {
        percent: 5,
        agent: "调度中",
        label: "执行中",
        badge: "执行",
        description: "多智能体协同进行中"
      };
    case "succeeded":
      return {
        percent: 100,
        agent: "流程已完成",
        label: "完成",
        badge: "完成",
        description: "任务完成，等待结果查阅"
      };
    case "failed":
      return {
        percent: 100,
        agent: "流程失败",
        label: "失败",
        badge: "异常",
        description: "任务失败，请检查日志"
      };
    default:
      return {
        percent: 0,
        agent: "未知状态",
        label: "未知",
        badge: "未知",
        description: "等待状态更新"
      };
  }
}

function WorkflowProgress({
  status,
  state,
  logs
}: {
  status: WorkflowDetail["status"];
  state: AgentState;
  logs: string[];
}) {
  const { progress, history, current } = state;
  const display =
    status === "succeeded"
      ? {
          ...progress,
          percent: 100,
          agent: "流程已完成",
          label: "完成"
        }
      : progress;

  return (
    <div className="mt-4 rounded-xl border border-white/70 bg-white/80 p-3">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Workflow 流程</span>
        <span>{display.label}</span>
      </div>
      <div className="mt-2 h-2 rounded-full bg-slate-100">
        <div
          className="h-2 rounded-full bg-primary-500 transition-all"
          style={{ width: `${display.percent}%` }}
        />
      </div>
      <div className="mt-2 flex flex-col gap-1 text-xs text-slate-600">
        <p className="font-semibold text-slate-800">当前调度：{display.agent}</p>
        {display.description && (
          <p className="text-[11px] text-slate-500">{display.description}</p>
        )}
      </div>
      <ul className="mt-3 space-y-1 text-[11px]">
        {history.map((stage) => (
          <li
            key={`${stage.id}-${stage.label}`}
            className="flex items-center gap-2 text-slate-400 line-through"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
            {stage.label}
          </li>
        ))}
        {current && status !== "succeeded" && (
          <li className="flex items-center gap-2 text-primary-600 font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-primary-500 animate-pulse" />
            {current.label}
          </li>
        )}
        {history.length === 0 && !current && (
          <li className="text-slate-400">尚无可视阶段</li>
        )}
      </ul>
      {logs.length > 0 && (
        <p className="mt-2 text-[11px] text-slate-400">
          最近日志：{logs.slice(-1)[0]}
        </p>
      )}
    </div>
  );
}

function buildAgentState(
  detail: WorkflowDetail,
  prev?: AgentState
): AgentState {
  const progress = resolveProgress(detail);
  let history = prev ? [...prev.history] : [];
  let current = prev?.current;

  const agentId = progress.stage ?? normalizeStageName(detail.current_agent);
  const agentLabel =
    progress.stage || detail.current_agent ? progress.agent : detail.current_agent ?? progress.agent;

  if (agentId) {
    if (!current || current.id === agentId) {
      current = { id: agentId, label: agentLabel };
    } else if (current.id !== agentId) {
      history = pushIfNew(history, current);
      current = { id: agentId, label: agentLabel };
    }
  }

  if (detail.status === "succeeded") {
    if (current) {
      history = pushIfNew(history, current);
      current = undefined;
    }
  }

  return {
    progress,
    history,
    current
  };
}

function pushIfNew(
  list: AgentStageState[],
  stage: AgentStageState
): AgentStageState[] {
  if (!list.length || list[list.length - 1].id !== stage.id) {
    return [...list, stage];
  }
  return list;
}

