import { useEffect, useRef, useState } from "react";
import { Plus, Shuffle, Zap, ChevronDown, Send, Sparkles, Brain, Check } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { AgentSwarmView } from "./AgentSwarmView";
import { FastTaskView } from "./FastTaskView";

type ChatMode = "fast" | "thinking";

const MODES: { id: ChatMode; label: string; desc: string; icon: typeof Zap }[] = [
  { id: "fast", label: "Fast", desc: "Lumi tự làm từng bước — cho task đơn giản", icon: Zap },
  { id: "thinking", label: "Thinking", desc: "Biệt đội chuyên gia phân tích chuyên sâu", icon: Brain },
];

const SUGGESTIONS: Record<ChatMode, { id: string; text: string }[]> = {
  fast: [
    { id: "f1", text: "Viết email mời họp review sprint chiều thứ 6" },
    { id: "f2", text: "Tóm tắt RetentionStrategy.docx thành 5 ý chính" },
    { id: "f3", text: "Tổng hợp chi phí quảng cáo tháng 9 theo kênh" },
    { id: "f4", text: "Lập checklist onboarding cho nhân viên mới tuần đầu" },
  ],
  thinking: [
    { id: "t1", text: "StockFlow SaaS ($48K MRR, churn 5.8%): phân tích ROI và roadmap tăng trưởng 6 tháng" },
    { id: "t2", text: "So sánh HubSpot, Pipedrive và Salesforce cho startup" },
    { id: "t3", text: "Giảm churn xuống dưới 5% — kế hoạch 90 ngày" },
    { id: "t4", text: "Tăng trưởng 10x doanh thu với AI automation" },
  ],
};

export function AIChat() {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<ChatMode>("fast");
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [suggestions, setSuggestions] = useState(SUGGESTIONS.fast);
  const [active, setActive] = useState<{ query: string; mode: ChatMode } | null>(null);
  const modeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!modeMenuOpen) return;
    const close = (e: MouseEvent) => { if (!modeMenuRef.current?.contains(e.target as Node)) setModeMenuOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [modeMenuOpen]);

  const pickMode = (m: ChatMode) => {
    setMode(m);
    setSuggestions(SUGGESTIONS[m]);
    setModeMenuOpen(false);
  };

  const shuffle = () => setSuggestions((prev) => [...prev].sort(() => Math.random() - 0.5));

  const handleSubmit = () => {
    const q = input.trim();
    if (!q) return;
    setActive({ query: q, mode });
    setInput("");
  };

  const currentMode = MODES.find(m => m.id === mode)!;

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#0f1117] relative">
      <AnimatePresence mode="wait">
        {active ? (
          <motion.div
            key={active.mode}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex overflow-hidden"
          >
            {active.mode === "thinking" ? <AgentSwarmView query={active.query} /> : <FastTaskView query={active.query} />}
          </motion.div>
        ) : (
          <motion.div
            key="home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="flex-1 flex flex-col items-center justify-center"
          >
            {/* Top-right settings icon */}
            <div className="absolute top-4 right-4">
              <button className="w-8 h-8 flex items-center justify-center rounded-lg text-[#4b5563] hover:text-white hover:bg-white/5 transition-colors">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="3"/>
                  <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/>
                </svg>
              </button>
            </div>

            {/* Centered content */}
            <div className="w-full max-w-[600px] px-6 flex flex-col items-center">
              <h1 className="text-[40px] font-bold text-white text-center mb-8 leading-tight">
                Tôi có thể giúp gì<br />cho bạn?
              </h1>

              {/* Input box */}
              <div className="w-full bg-[#16171f] border border-[#ffffff10] rounded-2xl px-4 py-3 shadow-xl">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                  placeholder="Nhắn với Lumi AI..."
                  className="w-full bg-transparent text-[14px] text-white placeholder:text-[#4b5563] outline-none"
                />
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-2">
                    <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#ffffff10] text-[11px] text-[#9ca3af] hover:text-white hover:border-[#ffffff20] transition-colors">
                      <Plus size={12} />
                    </button>
                    <div ref={modeMenuRef} className="relative">
                      <button onClick={() => setModeMenuOpen(o => !o)} title="Chọn mode"
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] transition-colors ${
                          modeMenuOpen ? "border-violet-500/40 text-white" : "border-[#ffffff10] text-[#9ca3af] hover:text-white hover:border-[#ffffff20]"}`}>
                        <currentMode.icon size={11} />
                        <span>{currentMode.label}</span>
                        <ChevronDown size={10} className={`transition-transform ${modeMenuOpen ? "rotate-180" : ""}`} />
                      </button>
                      <AnimatePresence>
                        {modeMenuOpen && (
                          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.15 }}
                            className="absolute left-0 top-full mt-1.5 w-64 p-1 rounded-xl bg-[#1a1d2e] border border-[#ffffff12] shadow-2xl z-20">
                            {MODES.map(m => (
                              <button key={m.id} onClick={() => pickMode(m.id)}
                                className={`w-full flex items-start gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${m.id === mode ? "bg-violet-500/15" : "hover:bg-white/5"}`}>
                                <m.icon size={13} className={`flex-none mt-0.5 ${m.id === mode ? "text-violet-300" : "text-[#6b7280]"}`} />
                                <span className="flex-1 min-w-0">
                                  <span className="block text-[12px] font-medium text-white">{m.label}</span>
                                  <span className="block text-[10px] text-[#6b7280] leading-snug">{m.desc}</span>
                                </span>
                                {m.id === mode && <Check size={12} className="flex-none mt-0.5 text-violet-300" />}
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                  <button
                    onClick={handleSubmit}
                    disabled={!input.trim()}
                    className="w-8 h-8 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                  >
                    <Send size={13} className="text-white" />
                  </button>
                </div>
              </div>

              {/* Agent Swarm hint */}
              {input.trim() && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="w-full mt-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-violet-500/8 border border-violet-500/15"
                >
                  <currentMode.icon size={10} className="text-violet-400 flex-none" />
                  <p className="text-[10px] text-violet-400/80">
                    {mode === "fast"
                      ? "Nhấn Enter — Lumi sẽ lên kế hoạch và làm từng bước"
                      : "Nhấn Enter để khởi động Biệt đội chuyên gia phân tích phối hợp"}
                  </p>
                </motion.div>
              )}

              {/* Suggestions */}
              <div className="w-full mt-5">
                <div className="flex items-center justify-between mb-2.5">
                  <p className="text-[11px] text-[#4b5563] uppercase tracking-wider">Suggestions · {currentMode.label}</p>
                  <button onClick={shuffle} className="flex items-center gap-1.5 text-[11px] text-[#6b7280] hover:text-white transition-colors">
                    <Shuffle size={11} /> Shuffle
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {suggestions.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setInput(s.text)}
                      className="flex items-center gap-2.5 p-3 rounded-xl bg-[#16171f] border border-[#ffffff0a] text-[12px] text-[#9ca3af] hover:text-white hover:border-[#ffffff14] hover:bg-[#1c1d28] transition-all text-left"
                    >
                      <div className="w-5 h-5 rounded-md bg-violet-500/20 flex items-center justify-center flex-none">
                        <Sparkles size={10} className="text-violet-400" />
                      </div>
                      {s.text}
                    </button>
                  ))}
                </div>
              </div>

              <p className="mt-6 text-[10px] text-[#374151]">Lumi AI có thể mắc lỗi. Hãy kiểm tra thông tin quan trọng.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
