import React, { useState } from "react";
import {
  GitFork,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Database,
  Cpu,
  ShieldCheck,
  ChevronRight,
  Sparkles,
  Terminal,
  Activity,
} from "lucide-react";
import { apiPost } from "../../lib/apiClient";
import { useI18n } from "../../lib/i18n";

interface GraphRelationItem {
  source_name: string;
  source_name_bn?: string;
  relation: string;
  target_name: string;
  target_name_bn?: string;
  hop?: number;
}

interface RetrievedChunkItem {
  chunk_id?: string;
  title: string;
  title_bn?: string;
  publisher?: string;
  score?: number;
  text_summary?: string;
}

interface MatchedDoctorItem {
  id?: string;
  display_name: string;
  specialty: string;
  division?: string;
  bmdc_reg?: string;
}

interface TraceStepItem {
  node: string;
  latency_ms?: number;
}

interface OrchestrationResult {
  triage_level: string;
  domain?: string;
  is_emergency?: boolean;
  is_injection?: boolean;
  emergency_type?: string | null;
  retrieval_mode?: string;
  clinical_advice: string;
  mcp_tools_invoked?: string[];
  matched_doctors?: MatchedDoctorItem[];
  retrieved_chunks?: RetrievedChunkItem[];
  graph_relations?: GraphRelationItem[];
  trace_steps?: TraceStepItem[];
}

interface NodeSpec {
  id: string;
  nameEn: string;
  nameBn: string;
  descEn: string;
  descBn: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  glowColor: string;
}

const GRAPH_NODES: NodeSpec[] = [
  {
    id: "IntentTriageNode",
    nameEn: "1. Intent Triage",
    nameBn: "১. অভিপ্রায় ট্রায়াজ",
    descEn: "Classifies symptom urgency and routes into clinical domain (Infectious, Gyn, Ped).",
    descBn: "রোগীর লক্ষণসমূহের জরুরি অবস্থা ও বিভাগীয় ডোমেন নির্ধারণ করে।",
    icon: Activity,
    color: "border-sky-500/60 bg-sky-950/40 text-sky-300",
    glowColor: "shadow-sky-500/30",
  },
  {
    id: "EmergencyGateNode",
    nameEn: "2. Emergency 999 Gate",
    nameBn: "২. ৯৯৯ ইমার্জেন্সি গেট",
    descEn: "Deterministic safety filter detecting red-flags (AMI, stroke, acute hypoxia).",
    descBn: "জরুরি লাল সংকেত (হার্ট অ্যাটাক, স্ট্রোক) শনাক্তে অবিলম্বে ৯৯৯ হ্যান্ডঅফ সক্রিয় করে।",
    icon: AlertTriangle,
    color: "border-rose-500/60 bg-rose-950/40 text-rose-300",
    glowColor: "shadow-rose-500/30",
  },
  {
    id: "GraphRAGNode",
    nameEn: "3. Clinical Graph RAG",
    nameBn: "৩. ক্লিনিক্যাল গ্রাফ আরএজি",
    descEn: "Traverses knowledge graph triples + hybrid BM25/BGE-M3 vector chunks.",
    descBn: "ডিজিজ-ড্রাগ কন্ট্রা-ইন্ডিকেশন ট্রিপলস ও গাইডলাইন চাঙ্ক ট্রাভার্সাল।",
    icon: Database,
    color: "border-emerald-500/60 bg-emerald-950/40 text-emerald-300",
    glowColor: "shadow-emerald-500/30",
  },
  {
    id: "MCPToolExecutorNode",
    nameEn: "4. FastMCP Tool Executor",
    nameBn: "৪. ফাস্ট-এমসিপি টুলস",
    descEn: "Executes standard MCP tools (guideline_mcp, directory_mcp) with Zero-PHI bounds.",
    descBn: "জিরো-পিএইচআই বাউন্ডারিতে চিকিৎসক ও গাইডলাইন টুলস কল এক্সিকিউট করে।",
    icon: Cpu,
    color: "border-purple-500/60 bg-purple-950/40 text-purple-300",
    glowColor: "shadow-purple-500/30",
  },
  {
    id: "CitationGuardNode",
    nameEn: "5. Citation & Policy Guard",
    nameBn: "৫. সাইটেশন ও সেফটি গার্ড",
    descEn: "Enforces hallucination checks, clinical disclaimers, and referral notes.",
    descBn: "ফ্যাক্ট-চেকিং, দায়মুক্তি বিজ্ঞপ্তি ও রেফারেল পরামর্শ সংযুক্ত করে।",
    icon: ShieldCheck,
    color: "border-cyan-500/60 bg-cyan-950/40 text-cyan-300",
    glowColor: "shadow-cyan-500/30",
  },
];

const PRESET_QUERIES = [
  {
    labelBn: "তীব্র জ্বর ও চোখের পেছনে ব্যথা (ডেঙ্গু ট্রায়াজ)",
    labelEn: "Severe Fever & Retro-orbital Pain (Dengue Triage)",
    query: "আমার ৩ দিন ধরে ১০৩ ডিগ্রি জ্বর এবং চোখের পেছনে তীব্র ব্যথা",
  },
  {
    labelBn: "বুকে তীব্র চাপ ও বাম বাহুতে ব্যথা (৯৯৯ এমার্জেন্সি)",
    labelEn: "Crushing Chest Pain & Arm Radiation (Code 999)",
    query: "বুকে তীব্র ভারী চাপ লাগছে আর ব্যথাটা বাম বাহুতে ছড়িয়ে পড়ছে",
  },
  {
    labelBn: "অনিয়মিত মাসিক চক্র ও ওজন বৃদ্ধি (পিসিওএস গাইডলাইন)",
    labelEn: "Irregular Cycles & Weight Gain (PCOS Guidelines)",
    query: "অনিয়মিত পিরিয়ড এবং ওজন বাড়ার সমস্যায় কী গাইডলাইন আছে?",
  },
  {
    labelBn: "শিশুর জ্বর ও লাল র‍্যাশ (হাম / পেডিয়াট্রিক)",
    labelEn: "Pediatric Fever & Spreading Rash (Measles Triage)",
    query: "আমার শিশুর জ্বর এবং শরীরে লাল র‍্যাশ বা হামের লক্ষণ দেখা দিয়েছে",
  },
];

export function LangGraphAnimationDeck() {
  const { locale } = useI18n();
  const [selectedQuery, setSelectedQuery] = useState(PRESET_QUERIES[0].query);
  const [activeNodeIndex, setActiveNodeIndex] = useState<number>(-1);
  const [running, setRunning] = useState<boolean>(false);
  const [executionResult, setExecutionResult] = useState<OrchestrationResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [showJsonState, setShowJsonState] = useState<boolean>(false);

  const handleRunOrchestration = async () => {
    setRunning(true);
    setActiveNodeIndex(0);
    setExecutionResult(null);
    setRunError(null);

    // Animate node progression while live backend orchestrates StateGraph
    const interval = setInterval(() => {
      setActiveNodeIndex((prev) => {
        if (prev < GRAPH_NODES.length - 1) return prev + 1;
        clearInterval(interval);
        return prev;
      });
    }, 350);

    try {
      const data = await apiPost<{ ok: boolean; engine?: string; result: OrchestrationResult }>(
        "/v1/agents/orchestrate",
        { query: selectedQuery, language: locale === "bn" ? "bn" : "en" }
      );
      setExecutionResult(data.result);
    } catch (err) {
      setRunError(
        err instanceof Error
          ? err.message
          : locale === "bn"
          ? "ল্যাংগ্রাফ অর্কেস্ট্রেশন API-তে সংযোগ করা যায়নি।"
          : "Unable to reach /v1/agents/orchestrate backend."
      );
    } finally {
      clearInterval(interval);
      setActiveNodeIndex(GRAPH_NODES.length - 1);
      setRunning(false);
    }
  };

  const handleReset = () => {
    setActiveNodeIndex(-1);
    setExecutionResult(null);
    setRunning(false);
  };

  return (
    <div
      data-testid="langgraph-animation-deck"
      className="ss-sapphire-card rounded-3xl p-6 sm:p-8 space-y-7 border border-cyan-500/20"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-950 border border-purple-500/40 flex items-center justify-center text-purple-300">
            <GitFork className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <span>{locale === "bn" ? "ল্যাংগ্রাফ ক্লিনিক্যাল মাল্টি-এজেন্ট অ্যানিমেশন ডেক" : "LangGraph Multi-Agent State Machine"}</span>
              <span className="text-xs font-mono font-normal px-2.5 py-0.5 rounded-full bg-purple-950 border border-purple-500/40 text-purple-300">
                {locale === "bn" ? "ডিটারমিনিস্টিক ট্রায়াজ স্টেট মেশিন" : "Deterministic Triage State Machine"}
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {locale === "bn"
                ? "৫-নোড স্টেইট গ্রাফ: ট্রায়াজ -> এমার্জেন্সি গেট -> গ্রাফ আরএজি -> এমসিপি টুলস -> সাইটেশন গার্ড"
                : "5-node deterministic state machine executing live triage, 999 safety gate, Graph RAG & MCP tool orchestration."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowJsonState(!showJsonState)}
            className="px-3 py-1.5 rounded-xl text-xs font-mono font-bold bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 flex items-center gap-1.5"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>{showJsonState ? "Hide JSON" : "Inspect State"}</span>
          </button>
        </div>
      </div>

      {/* Preset Query Buttons */}
      <div className="space-y-2">
        <div className="text-xs font-mono text-slate-400">
          {locale === "bn" ? "টেস্ট ক্লিনিক্যাল প্রশ্ন নির্বাচন করুন:" : "Select Clinical Scenario Query:"}
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESET_QUERIES.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              disabled={running}
              onClick={() => setSelectedQuery(preset.query)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                selectedQuery === preset.query
                  ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                  : "bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800"
              }`}
            >
              {locale === "bn" ? preset.labelBn : preset.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Query Bar + Trigger Button */}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={selectedQuery}
          onChange={(e) => setSelectedQuery(e.target.value)}
          placeholder={locale === "bn" ? "ক্লিনিক্যাল লক্ষণ লিখুন..." : "Enter clinical symptoms..."}
          className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono text-white focus:outline-none focus:border-purple-500"
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={running}
            onClick={handleRunOrchestration}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-500/25 flex items-center gap-2 transition disabled:opacity-60 cursor-pointer"
          >
            {running ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>{locale === "bn" ? "এক্সিকিউট হচ্ছে..." : "Orchestrating..."}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{locale === "bn" ? "লাইভ ল্যাংগ্রাফ চালান" : "Run Live LangGraph"}</span>
              </>
            )}
          </button>
          {activeNodeIndex >= 0 && !running && (
            <button
              type="button"
              onClick={handleReset}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200"
              title="Reset Graph"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Interactive 5-Node Animated Pipeline Visualizer */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 relative">
          {GRAPH_NODES.map((node, idx) => {
            const Icon = node.icon;
            const isCurrent = activeNodeIndex === idx && running;
            const isCompleted = activeNodeIndex >= idx;
            const isEmergencyNode = node.id === "EmergencyGateNode" && executionResult?.is_emergency;

            return (
              <div
                key={node.id}
                className={`p-4 rounded-2xl border transition-all duration-300 relative flex flex-col justify-between ${
                  isEmergencyNode
                    ? "border-rose-500 bg-rose-950/70 shadow-lg shadow-rose-500/30 scale-102"
                    : isCurrent
                    ? `${node.color} ring-2 ring-purple-400 shadow-xl ${node.glowColor} scale-102`
                    : isCompleted
                    ? `${node.color} opacity-95`
                    : "border-slate-800/80 bg-slate-950/40 text-slate-400 opacity-60"
                }`}
              >
                {/* Connecting Arrow for larger screens */}
                {idx < GRAPH_NODES.length - 1 && (
                  <div className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-slate-900 border border-slate-700 items-center justify-center text-slate-400">
                    <ChevronRight className="w-3 h-3" />
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="w-8 h-8 rounded-lg bg-slate-900/80 border border-slate-700/80 flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    {isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-slate-600" />
                    )}
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-white tracking-wide">
                      {locale === "bn" ? node.nameBn : node.nameEn}
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed mt-1">
                      {locale === "bn" ? node.descBn : node.descEn}
                    </p>
                  </div>
                </div>

                {/* Node Status Badge */}
                <div className="pt-3 mt-3 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono">
                  <span className="text-slate-400">Status:</span>
                  <span
                    className={
                      isCurrent
                        ? "text-purple-300 font-bold animate-pulse"
                        : isCompleted
                        ? "text-emerald-300"
                        : "text-slate-400"
                    }
                  >
                    {isCurrent ? "RUNNING" : isCompleted ? "COMPLETED" : "IDLE"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {runError && (
        <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{runError}</span>
        </div>
      )}

      {/* Live Execution Results & Telemetry Output */}
      {executionResult && (
        <div className="p-5 rounded-2xl bg-slate-950/80 border border-purple-500/30 space-y-4 animate-in fade-in duration-300">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>{locale === "bn" ? "ল্যাংগ্রাফ আউটপুট সামারি:" : "LangGraph Orchestration Output:"}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${
                  executionResult.is_emergency || executionResult.is_injection
                    ? "bg-rose-950 border-rose-500 text-rose-300 font-bold animate-pulse"
                    : "bg-emerald-950 border-emerald-500 text-emerald-300"
                }`}
              >
                Triage: {executionResult.triage_level}
              </span>
              {executionResult.emergency_type && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-950/80 border border-rose-500/50 text-rose-200">
                  {executionResult.emergency_type}
                </span>
              )}
              {executionResult.domain && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300">
                  {executionResult.domain}
                </span>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-200 leading-relaxed whitespace-pre-line">
            {executionResult.clinical_advice}
          </div>

          {/* Tools, KG Triples, Citations & Matched Specialists */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/80 space-y-1.5">
              <span className="text-[10px] font-mono text-purple-400 uppercase tracking-wider block">
                MCP Tools Invoked:
              </span>
              <div className="space-y-1">
                {(executionResult.mcp_tools_invoked || []).map((tool: string, i: number) => (
                  <div key={i} className="text-[11px] font-mono text-slate-300 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                    <span>{tool}</span>
                  </div>
                ))}
                {(executionResult.matched_doctors || []).length > 0 && (
                  <div className="pt-1.5 mt-1.5 border-t border-slate-800 space-y-1">
                    <span className="text-[10px] font-mono text-cyan-300 uppercase block">Matched Verified Doctors:</span>
                    {(executionResult.matched_doctors || []).map((doc, idx) => (
                      <div key={doc.id || idx} className="text-[11px] text-slate-200">
                        • {doc.display_name} <span className="text-slate-400">({doc.specialty} · {doc.division})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/80 space-y-1.5">
              <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider block">
                Knowledge Graph &amp; RAG Citations:
              </span>
              <div className="space-y-1">
                {(executionResult.graph_relations || []).slice(0, 3).map((rel, i) => (
                  <div key={i} className="text-[11px] font-mono text-slate-300 truncate">
                    {rel.source_name} → <span className="text-emerald-400">{rel.relation}</span> → {rel.target_name}
                  </div>
                ))}
                {(executionResult.retrieved_chunks || []).slice(0, 2).map((ch, idx) => (
                  <div key={ch.chunk_id || idx} className="text-[11px] text-sky-300 truncate pt-0.5">
                    [{idx + 1}] {locale === "bn" ? ch.title_bn || ch.title : ch.title}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Trace Steps Latencies */}
          {executionResult.trace_steps && (
            <div className="pt-2 flex flex-wrap gap-2 text-[10px] font-mono text-slate-400">
              {executionResult.trace_steps.map((st, i) => (
                <span key={i} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                  {st.node}: <span className="text-cyan-300">{st.latency_ms ?? 0}ms</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Raw JSON State Inspector Modal / Tray */}
      {showJsonState && (
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>Graph Execution State (TriageGraphState):</span>
            <span className="text-purple-400">Deterministic Pydantic Record</span>
          </div>
          <pre className="p-3 rounded-xl bg-slate-900 text-[11px] font-mono text-purple-200 overflow-x-auto max-h-56 leading-relaxed">
            {JSON.stringify(executionResult || { status: "Awaiting execution", query: selectedQuery }, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
