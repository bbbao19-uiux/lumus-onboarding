import { useState, useEffect, useCallback } from "react";
import {
  Sparkles, Trash2, Archive, GitMerge, ChevronDown, ChevronUp,
  RotateCcw, Copy, Clock, FileX, CheckCircle2, Loader2, AlertTriangle,
  ScanSearch, ArrowRight,
  type LucideIcon,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// ── Types ─────────────────────────────────────────────────────────────────────

type JunkCategory = "duplicate" | "outdated" | "junk";
type ActionTaken = "deleted" | "archived" | "merged";
type ScanState = "appearing" | "detected" | "scanning" | "done" | "clean";

interface JunkFile {
  id: string; name: string; type: string; size: string;
  category: JunkCategory; reason: string;
  similarTo?: string; lastAccessed?: string;
  action?: ActionTaken;
}

// ── Data ──────────────────────────────────────────────────────────────────────

const SCAN_RESULTS: JunkFile[] = [
  { id: "j1", name: "Retention On Platform - Copy.docx", type: "docx", size: "84 KB", category: "duplicate", reason: "Trùng nội dung 94% với file gốc", similarTo: "Retention On Platform.docx" },
  { id: "j2", name: "LUMI Brief_DRAFT_v1.md", type: "md", size: "12 KB", category: "duplicate", reason: "Phiên bản cũ, đã có bản cập nhật mới hơn", similarTo: "LUMI Product Brief.md" },
  { id: "j3", name: "Q2 Report - OLD.xlsx", type: "xlsx", size: "220 KB", category: "outdated", reason: "Không truy cập trong 90 ngày", lastAccessed: "14/04/2026" },
  { id: "j4", name: "strategy_notes_final_FINAL_v3.docx", type: "docx", size: "31 KB", category: "junk", reason: "Tên file có dấu hiệu bản nháp không được dọn (FINAL_v3)", lastAccessed: "02/06/2026" },
  { id: "j5", name: "~$temp_meeting_notes.docx", type: "docx", size: "4 KB", category: "junk", reason: "File tạm thời chưa được dọn dẹp" },
  { id: "j6", name: "Untitled Document (2).docx", type: "docx", size: "2 KB", category: "junk", reason: "File không có tiêu đề, nội dung trống", lastAccessed: "30/05/2026" },
];

const SCAN_STEPS = [
  "Đang lập chỉ mục tài liệu...",
  "So sánh nội dung trùng lặp...",
  "Kiểm tra lịch sử truy cập...",
  "Nhận diện file tạm & rác...",
  "Tổng hợp kết quả...",
];

// ── Helpers ───────────────────────────────────────────────────────────────────

const CAT: Record<JunkCategory, { label: string; icon: LucideIcon; color: string; bg: string; border: string }> = {
  duplicate: { label: "Trùng lặp", icon: Copy,   color: "text-amber-400", bg: "bg-amber-500/10",  border: "border-amber-500/20" },
  outdated:  { label: "Lỗi thời",  icon: Clock,   color: "text-blue-400",  bg: "bg-blue-500/10",   border: "border-blue-500/20" },
  junk:      { label: "File rác",  icon: FileX,   color: "text-red-400",   bg: "bg-red-500/10",    border: "border-red-500/20" },
};

function TypeTag({ type }: { type: string }) {
  const s: Record<string, string> = { docx: "bg-blue-500/15 text-blue-400", md: "bg-emerald-500/15 text-emerald-400", xlsx: "bg-green-500/15 text-green-400" };
  return <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${s[type] ?? "bg-gray-500/15 text-gray-400"}`}>{type.toUpperCase()}</span>;
}

// ── Detected banner (initial AI alert) ────────────────────────────────────────

function DetectedBanner({ onScan }: { onScan: () => void }) {
  const dups = SCAN_RESULTS.filter((f) => f.category === "duplicate").length;
  const old  = SCAN_RESULTS.filter((f) => f.category === "outdated").length;
  const junk = SCAN_RESULTS.filter((f) => f.category === "junk").length;

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
      className="px-4 py-3.5"
    >
      {/* AI message row */}
      <div className="flex items-start gap-3 mb-3.5">
        <div className="relative flex-none mt-0.5">
          <div className="w-7 h-7 rounded-lg bg-violet-500/20 flex items-center justify-center">
            <Sparkles size={13} className="text-violet-400" />
          </div>
          {/* Pulsing dot */}
          <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400" />
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-semibold text-white leading-snug">
            AI phát hiện <span className="text-amber-400">{SCAN_RESULTS.length} vấn đề tiềm ẩn</span> trong workspace
          </p>
          <p className="text-[10px] text-[#6b7280] mt-0.5 leading-relaxed">
            Phân tích nền hoàn tất. Một số tài liệu có thể gây lộn xộn workspace của bạn.
          </p>
        </div>
      </div>

      {/* Mini pill summary */}
      <div className="flex items-center gap-2 mb-3.5">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20">
          <Copy size={9} className="text-amber-400" />
          <span className="text-[10px] text-amber-300 font-medium">{dups} trùng lặp</span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/20">
          <Clock size={9} className="text-blue-400" />
          <span className="text-[10px] text-blue-300 font-medium">{old} lỗi thời</span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/20">
          <FileX size={9} className="text-red-400" />
          <span className="text-[10px] text-red-300 font-medium">{junk} file rác</span>
        </div>
      </div>

      {/* CTA */}
      <button
        onClick={onScan}
        className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#13151f] border border-violet-500/25 hover:border-violet-500/50 hover:bg-violet-600/10 transition-all group"
      >
        <div className="flex items-center gap-2">
          <ScanSearch size={13} className="text-violet-400" />
          <span className="text-[11px] font-medium text-[#c4b5fd]">Quét chi tiết để xem & xử lý</span>
        </div>
        <ArrowRight size={12} className="text-violet-500 group-hover:translate-x-0.5 transition-transform" />
      </button>
    </motion.div>
  );
}

// ── Scanning progress ─────────────────────────────────────────────────────────

function ScanningView({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const total = 2400;
    const stepDur = total / SCAN_STEPS.length;
    let elapsed = 0;
    const iv = setInterval(() => {
      elapsed += 70;
      setProgress(Math.min((elapsed / total) * 100, 100));
      setStep(Math.min(Math.floor(elapsed / stepDur), SCAN_STEPS.length - 1));
      if (elapsed >= total) { clearInterval(iv); onDone(); }
    }, 70);
    return () => clearInterval(iv);
  }, [onDone]);

  return (
    <div className="px-4 py-4 space-y-3.5">
      <div className="flex items-center gap-3">
        <div className="w-7 h-7 rounded-lg bg-violet-500/20 flex items-center justify-center flex-none">
          <Loader2 size={14} className="text-violet-400 animate-spin" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-medium text-white">Đang quét chi tiết workspace...</p>
          <p className="text-[10px] text-violet-400 mt-0.5 truncate">{SCAN_STEPS[step]}</p>
        </div>
        <span className="text-[10px] font-mono text-[#6b7280]">{Math.round(progress)}%</span>
      </div>

      <div className="h-1 bg-[#1e2235] rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-400"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.08 }}
        />
      </div>

      <div className="flex items-center gap-3">
        {SCAN_STEPS.map((s, i) => (
          <div key={i} className="flex items-center gap-1">
            {i < step
              ? <CheckCircle2 size={9} className="text-emerald-400 flex-none" />
              : i === step
                ? <Loader2 size={9} className="text-violet-400 animate-spin flex-none" />
                : <div className="w-2 h-2 rounded-full border border-[#374151] flex-none" />
            }
          </div>
        ))}
        <span className="text-[9px] text-[#4b5563] ml-1">Bước {step + 1}/{SCAN_STEPS.length}</span>
      </div>
    </div>
  );
}

// ── Summary stats ─────────────────────────────────────────────────────────────

function SummaryBar({ files }: { files: JunkFile[] }) {
  const active = files.filter((f) => !f.action);
  const totalKB = active.reduce((sum, f) => sum + parseFloat(f.size), 0);
  return (
    <div className="grid grid-cols-4 gap-2 px-3 pt-3 pb-2">
      {[
        { label: "Trùng lặp", v: active.filter((f) => f.category === "duplicate").length, color: "text-amber-400", bg: "bg-amber-500/10" },
        { label: "Lỗi thời",  v: active.filter((f) => f.category === "outdated").length,  color: "text-blue-400",  bg: "bg-blue-500/10" },
        { label: "File rác",  v: active.filter((f) => f.category === "junk").length,       color: "text-red-400",   bg: "bg-red-500/10" },
        { label: "Có thể thu", v: `~${Math.round(totalKB)} KB`, color: "text-emerald-400", bg: "bg-emerald-500/10" },
      ].map((s) => (
        <div key={s.label} className={`rounded-lg ${s.bg} px-2.5 py-2`}>
          <p className={`text-[13px] font-bold ${s.color}`}>{s.v}</p>
          <p className="text-[9px] text-[#6b7280] mt-0.5">{s.label}</p>
        </div>
      ))}
    </div>
  );
}

// ── Filter tabs ───────────────────────────────────────────────────────────────

type FilterTab = "all" | JunkCategory;

function FilterTabs({ active, set, counts }: { active: FilterTab; set: (t: FilterTab) => void; counts: Record<FilterTab, number> }) {
  const tabs: { id: FilterTab; label: string }[] = [
    { id: "all", label: "Tất cả" }, { id: "duplicate", label: "Trùng lặp" },
    { id: "outdated", label: "Lỗi thời" }, { id: "junk", label: "File rác" },
  ];
  return (
    <div className="flex items-center gap-0.5 px-3 pb-2">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => set(t.id)}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-medium transition-all ${
            active === t.id ? "bg-violet-600/25 text-violet-300 border border-violet-500/30" : "text-[#6b7280] hover:text-[#9ca3af] border border-transparent"
          }`}
        >
          {t.label}
          {counts[t.id] > 0 && (
            <span className={`text-[9px] px-1 rounded ${active === t.id ? "bg-violet-500/20 text-violet-300" : "bg-[#1e2235] text-[#6b7280]"}`}>{counts[t.id]}</span>
          )}
        </button>
      ))}
    </div>
  );
}

// ── File row ──────────────────────────────────────────────────────────────────

function JunkRow({ file, onAction }: { file: JunkFile; onAction: (id: string, a: ActionTaken) => void }) {
  const meta = CAT[file.category];
  const Icon = meta.icon;
  const [expanded, setExpanded] = useState(false);

  if (file.action) {
    const labels: Record<ActionTaken, string> = { deleted: "Đã xóa", archived: "Đã lưu trữ", merged: "Đã ghép" };
    return (
      <motion.div initial={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
        <div className="flex items-center gap-2 px-3 py-2 opacity-35">
          <CheckCircle2 size={11} className="text-emerald-400 flex-none" />
          <span className="text-[10px] text-[#9ca3af] line-through flex-1 truncate">{file.name}</span>
          <span className="text-[9px] text-emerald-400">{labels[file.action]}</span>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div layout className="border-b border-[#ffffff05] last:border-0">
      <div className="flex items-start gap-2.5 px-3 py-2.5 hover:bg-white/[0.02] transition-colors">
        <div className={`mt-0.5 w-6 h-6 rounded-md flex items-center justify-center flex-none ${meta.bg}`}>
          <Icon size={10} className={meta.color} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <p className="text-[11px] font-medium text-white truncate max-w-[190px]">{file.name}</p>
            <TypeTag type={file.type} />
            <span className="text-[9px] text-[#4b5563]">{file.size}</span>
          </div>
          <p className="text-[10px] text-[#6b7280] mt-0.5">{file.reason}</p>
          {file.similarTo && <p className="text-[9px] text-[#4b5563] mt-0.5">↳ tương tự: <span className="text-violet-400/70">{file.similarTo}</span></p>}
          {file.lastAccessed && <p className="text-[9px] text-[#4b5563] mt-0.5">Lần cuối: {file.lastAccessed}</p>}
        </div>
        <div className="flex items-center gap-1 flex-none">
          {file.category === "duplicate" && (
            <button onClick={() => onAction(file.id, "merged")}
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-indigo-500/15 border border-indigo-500/20 text-[9px] text-indigo-400 hover:bg-indigo-500/25 transition-colors">
              <GitMerge size={9} /> Ghép
            </button>
          )}
          <button onClick={() => onAction(file.id, "archived")} title="Lưu trữ"
            className="w-6 h-6 flex items-center justify-center rounded-md bg-[#1e2235] border border-[#ffffff0a] text-[#6b7280] hover:text-[#9ca3af] hover:border-[#ffffff18] transition-colors">
            <Archive size={10} />
          </button>
          <button onClick={() => onAction(file.id, "deleted")} title="Xóa"
            className="w-6 h-6 flex items-center justify-center rounded-md bg-red-500/10 border border-red-500/15 text-red-400/70 hover:text-red-400 hover:bg-red-500/20 transition-colors">
            <Trash2 size={10} />
          </button>
          <button onClick={() => setExpanded(!expanded)} className="w-5 h-5 flex items-center justify-center text-[#374151] hover:text-[#6b7280] transition-colors">
            {expanded ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden">
            <div className="mx-3 mb-2.5 px-3 py-2 rounded-lg bg-[#12141e] border border-[#ffffff06] text-[10px] text-[#6b7280] space-y-1">
              <p className="text-[#9ca3af] font-medium">Giải thích từ AI</p>
              {file.category === "duplicate" && <p>• Nội dung trùng cao. Gợi ý: ghép phiên bản — lịch sử sẽ hợp nhất, bản cũ lưu trữ 30 ngày.</p>}
              {file.category === "outdated" && <p>• File không hoạt động trong thời gian dài. Lưu trữ giúp dọn workspace nhưng vẫn tìm được trong 1 năm.</p>}
              {file.category === "junk" && <p>• Có dấu hiệu là file tạm hoặc nháp không được dọn. Có thể xóa hẳn hoặc di chuyển vào Archive.</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export function JunkScanner() {
  const [state, setState] = useState<ScanState>("appearing");
  const [files, setFiles] = useState<JunkFile[]>([]);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [collapsed, setCollapsed] = useState(false);

  // Simulate AI background detection completed on mount
  useEffect(() => {
    const t = setTimeout(() => setState("detected"), 900);
    return () => clearTimeout(t);
  }, []);

  const handleScan = useCallback(() => setState("scanning"), []);

  const handleAction = useCallback((id: string, action: ActionTaken) => {
    setFiles((prev) => {
      const updated = prev.map((f) => f.id === id ? { ...f, action } : f);
      const remaining = updated.filter((f) => !f.action);
      if (remaining.length === 0) setTimeout(() => setState("clean"), 500);
      return updated;
    });
  }, []);

  const handleBulk = useCallback((action: ActionTaken) => {
    setFiles((prev) => {
      const updated = prev.map((f) => {
        if (f.action) return f;
        if (filter !== "all" && f.category !== filter) return f;
        return { ...f, action };
      });
      if (updated.every((f) => f.action)) setTimeout(() => setState("clean"), 500);
      return updated;
    });
  }, [filter]);

  const activeFiles = files.filter((f) => !f.action);
  const filteredFiles = filter === "all" ? files : files.filter((f) => f.category === filter);
  const counts: Record<FilterTab, number> = {
    all: activeFiles.length,
    duplicate: activeFiles.filter((f) => f.category === "duplicate").length,
    outdated: activeFiles.filter((f) => f.category === "outdated").length,
    junk: activeFiles.filter((f) => f.category === "junk").length,
  };

  return (
    <div className="rounded-xl bg-[#1a1d2e] border border-[#ffffff08] overflow-hidden">

      {/* Header — always visible */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 border-b border-[#ffffff08]">
        <div className="flex-1 flex items-center gap-2 min-w-0">
          <p className="text-[11px] font-semibold text-white">Dọn dẹp workspace</p>
          {state === "done" && !collapsed && activeFiles.length > 0 && (
            <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/20 text-amber-400 font-medium">
              {activeFiles.length} chờ xử lý
            </span>
          )}
          {state === "detected" && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/20 text-amber-400 font-medium"
            >
              AI phát hiện vấn đề
            </motion.span>
          )}
        </div>
        {state === "done" && (
          <div className="flex items-center gap-1">
            <button onClick={() => { setState("detected"); setFiles([]); }} title="Quét lại"
              className="w-6 h-6 flex items-center justify-center rounded-md text-[#6b7280] hover:text-[#9ca3af] hover:bg-white/5 transition-colors">
              <RotateCcw size={10} />
            </button>
            <button onClick={() => setCollapsed(!collapsed)}
              className="w-6 h-6 flex items-center justify-center rounded-md text-[#6b7280] hover:text-[#9ca3af] hover:bg-white/5 transition-colors">
              {collapsed ? <ChevronDown size={10} /> : <ChevronUp size={10} />}
            </button>
          </div>
        )}
      </div>

      {/* Body */}
      <AnimatePresence mode="wait">

        {/* Appearing — skeleton/loading hint */}
        {state === "appearing" && (
          <motion.div key="appearing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="px-4 py-4 flex items-center gap-3">
            <div className="w-6 h-6 rounded-lg bg-[#1e2235] flex items-center justify-center flex-none">
              <Loader2 size={12} className="text-[#374151] animate-spin" />
            </div>
            <div className="flex-1 space-y-1.5">
              <div className="h-2.5 w-40 bg-[#1e2235] rounded animate-pulse" />
              <div className="h-2 w-28 bg-[#1a1d28] rounded animate-pulse" />
            </div>
          </motion.div>
        )}

        {/* Detected — AI already found issues */}
        {state === "detected" && (
          <motion.div key="detected" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <DetectedBanner onScan={handleScan} />
          </motion.div>
        )}

        {/* Scanning */}
        {state === "scanning" && (
          <motion.div key="scanning" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ScanningView onDone={() => { setFiles(SCAN_RESULTS); setState("done"); }} />
          </motion.div>
        )}

        {/* Done — results */}
        {state === "done" && !collapsed && (
          <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <SummaryBar files={files} />
            {/* Bulk actions */}
            <div className="flex items-center gap-2 px-3 pb-2">
              <span className="text-[9px] text-[#4b5563] uppercase tracking-wider">Hàng loạt:</span>
              <button onClick={() => handleBulk("archived")}
                className="flex items-center gap-1 px-2 py-1 rounded-md border border-[#ffffff0a] text-[9px] text-[#9ca3af] hover:text-white hover:border-[#ffffff18] bg-[#13151f] transition-colors">
                <Archive size={9} /> Lưu trữ tất cả
              </button>
              <button onClick={() => handleBulk("deleted")}
                className="flex items-center gap-1 px-2 py-1 rounded-md border border-red-500/15 text-[9px] text-red-400/70 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                <Trash2 size={9} /> Xóa tất cả
              </button>
            </div>
            <FilterTabs active={filter} set={setFilter} counts={counts} />
            <div className="border-t border-[#ffffff05] max-h-64 overflow-y-auto">
              <AnimatePresence>
                {filteredFiles.map((f) => <JunkRow key={f.id} file={f} onAction={handleAction} />)}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* Done + collapsed */}
        {state === "done" && collapsed && (
          <motion.div key="collapsed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="px-4 py-2.5 flex items-center gap-2 cursor-pointer" onClick={() => setCollapsed(false)}>
            <AlertTriangle size={11} className="text-amber-400 flex-none" />
            <span className="text-[10px] text-[#6b7280]">{activeFiles.length} tài liệu cần xử lý — nhấn để mở rộng</span>
          </motion.div>
        )}

        {/* Clean */}
        {state === "clean" && (
          <motion.div key="clean" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
            className="px-4 py-6 flex flex-col items-center gap-2 text-center">
            <div className="w-10 h-10 rounded-full bg-emerald-500/15 flex items-center justify-center">
              <CheckCircle2 size={20} className="text-emerald-400" />
            </div>
            <p className="text-[12px] font-semibold text-white">Workspace đã sạch!</p>
            <p className="text-[10px] text-[#6b7280]">Tất cả {SCAN_RESULTS.length} vấn đề đã được xử lý xong.</p>
            <button onClick={() => { setState("detected"); setFiles([]); }}
              className="mt-1 text-[10px] text-violet-400 hover:text-violet-300 transition-colors flex items-center gap-1">
              <RotateCcw size={10} /> Quét lại
            </button>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
