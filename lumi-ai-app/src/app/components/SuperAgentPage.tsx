import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Bot, Send, Zap, CheckCircle2, Loader2, Circle, ArrowLeft, MessageSquare, Sparkles, Database, Mic2, ScanLine } from "lucide-react";
import { PixelAvatar, P_BASE, P_GLASSES, P_HAT, P_SPIKY, P_BEARD, P_BANG, type PGrid, type AColors } from "./PixelAvatar";

// ── Model ─────────────────────────────────────────────────────────────────────

interface SuperAgent {
  id: string;
  name: string;
  role: string;
  desc: string;
  skills: string[];
  sources: string[];
  tone: string;
  p: PGrid;
  c: AColors;
  greeting: string;
  replies: string[];
  isNew?: boolean;
}

const PRESETS: SuperAgent[] = [
  { id: "sa1", name: "Care Pilot", role: "Trợ lý chăm sóc khách hàng", desc: "Trả lời email và tin nhắn khách hàng về đơn hàng, đổi trả.",
    skills: ["Trả lời email", "Tra cứu đơn hàng", "Xử lý khiếu nại"], sources: ["Gmail CSKH", "CRM"], tone: "Thân thiện",
    p: P_BASE, c: { bg:"#0d1a2a", sk:"#f5d5b0", ha:"#2563eb", ey:"#1a1a2a", mo:"#c07050" },
    greeting: "Chào bạn, mình là Care Pilot. Bạn cần mình trả lời khách nào hôm nay?",
    replies: ["Mình đã soạn bản trả lời cho khách: xin lỗi vì giao trễ, kèm mã giảm 10% cho đơn sau. Bạn duyệt để mình gửi nhé?", "Đơn #LM-2041 đang ở kho Bình Dương, dự kiến giao ngày mai trước 12:00."] },
  { id: "sa2", name: "Sales Lens", role: "Phân tích doanh số", desc: "Tổng hợp doanh số tuần, phát hiện kênh tăng/giảm bất thường.",
    skills: ["Báo cáo tuần", "So sánh kỳ trước", "Cảnh báo bất thường"], sources: ["Google Sheets doanh số", "CRM"], tone: "Ngắn gọn",
    p: P_GLASSES, c: { bg:"#0d1f12", sk:"#e8c49a", ha:"#1a1a1a", ey:"#1a1a1a", mo:"#b06040", gl:"#34d399" },
    greeting: "Sales Lens đây. Bạn muốn xem doanh số kỳ nào?",
    replies: ["Doanh số tuần 40: $86K, +8% so với tuần trước. Kênh affiliate tăng mạnh nhất (+22%).", "Cảnh báo: Facebook Ads giảm 15% chuyển đổi từ thứ 4 — nên kiểm tra lại creative."] },
  { id: "sa3", name: "Content Spark", role: "Viết content marketing", desc: "Viết bài fanpage, email marketing đúng giọng thương hiệu.",
    skills: ["Bài fanpage", "Email marketing", "Gợi ý hashtag"], sources: ["Brand guideline", "Tài liệu phòng ban"], tone: "Hài hước",
    p: P_BANG, c: { bg:"#1a0d1a", sk:"#f5cfe5", ha:"#9b59b6", ey:"#3d1a3d", mo:"#d070a0" },
    greeting: "Hello! Content Spark sẵn sàng. Hôm nay mình viết gì cho fanpage?",
    replies: ["Bản nháp: \"Thứ 2 không đáng sợ khi có Lumi lo hết việc vặt 😎 Thử ngay hôm nay!\" — kèm 3 hashtag #LumiAI #WorkSmart #Monday.", "Mình viết thêm 2 phiên bản ngắn hơn để bạn A/B test nhé."] },
  { id: "sa4", name: "Talent Scout", role: "Sàng lọc ứng viên", desc: "Đọc CV, chấm điểm theo JD và lên lịch phỏng vấn.",
    skills: ["Chấm điểm CV", "So khớp JD", "Lên lịch phỏng vấn"], sources: ["TopCV", "Google Calendar"], tone: "Chuyên nghiệp",
    p: P_HAT, c: { bg:"#1f1f0d", sk:"#fce5c5", ha:"#e8d44d", ey:"#2d1800", mo:"#c07050" },
    greeting: "Talent Scout xin chào. Bạn đang tuyển vị trí nào?",
    replies: ["Trong 24 CV mới, 5 ứng viên đạt trên 80 điểm so với JD Product Designer. Top 1: Nguyễn Minh Anh (91 điểm).", "Mình đã đề xuất lịch phỏng vấn thứ 5, 10:00–12:00 cho 3 ứng viên đầu."] },
  { id: "sa5", name: "Ledger Bot", role: "Đối soát kế toán", desc: "Đối chiếu hoá đơn với sổ sách, phát hiện khoản lệch.",
    skills: ["Đối chiếu hoá đơn", "Phát hiện sai lệch", "Xuất báo cáo"], sources: ["Phần mềm kế toán", "Gmail hoá đơn"], tone: "Chuyên nghiệp",
    p: P_BEARD, c: { bg:"#0d1a1a", sk:"#b8d4c8", ha:"#004d40", ey:"#001a10", mo:"#406050", ex:"#00695c" },
    greeting: "Ledger Bot sẵn sàng đối soát. Bạn muốn kiểm tra tháng nào?",
    replies: ["Tháng 9: 142 hoá đơn, khớp 139. Có 3 khoản lệch tổng $420 — chủ yếu từ hoá đơn SEO agency.", "Mình đã xuất file đối soát chi tiết, bạn xem trong mục Tài liệu nhé."] },
  { id: "sa6", name: "Sprint Captain", role: "Quản lý dự án", desc: "Theo dõi tiến độ sprint, nhắc deadline, tổng hợp standup.",
    skills: ["Tổng hợp standup", "Nhắc deadline", "Báo cáo sprint"], sources: ["Jira", "Slack"], tone: "Ngắn gọn",
    p: P_SPIKY, c: { bg:"#200d12", sk:"#ffd5b8", ha:"#c0392b", ey:"#1a0a08", mo:"#e06050" },
    greeting: "Sprint Captain đây. Cần mình tổng hợp gì cho team?",
    replies: ["Sprint 15: 6/12 task xong, 2 task có nguy cơ trễ (LUMI-88, LUMI-91).", "Mình đã nhắc anh C về LUMI-91 trên Slack, deadline thứ 6."] },
];

const SOURCE_CHIPS = ["Tài liệu phòng ban", "Gmail", "CRM / HubSpot", "Google Sheets"];
const TONE_CHIPS = ["Thân thiện", "Chuyên nghiệp", "Ngắn gọn", "Hài hước"];
const EXAMPLES = [
  "Agent trả lời email khách hàng về đơn hàng",
  "Agent viết content cho fanpage",
  "Agent lọc CV ứng viên Designer",
  "Agent tổng hợp báo cáo doanh số tuần",
];

const LOOKS: { p: PGrid; c: AColors }[] = [
  { p: P_BASE,    c: { bg:"#140d2a", sk:"#f0d5c0", ha:"#7c3aed", ey:"#1a1a2a", mo:"#b07060" } },
  { p: P_GLASSES, c: { bg:"#0d1a2a", sk:"#e8c5a0", ha:"#0ea5e9", ey:"#111", mo:"#a05030", gl:"#a78bfa" } },
  { p: P_SPIKY,   c: { bg:"#1a0d05", sk:"#f5d5b0", ha:"#f97316", ey:"#1a0a05", mo:"#a04020" } },
  { p: P_HAT,     c: { bg:"#0d1f12", sk:"#fce5c5", ha:"#10b981", ey:"#2d1800", mo:"#c07050" } },
];

/** Turns the user's description into an agent spec (scripted — keyword based). */
function draftAgent(desc: string, source: string, tone: string, n: number): SuperAgent {
  const look = LOOKS[n % LOOKS.length]!;
  const base = (() => {
    if (/email|khách hàng|cskh|support|đơn hàng/i.test(desc)) return { name: "Mail Pilot", role: "Trả lời email khách hàng", skills: ["Phân loại email", "Soạn trả lời", "Tra cứu đơn hàng", "Chuyển ca khó cho người"] };
    if (/content|bài viết|fanpage|marketing|social/i.test(desc)) return { name: "Post Maker", role: "Viết content fanpage", skills: ["Viết bài đăng", "Gợi ý hình ảnh", "Lên lịch đăng", "Gợi ý hashtag"] };
    if (/cv|ứng viên|tuyển/i.test(desc)) return { name: "CV Sieve", role: "Lọc CV ứng viên", skills: ["Đọc CV", "Chấm điểm theo JD", "Tóm tắt ứng viên", "Gửi lời mời phỏng vấn"] };
    if (/doanh số|báo cáo|sales|số liệu/i.test(desc)) return { name: "Weekly Lens", role: "Báo cáo doanh số tuần", skills: ["Gom số liệu", "So sánh tuần trước", "Vẽ biểu đồ", "Gửi báo cáo thứ 2"] };
    return { name: "My Agent", role: "Trợ lý tuỳ chỉnh", skills: ["Hiểu yêu cầu", "Tra cứu tài liệu", "Soạn kết quả", "Báo cáo lại"] };
  })();
  return {
    id: `new-${Date.now()}`,
    ...base,
    desc,
    sources: [source],
    tone,
    ...look,
    isNew: true,
    greeting: `Chào bạn, mình là ${base.name} — ${base.role.toLowerCase()}. Mình dùng dữ liệu từ ${source} và nói chuyện theo giọng ${tone.toLowerCase()}. Bạn muốn mình làm gì trước?`,
    replies: [
      `Đã rõ! Mình vừa kiểm tra ${source} và chuẩn bị xong bản nháp đầu tiên. Bạn xem qua giúp mình nhé.`,
      `Xong rồi. Nếu bạn muốn, mình có thể tự làm việc này mỗi sáng thứ 2 và gửi kết quả cho bạn.`,
      `Mình ghi nhận góp ý và sẽ áp dụng từ lần sau.`,
    ],
  };
}

// ── Build card (scan & assemble animation) ────────────────────────────────────

const BUILD_PHASES = [
  "Phân tích yêu cầu",
  "Quét dữ liệu phòng ban",
  "Tạo avatar & tính cách",
  "Gắn kỹ năng",
  "Kết nối nguồn dữ liệu",
  "Chạy thử 3 câu hỏi mẫu",
];
const TICK_MS = 110;
const TICKS_PER_PHASE = 11;
const BUILD_TICKS = BUILD_PHASES.length * TICKS_PER_PHASE;

function BuildCard({ agent, onDone, onTry }: { agent: SuperAgent; onDone: () => void; onTry: () => void }) {
  const [tick, setTick] = useState(0);
  const doneRef = useRef(false);

  useEffect(() => {
    const iv = setInterval(() => setTick(t => {
      if (t >= BUILD_TICKS) { clearInterval(iv); return t; }
      return t + 1;
    }), TICK_MS);
    return () => clearInterval(iv);
  }, []);

  const done = tick >= BUILD_TICKS;
  useEffect(() => {
    if (done && !doneRef.current) { doneRef.current = true; onDone(); }
  }, [done, onDone]);

  const phase = Math.min(Math.floor(tick / TICKS_PER_PHASE), BUILD_PHASES.length);
  const within = (p: number) => Math.max(0, Math.min(1, (tick - p * TICKS_PER_PHASE) / TICKS_PER_PHASE));
  const avatarRows = Math.round(within(2) * 8);
  const skillsShown = Math.ceil(within(3) * agent.skills.length);
  const showName = phase >= 2;
  const showSources = phase >= 4;
  const tested = phase >= 5 ? Math.ceil(within(5) * 3) : 0;

  return (
    <div className={`relative rounded-2xl border overflow-hidden transition-colors duration-700 ${done ? "border-emerald-500/40 bg-[#0b1210]" : "border-violet-500/30 bg-[#0d0e18]"}`}
      style={{ boxShadow: done ? "0 0 32px rgba(52,211,153,0.12)" : "0 0 32px rgba(139,92,246,0.12)" }}>
      <style>{`@keyframes sa-scan{0%{top:-10%}100%{top:105%}}.sa-beam{animation:sa-scan 1.6s ease-in-out infinite}`}</style>
      <div className="flex gap-4 p-4">
        {/* Avatar being scanned */}
        <div className="relative w-28 h-28 rounded-xl overflow-hidden flex-none flex items-center justify-center"
          style={{ background: done ? agent.c.bg : "#0a0b14",
            backgroundImage: done ? undefined : "linear-gradient(rgba(139,92,246,0.08) 1px,transparent 1px),linear-gradient(90deg,rgba(139,92,246,0.08) 1px,transparent 1px)",
            backgroundSize: "12px 12px" }}>
          <PixelAvatar p={agent.p} c={agent.c} size={80} rows={phase < 2 ? 0 : avatarRows}/>
          {!done && (
            <div className="sa-beam absolute inset-x-0 h-6 pointer-events-none"
              style={{ background: "linear-gradient(180deg,transparent,rgba(167,139,250,0.35),transparent)", borderBottom: "1px solid rgba(196,181,253,0.8)" }}/>
          )}
          {done && (
            <motion.span initial={{ scale:0 }} animate={{ scale:1 }} className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-emerald-500 text-[8px] font-bold text-[#04130c]">
              SẴN SÀNG
            </motion.span>
          )}
        </div>

        {/* Spec assembling */}
        <div className="flex-1 min-w-0 space-y-2">
          <div className="h-10">
            {showName ? (
              <motion.div initial={{ opacity:0, x:-6 }} animate={{ opacity:1, x:0 }}>
                <p className="text-[15px] font-bold text-white leading-tight">{agent.name}</p>
                <p className="text-[11px] text-[#9ca3af]">{agent.role}</p>
              </motion.div>
            ) : (
              <div className="space-y-1.5 pt-1">
                <div className="h-3 w-28 rounded bg-[#ffffff0c] animate-pulse"/>
                <div className="h-2.5 w-40 rounded bg-[#ffffff08] animate-pulse"/>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5 min-h-[22px]">
            {agent.skills.slice(0, skillsShown).map(s => (
              <motion.span key={s} initial={{ opacity:0, scale:0.7 }} animate={{ opacity:1, scale:1 }}
                className="px-2 py-0.5 rounded-full text-[10px] bg-violet-500/15 border border-violet-500/25 text-violet-200">{s}</motion.span>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-[#6b7280] min-h-[16px]">
            {showSources && (
              <motion.span initial={{ opacity:0 }} animate={{ opacity:1 }} className="flex items-center gap-1">
                <Database size={10} className="text-sky-400"/> {agent.sources.join(", ")}
              </motion.span>
            )}
            {showSources && (
              <motion.span initial={{ opacity:0 }} animate={{ opacity:1 }} className="flex items-center gap-1">
                <Mic2 size={10} className="text-amber-400"/> Giọng {agent.tone.toLowerCase()}
              </motion.span>
            )}
            {tested > 0 && (
              <motion.span initial={{ opacity:0 }} animate={{ opacity:1 }} className="flex items-center gap-1">
                <CheckCircle2 size={10} className="text-emerald-400"/> Chạy thử {tested}/3 đạt
              </motion.span>
            )}
          </div>
        </div>
      </div>

      {/* Phase checklist / done footer */}
      <div className="border-t border-[#ffffff08] px-4 py-2.5">
        {done ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] text-emerald-300 flex items-center gap-1.5"><CheckCircle2 size={12}/> Đã tạo xong và thêm vào danh sách Super Agent</p>
            <button onClick={onTry} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-[11px] font-medium text-white transition-colors">
              <MessageSquare size={11}/> Chat thử
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            {BUILD_PHASES.map((label, i) => (
              <span key={label} className={`flex items-center gap-1.5 text-[10px] ${i < phase ? "text-[#9ca3af]" : i === phase ? "text-white" : "text-[#374151]"}`}>
                {i < phase ? <CheckCircle2 size={10} className="text-emerald-400"/> : i === phase ? <Loader2 size={10} className="text-violet-400 animate-spin"/> : <Circle size={10}/>}
                {label}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Chat items ────────────────────────────────────────────────────────────────

type BuilderItem =
  | { kind: "user"; text: string }
  | { kind: "lumi"; text: string; chips?: string[] }
  | { kind: "build"; agent: SuperAgent };

type Step = "describe" | "source" | "tone" | "building" | "done";

function LumiDot() {
  return (
    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none">
      <Zap size={12} className="text-white"/>
    </div>
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <motion.div initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} className="flex justify-end">
      <div className="max-w-[80%] px-3.5 py-2 rounded-2xl rounded-br-sm bg-[#1a1d2e] border border-[#ffffff0a]">
        <p className="text-[13px] text-white leading-relaxed">{text}</p>
      </div>
    </motion.div>
  );
}

function AgentAvatar({ agent, size = 28 }: { agent: SuperAgent; size?: number }) {
  return (
    <div className="rounded-lg overflow-hidden flex-none" style={{ background: agent.c.bg, width: size, height: size }}>
      <PixelAvatar p={agent.p} c={agent.c} size={size}/>
    </div>
  );
}

// ── Agent list (right column) ─────────────────────────────────────────────────

function AgentList({ agents, activeId, onOpen }: { agents: SuperAgent[]; activeId: string | null; onOpen: (a: SuperAgent) => void }) {
  return (
    <aside className="w-80 flex-none border-l border-[#ffffff0f] bg-[#0d0e14] flex flex-col min-h-0">
      <div className="px-4 py-3 border-b border-[#ffffff0a] flex items-center justify-between flex-none">
        <p className="text-[12px] font-semibold text-white">Super Agent có sẵn</p>
        <span className="text-[10px] text-[#6b7280]">{agents.length} agent</span>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2" style={{ scrollbarWidth:"none" }}>
        <AnimatePresence initial={false}>
          {agents.map(a => (
            <motion.button key={a.id} layout initial={{ opacity:0, y:-12, scale:0.96 }} animate={{ opacity:1, y:0, scale:1 }}
              onClick={() => onOpen(a)}
              className={`w-full text-left p-3 rounded-xl border transition-colors ${
                activeId === a.id ? "border-violet-500/50 bg-violet-500/10" :
                a.isNew ? "border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-500/50" :
                "border-[#ffffff0a] bg-[#13151f] hover:border-[#ffffff1a]"}`}>
              <div className="flex items-start gap-2.5">
                <AgentAvatar agent={a} size={36}/>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[12px] font-semibold text-white truncate">{a.name}</p>
                    {a.isNew && <span className="px-1.5 py-px rounded-full bg-emerald-500/20 text-[8px] font-bold text-emerald-300 flex-none">MỚI</span>}
                  </div>
                  <p className="text-[10px] text-[#9ca3af] truncate">{a.role}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {a.skills.slice(0, 2).map(s => <span key={s} className="px-1.5 py-0.5 rounded-md bg-[#ffffff08] text-[9px] text-[#9ca3af]">{s}</span>)}
                {a.skills.length > 2 && <span className="px-1.5 py-0.5 text-[9px] text-[#4b5563]">+{a.skills.length - 2}</span>}
              </div>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
    </aside>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function SuperAgentPage() {
  const [agents, setAgents] = useState<SuperAgent[]>(PRESETS);
  const [items, setItems] = useState<BuilderItem[]>([]);
  const [step, setStep] = useState<Step>("describe");
  const [draft, setDraft] = useState<{ desc: string; source?: string }>({ desc: "" });
  const [input, setInput] = useState("");
  const [lumiTyping, setLumiTyping] = useState(false);
  const createdCount = useRef(0);

  // "Chat thử" session with one agent
  const [testAgent, setTestAgent] = useState<SuperAgent | null>(null);
  const [testChats, setTestChats] = useState<Record<string, { role: "user" | "agent"; text: string }[]>>({});
  const [agentTyping, setAgentTyping] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [items, lumiTyping, testChats, agentTyping, testAgent]);

  const lumiSays = (item: BuilderItem, delay = 700) => {
    setLumiTyping(true);
    setTimeout(() => { setLumiTyping(false); setItems(prev => [...prev, item]); }, delay);
  };

  const answer = (text: string) => {
    const t = text.trim();
    if (!t) return;
    setItems(prev => [...prev, { kind: "user", text: t }]);
    setInput("");
    if (step === "describe") {
      setDraft({ desc: t });
      setStep("source");
      lumiSays({ kind: "lumi", text: "Hay đấy! Agent này cần lấy dữ liệu từ đâu?", chips: SOURCE_CHIPS });
    } else if (step === "source") {
      setDraft(d => ({ ...d, source: t }));
      setStep("tone");
      lumiSays({ kind: "lumi", text: "Bạn muốn agent nói chuyện với giọng điệu thế nào?", chips: TONE_CHIPS });
    } else if (step === "tone") {
      const agent = draftAgent(draft.desc, draft.source ?? "Tài liệu phòng ban", t, createdCount.current++);
      setStep("building");
      setLumiTyping(true);
      setTimeout(() => {
        setLumiTyping(false);
        setItems(prev => [...prev, { kind: "lumi", text: "Đã đủ thông tin. Mình bắt đầu tạo agent cho bạn nhé:" }, { kind: "build", agent }]);
      }, 700);
    }
  };

  const onBuilt = (agent: SuperAgent) => {
    setAgents(prev => [agent, ...prev.filter(a => a.id !== agent.id)]);
    setStep("done");
  };

  const restart = () => {
    setItems([]);
    setDraft({ desc: "" });
    setStep("describe");
  };

  const openTest = (agent: SuperAgent) => {
    setTestAgent(agent);
    setTestChats(prev => prev[agent.id] ? prev : { ...prev, [agent.id]: [{ role: "agent", text: agent.greeting }] });
  };

  const sendTest = (text: string) => {
    const t = text.trim();
    if (!t || !testAgent || agentTyping) return;
    const agent = testAgent;
    const history = testChats[agent.id] ?? [];
    const replyIdx = history.filter(m => m.role === "user").length % agent.replies.length;
    setTestChats(prev => ({ ...prev, [agent.id]: [...(prev[agent.id] ?? []), { role: "user", text: t }] }));
    setInput("");
    setAgentTyping(true);
    setTimeout(() => {
      setAgentTyping(false);
      setTestChats(prev => ({ ...prev, [agent.id]: [...(prev[agent.id] ?? []), { role: "agent", text: agent.replies[replyIdx]! }] }));
    }, 1000);
  };

  const lastItem = items[items.length - 1];
  const activeChips = !lumiTyping && lastItem?.kind === "lumi" && lastItem.chips && (step === "source" || step === "tone") ? lastItem.chips : null;
  const inputLocked = testAgent ? agentTyping : (step === "building" || step === "done" || lumiTyping);
  const placeholder = testAgent ? `Nhắn với ${testAgent.name}...` :
    step === "describe" ? "Mô tả agent bạn muốn tạo..." :
    step === "source" ? "Chọn nguồn dữ liệu hoặc tự nhập..." :
    step === "tone" ? "Chọn giọng điệu hoặc tự nhập..." :
    step === "building" ? "Lumi đang tạo agent..." : "Bấm \"Tạo agent khác\" để bắt đầu lại";
  const submit = () => (testAgent ? sendTest(input) : answer(input));

  return (
    <div className="flex-1 flex min-w-0 overflow-hidden bg-[#0f1117]">
      {/* Main chat */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center gap-2.5 px-5 py-3 border-b border-[#ffffff0a] flex-none">
          {testAgent ? (
            <>
              <button onClick={() => setTestAgent(null)} title="Quay lại tạo agent"
                className="w-7 h-7 rounded-lg bg-[#1a1d2e] border border-[#ffffff0a] flex items-center justify-center text-[#9ca3af] hover:text-white transition-colors">
                <ArrowLeft size={13}/>
              </button>
              <AgentAvatar agent={testAgent}/>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-white truncate">{testAgent.name} <span className="text-[10px] font-normal text-violet-300 ml-1">Chat thử</span></p>
                <p className="text-[10px] text-[#6b7280] truncate">{testAgent.role}</p>
              </div>
            </>
          ) : (
            <>
              <div className="w-7 h-7 rounded-lg bg-violet-500/15 border border-violet-500/25 flex items-center justify-center"><Bot size={14} className="text-violet-300"/></div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-white">Tạo Super Agent</p>
                <p className="text-[10px] text-[#6b7280]">Trò chuyện với Lumi để tạo agent cho riêng bạn</p>
              </div>
              {step === "done" && (
                <button onClick={restart} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#ffffff10] text-[11px] text-[#9ca3af] hover:text-white hover:border-violet-500/30 transition-colors">
                  <Sparkles size={11}/> Tạo agent khác
                </button>
              )}
            </>
          )}
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto" style={{ scrollbarWidth:"none" }}>
          <div className="max-w-[720px] mx-auto px-5 py-5 space-y-4">
            {testAgent ? (
              <>
                {(testChats[testAgent.id] ?? []).map((m, i) => m.role === "user"
                  ? <UserBubble key={i} text={m.text}/>
                  : (
                    <motion.div key={i} initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} className="flex gap-2.5">
                      <AgentAvatar agent={testAgent}/>
                      <p className="flex-1 text-[13px] text-[#d1d5db] leading-relaxed pt-1">{m.text}</p>
                    </motion.div>
                  ))}
                {agentTyping && (
                  <div className="flex gap-2.5 items-center"><AgentAvatar agent={testAgent}/><Loader2 size={13} className="text-violet-400 animate-spin"/></div>
                )}
              </>
            ) : (
              <>
                {/* Intro */}
                <div className="flex gap-2.5">
                  <LumiDot/>
                  <div className="flex-1 min-w-0 pt-1 space-y-3">
                    <p className="text-[13px] text-[#d1d5db] leading-relaxed">
                      Chào bạn! Hãy mô tả agent bạn muốn có — nó sẽ làm việc gì, cho ai. Mình sẽ hỏi thêm vài câu rồi tạo agent cho riêng bạn.
                    </p>
                    {step === "describe" && items.length === 0 && (
                      <div className="flex flex-wrap gap-2">
                        {EXAMPLES.map(e => (
                          <button key={e} onClick={() => answer(e)}
                            className="px-3 py-1.5 rounded-full border border-[#ffffff12] bg-[#16171f] text-[11px] text-[#9ca3af] hover:text-white hover:border-violet-500/40 transition-colors">
                            {e}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {items.map((it, i) => {
                  if (it.kind === "user") return <UserBubble key={i} text={it.text}/>;
                  if (it.kind === "lumi") return (
                    <motion.div key={i} initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} className="flex gap-2.5">
                      <LumiDot/>
                      <div className="flex-1 min-w-0 pt-1 space-y-2.5">
                        <p className="text-[13px] text-[#d1d5db] leading-relaxed">{it.text}</p>
                        {it.chips && activeChips === it.chips && (
                          <div className="flex flex-wrap gap-2">
                            {it.chips.map(c => (
                              <button key={c} onClick={() => answer(c)}
                                className="px-3 py-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 text-[11px] text-violet-200 hover:bg-violet-500/20 transition-colors">
                                {c}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                  return (
                    <motion.div key={i} initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} className="pl-[38px]">
                      <BuildCard agent={it.agent} onDone={() => onBuilt(it.agent)} onTry={() => openTest(it.agent)}/>
                    </motion.div>
                  );
                })}

                {lumiTyping && (
                  <div className="flex gap-2.5 items-center"><LumiDot/><Loader2 size={13} className="text-violet-400 animate-spin"/></div>
                )}
                {step === "building" && lastItem?.kind === "build" && (
                  <p className="pl-[38px] text-[11px] text-[#6b7280] flex items-center gap-1.5"><ScanLine size={11} className="text-violet-400"/> Đang quét và lắp ráp agent...</p>
                )}
              </>
            )}
          </div>
        </div>

        {/* Input */}
        <div className="flex-none border-t border-[#ffffff0a] px-5 py-3 bg-[#0d0e14]">
          <div className="max-w-[720px] mx-auto flex items-center gap-2 px-3 py-2 rounded-xl bg-[#16171f] border border-[#ffffff10] focus-within:border-violet-500/30 transition-colors">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !inputLocked && submit()}
              disabled={inputLocked}
              placeholder={placeholder}
              className="flex-1 bg-transparent text-[12px] text-white placeholder:text-[#4b5563] outline-none disabled:cursor-not-allowed"
            />
            <button type="button" onClick={submit} disabled={inputLocked || !input.trim()} title="Gửi"
              className="w-7 h-7 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center flex-none">
              <Send size={12} className="text-white"/>
            </button>
          </div>
        </div>
      </div>

      <AgentList agents={agents} activeId={testAgent?.id ?? null} onOpen={openTest}/>
    </div>
  );
}
