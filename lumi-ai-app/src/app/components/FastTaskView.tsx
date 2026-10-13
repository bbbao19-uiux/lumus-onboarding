import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle2, Loader2, Zap, ChevronDown, Send } from "lucide-react";

// ── Content model ─────────────────────────────────────────────────────────────

type AnswerBlock =
  | { type: "text"; text: string }
  | { type: "list"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "email"; to: string; subject: string; body: string[] };

interface FastStep {
  title: string;
  /** One line shown once the step is done. */
  result?: string;
  /** Extra lines shown under the result. */
  detail?: string[];
}

/** A big step: shows its sub-steps while it runs, folds them away once done. */
interface FastPhase {
  title: string;
  steps: FastStep[];
}

interface FastTask {
  phases: FastPhase[];
  answer: AnswerBlock[];
}

// ── Scenarios ─────────────────────────────────────────────────────────────────

const EMAIL_TASK: FastTask = {
  phases: [
    { title: "Chuẩn bị thông tin", steps: [
      { title: "Đọc yêu cầu", result: "Email mời họp nội bộ · review Sprint 14" },
      { title: "Xác định người nhận", result: "Team Design hub — 3 thành viên",
        detail: ["Nguyễn Văn A (Designer)", "Trần Thị B (PM)", "Lê Văn C (Developer)"] },
      { title: "Lấy kết quả Sprint 14", result: "8/10 task hoàn thành · 2 task chuyển sprint sau" },
    ] },
    { title: "Sắp xếp lịch họp", steps: [
      { title: "Mở lịch nhóm", result: "Đã tải lịch tuần này của 4 người" },
      { title: "Tìm khung giờ trống chiều thứ 6", result: "15:00–16:00 trống cho cả 4 người",
        detail: ["14:00 — Trần Thị B bận họp khách hàng", "15:00 — tất cả đều trống"] },
      { title: "Giữ phòng họp", result: "Phòng Galaxy · 15:00–16:00" },
    ] },
    { title: "Soạn email", steps: [
      { title: "Soạn agenda", result: "Demo 20' · Review metrics 15' · Chốt backlog 25'" },
      { title: "Viết nội dung email", result: "3 đoạn, giọng thân thiện" },
      { title: "Rà soát lần cuối", result: "Đủ giờ, địa điểm, link Google Meet" },
    ] },
  ],
  answer: [
    { type: "text", text: "Mình đã soạn xong email mời họp review Sprint 14. Khung 15:00–16:00 chiều thứ 6 là lúc cả team đều trống, và phòng Galaxy đã được giữ chỗ." },
    { type: "email", to: "Nguyễn Văn A, Trần Thị B, Lê Văn C", subject: "[Design hub] Mời họp review Sprint 14 — Thứ 6, 15:00",
      body: [
        "Chào cả team,",
        "Mình mời mọi người họp review Sprint 14 vào thứ 6 tuần này, 15:00–16:00 tại phòng Galaxy (hoặc Google Meet: meet.google.com/lumi-s14).",
        "Sprint vừa rồi team hoàn thành 8/10 task. Agenda gồm: demo tính năng đã xong (20'), review metrics (15') và chốt backlog Sprint 15 (25').",
        "Mỗi người chuẩn bị giúp mình 1 slide kết quả nhé. Cảm ơn cả team!",
      ] },
    { type: "text", text: "Bạn có thể gửi luôn, hoặc nhắn mình nếu muốn đổi sang giọng văn trang trọng hơn." },
  ],
};

const SUMMARY_TASK: FastTask = {
  phases: [
    { title: "Đọc tài liệu", steps: [
      { title: "Mở RetentionStrategy.docx", result: "12 trang · 4 phần · 3 bảng số liệu" },
      { title: "Đọc phần Hiện trạng retention", result: "Churn 5.8%/tháng, ngành 3.2%" },
      { title: "Đọc phần Nguyên nhân churn", result: "52% user rời đi trong 3 ngày đầu" },
      { title: "Đọc phần Giải pháp", result: "3 nhóm giải pháp được đề xuất",
        detail: ["Rút gọn onboarding", "Daily check-in + streak bonus", "In-app guidance cho user mới trả phí"] },
      { title: "Đọc phần KPI Q3", result: "2 KPI chính" },
    ] },
    { title: "Chắt lọc ý chính", steps: [
      { title: "Gộp các ý trùng lặp", result: "9 ý → 7 ý" },
      { title: "Xếp theo mức tác động tới churn", result: "Giữ 5 ý quan trọng nhất" },
    ] },
    { title: "Viết tóm tắt", steps: [
      { title: "Viết bản tóm tắt", result: "5 ý, mỗi ý 1 câu" },
      { title: "Đối chiếu số liệu với bản gốc", result: "Khớp 100%" },
    ] },
  ],
  answer: [
    { type: "text", text: "Đây là 5 ý chính của RetentionStrategy.docx, xếp theo mức độ ảnh hưởng tới churn:" },
    { type: "list", items: [
      "Churn hiện ở 5.8%/tháng, cao gần gấp đôi mức trung bình ngành (3.2%).",
      "52% người dùng rời đi ngay trong 3 ngày đầu vì quy trình onboarding quá dài (12 bước).",
      "Rút onboarding còn 5 bước và thêm thanh tiến độ được kỳ vọng giữ thêm 14% user.",
      "Nhóm thử nghiệm daily check-in + streak bonus đã đưa retention tháng thứ 2 lên 72%.",
      "Mục tiêu Q3: churn dưới 4% và tỷ lệ kích hoạt ngày thứ 3 đạt 62%.",
    ] },
    { type: "text", text: "Ý 2 và ý 3 gắn trực tiếp với nhau — sửa onboarding là việc nên làm đầu tiên vì tác động lớn nhất." },
  ],
};

const ADS_TASK: FastTask = {
  phases: [
    { title: "Thu thập số liệu", steps: [
      { title: "Lấy báo cáo Facebook Ads Manager", result: "Tháng 9: $14,000" },
      { title: "Lấy báo cáo Google Ads", result: "Tháng 9: $9,000" },
      { title: "Đọc hoá đơn SEO agency", result: "Tháng 9: $4,400" },
      { title: "Lấy báo cáo affiliate", result: "Tháng 9: $3,000" },
    ] },
    { title: "Đối soát", steps: [
      { title: "Đối chiếu với sổ kế toán", result: "Khớp 100%, không có khoản lệch" },
      { title: "Lấy số liệu tháng 8 để so sánh", result: "Tổng tháng 8: $28,600" },
    ] },
    { title: "Phân tích", steps: [
      { title: "Tính chênh lệch từng kênh", result: "Facebook tăng mạnh nhất (+12%)",
        detail: ["Facebook +$1,500 do chạy thêm campaign ra mắt", "Google −$100, SEO +$200, Affiliate +$200"] },
      { title: "Rút ra nhận xét", result: "Facebook chiếm 46% ngân sách, CAC cao nhất" },
    ] },
  ],
  answer: [
    { type: "text", text: "Tổng chi phí quảng cáo tháng 9 là $30,400, tăng 6.3% so với tháng 8. Chi tiết theo từng kênh:" },
    { type: "table", headers: ["Kênh", "Tháng 9", "Tháng 8", "Thay đổi"], rows: [
      ["Facebook Ads", "$14,000", "$12,500", "+12.0%"],
      ["Google Ads", "$9,000", "$9,100", "−1.1%"],
      ["SEO", "$4,400", "$4,200", "+4.8%"],
      ["Affiliate", "$3,000", "$2,800", "+7.1%"],
      ["Tổng", "$30,400", "$28,600", "+6.3%"],
    ] },
    { type: "text", text: "Facebook chiếm 46% ngân sách và là kênh tăng nhanh nhất, trong khi CAC của kênh này ($368) cao gấp 3 lần SEO ($112). Nên đánh giá lại hiệu quả campaign ra mắt trước khi duyệt ngân sách tháng 10." },
  ],
};

const ONBOARDING_TASK: FastTask = {
  phases: [
    { title: "Tìm hiểu vị trí", steps: [
      { title: "Xác định vị trí nhân viên mới", result: "Product Designer · Design hub" },
      { title: "Tìm quy trình onboarding cũ", result: "Tìm thấy Onboarding.md (bản 2025)" },
      { title: "Xác định quản lý và buddy", result: "Quản lý: Nguyễn Văn A · Buddy: Lê Văn C" },
    ] },
    { title: "Lên lộ trình", steps: [
      { title: "Liệt kê tài khoản cần cấp", result: "4 công cụ", detail: ["Google Workspace", "Slack", "Figma", "Notion"] },
      { title: "Chia lộ trình 5 ngày", result: "Làm quen → công cụ → sản phẩm → thực hành → review" },
      { title: "Gán người phụ trách từng việc", result: "Mỗi việc có 1 người chịu trách nhiệm" },
    ] },
    { title: "Kiểm tra", steps: [
      { title: "Kiểm tra lịch team tuần tới", result: "Không trùng sự kiện lớn nào" },
    ] },
  ],
  answer: [
    { type: "text", text: "Đây là checklist onboarding tuần đầu cho Product Designer mới của Design hub:" },
    { type: "table", headers: ["Ngày", "Việc cần làm", "Phụ trách"], rows: [
      ["Thứ 2", "Đón tiếp, giới thiệu team, cấp laptop và tài khoản", "Quản lý · IT"],
      ["Thứ 3", "Cài Figma, Notion, Slack; đọc design system", "Buddy"],
      ["Thứ 4", "Tìm hiểu sản phẩm, dự 1 buổi user interview", "PM"],
      ["Thứ 5", "Làm task đầu tiên: chỉnh 1 màn hình có sẵn", "Buddy"],
      ["Thứ 6", "Review tuần đầu, đặt mục tiêu 30 ngày", "Quản lý"],
    ] },
    { type: "text", text: "Mình dựa trên quy trình cũ trong Onboarding.md và rút gọn ngày đầu để bạn mới không bị quá tải. Cần mình gửi checklist này cho anh A và anh C không?" },
  ],
};

function genericTask(query: string): FastTask {
  return {
    phases: [
      { title: "Tìm hiểu yêu cầu", steps: [
        { title: "Đọc yêu cầu", result: `"${query}"` },
        { title: "Tìm tài liệu liên quan trong Design hub", result: "3 tài liệu phù hợp",
          detail: ["Retention On Platform.docx", "LUMI Product Brief.md", "Ghi chú họp gần nhất"] },
      ] },
      { title: "Thực hiện", steps: [
        { title: "Trích thông tin cần thiết" },
        { title: "Thực hiện yêu cầu" },
      ] },
      { title: "Hoàn thiện", steps: [{ title: "Kiểm tra lại kết quả" }] },
    ],
    answer: [
      { type: "text", text: `Mình đã xử lý xong yêu cầu "${query}".` },
      { type: "text", text: "Đây là bản demo nên câu trả lời chi tiết chỉ có ở 4 mẫu gợi ý của mode Fast — bạn thử một mẫu để xem Lumi làm việc đầy đủ nhé." },
    ],
  };
}

function buildFastTask(query: string): FastTask {
  if (/email|thư|mời họp|họp review/i.test(query)) return EMAIL_TASK;
  if (/tóm tắt|summary|retentionstrategy/i.test(query)) return SUMMARY_TASK;
  if (/chi phí|quảng cáo|ngân sách|ads/i.test(query)) return ADS_TASK;
  if (/onboarding|checklist|nhân viên mới/i.test(query)) return ONBOARDING_TASK;
  return genericTask(query);
}

// ── Timing ────────────────────────────────────────────────────────────────────

const FIRST_STEP_AT = 700;  // ms until the first sub-step starts
const STEP_DUR      = 950;  // ms each sub-step takes
const ANSWER_DELAY  = 500;  // ms between the last sub-step and the answer

// ── Pieces ────────────────────────────────────────────────────────────────────

function LumiAvatar() {
  return (
    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none">
      <Zap size={10} className="text-white"/>
    </div>
  );
}

function SubStepRow({ step, done }: { step: FastStep; done: boolean }) {
  return (
    <div className="flex gap-2">
      <span className="flex-none mt-0.5">
        {done ? <CheckCircle2 size={10} className="text-emerald-400/70"/> : <Loader2 size={10} className="text-violet-400 animate-spin"/>}
      </span>
      <div className="min-w-0">
        <p className={`text-[11px] leading-snug ${done ? "text-[#9ca3af]" : "text-white"}`}>{step.title}</p>
        {done && step.result && <p className="text-[10px] text-[#6b7280] leading-snug mt-0.5">{step.result}</p>}
        {done && step.detail?.map((d, j) => <p key={j} className="text-[10px] text-[#4b5563] leading-snug">· {d}</p>)}
      </div>
    </div>
  );
}

/** One big step. Running: its sub-steps are listed. Done: just the title with a check. */
function PhaseRow({ phase, firstIdx, stepsDone }: { phase: FastPhase; firstIdx: number; stepsDone: number }) {
  const doneInPhase = Math.max(0, Math.min(phase.steps.length, stepsDone - firstIdx));
  const done = doneInPhase === phase.steps.length;
  const visible = phase.steps.slice(0, doneInPhase + 1);

  return (
    <div>
      <div className="flex items-center gap-2">
        {done ? <CheckCircle2 size={12} className="text-emerald-400 flex-none"/> : <Loader2 size={12} className="text-violet-400 animate-spin flex-none"/>}
        <span className={`text-[12px] ${done ? "text-[#d1d5db]" : "text-white font-medium"}`}>{phase.title}</span>
      </div>
      <AnimatePresence initial={false}>
        {!done && (
          <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }} exit={{ opacity:0, height:0 }}
            transition={{ duration:0.25 }} className="overflow-hidden">
            <div className="ml-1.5 mt-1.5 pl-3.5 border-l border-[#ffffff10] space-y-1.5 pb-0.5">
              {visible.map((step, i) => <SubStepRow key={i} step={step} done={i < doneInPhase}/>)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Lumi's work log, shown only while Lumi works; the final answer replaces it entirely. */
function WorkLog({ phases, stepsDone }: { phases: FastPhase[]; stepsDone: number }) {
  const [open, setOpen] = useState(true);
  const firstIdx = phases.map((_, p) => phases.slice(0, p).reduce((n, ph) => n + ph.steps.length, 0));
  const startedPhases = phases.filter((_, p) => stepsDone >= firstIdx[p]!);
  const flat = phases.flatMap(p => p.steps);
  const current = flat[Math.min(stepsDone, flat.length - 1)]!;

  return (
    <div className="flex gap-2.5 px-4 py-2">
      <LumiAvatar/>
      <div className="flex-1 min-w-0">
        <button type="button" onClick={() => setOpen(o => !o)}
          className="flex items-center gap-1.5 h-6 max-w-full text-left text-[12px] text-[#9ca3af] hover:text-white transition-colors">
          <Loader2 size={12} className="text-violet-400 animate-spin flex-none"/>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={stepsDone} initial={{ opacity:0, y:3 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-3 }}
              transition={{ duration:0.15 }} className="truncate">{current.title}...</motion.span>
          </AnimatePresence>
          <ChevronDown size={12} className={`flex-none transition-transform ${open ? "rotate-180" : ""}`}/>
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }} exit={{ opacity:0, height:0 }}
              transition={{ duration:0.25 }} className="overflow-hidden">
              <div className="mt-1.5 space-y-2.5 pb-1">
                {startedPhases.map((phase, p) => <PhaseRow key={p} phase={phase} firstIdx={firstIdx[p]!} stepsDone={stepsDone}/>)}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function AnswerBlockView({ block }: { block: AnswerBlock }) {
  switch (block.type) {
    case "text":
      return <p className="text-[13px] text-[#d1d5db] leading-relaxed">{block.text}</p>;
    case "list":
      return (
        <ol className="list-decimal pl-5 space-y-1.5 marker:text-[#6b7280]">
          {block.items.map((item, i) => <li key={i} className="text-[13px] text-[#d1d5db] leading-relaxed pl-1">{item}</li>)}
        </ol>
      );
    case "table":
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#ffffff14]">
                {block.headers.map((h, i) => <th key={i} className="py-2 pr-4 text-[12px] font-semibold text-white">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, ri) => (
                <tr key={ri} className="border-b border-[#ffffff08] last:border-0">
                  {row.map((cell, ci) => <td key={ci} className={`py-2 pr-4 text-[12px] ${ci === 0 ? "text-white" : "text-[#9ca3af]"}`}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "email":
      return (
        <div className="space-y-2">
          <p className="text-[13px] text-[#9ca3af]"><span className="text-[#6b7280]">Tới:</span> {block.to}</p>
          <p className="text-[13px] text-white font-medium"><span className="text-[#6b7280] font-normal">Tiêu đề:</span> {block.subject}</p>
          {block.body.map((para, i) => <p key={i} className="text-[13px] text-[#d1d5db] leading-relaxed">{para}</p>)}
        </div>
      );
  }
}

// ── View ──────────────────────────────────────────────────────────────────────

export function FastTaskView({ query }: { query: string }) {
  const task = useMemo(() => buildFastTask(query), [query]);
  const totalSteps = task.phases.reduce((n, p) => n + p.steps.length, 0);
  const [stepsDone, setStepsDone] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const T: ReturnType<typeof setTimeout>[] = [];
    for (let i = 0; i < totalSteps; i++) T.push(setTimeout(() => setStepsDone(i + 1), FIRST_STEP_AT + (i + 1) * STEP_DUR));
    T.push(setTimeout(() => setShowAnswer(true), FIRST_STEP_AT + totalSteps * STEP_DUR + ANSWER_DELAY));
    return () => T.forEach(clearTimeout);
  }, [task, totalSteps]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [stepsDone, showAnswer]);

  const send = () => {
    if (!showAnswer || !chatInput.trim()) return;
    console.log("New message:", chatInput);
    setChatInput("");
  };

  return (
    <div className="flex flex-col h-full w-full min-w-0 bg-[#0f1117]">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#ffffff0a] flex-none">
        <LumiAvatar/>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-semibold text-white truncate">Lumi — Fast</p>
          <p className="text-[9px] text-[#4b5563]">Lumi tự xử lý từng bước</p>
        </div>
        {showAnswer ? (
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/20">
            <CheckCircle2 size={9} className="text-emerald-400"/>
            <span className="text-[8px] text-emerald-400 font-medium">DONE</span>
          </div>
        ) : (
          <motion.div animate={{ opacity:[0.5,1,0.5] }} transition={{ duration:1.5, repeat:Infinity }}
            className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/20">
            <div className="w-1 h-1 rounded-full bg-violet-400"/>
            <span className="text-[8px] text-violet-400 font-medium">ĐANG LÀM</span>
          </motion.div>
        )}
      </div>

      {/* Conversation */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto scroll-smooth" style={{ scrollbarWidth:"none" }}>
        <div className="max-w-[760px] mx-auto pt-4">
          {/* User */}
          <motion.div initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} className="flex justify-end px-4 pb-2">
            <div className="max-w-[80%] px-3.5 py-2 rounded-2xl rounded-br-sm bg-[#1a1d2e] border border-[#ffffff0a]">
              <p className="text-[13px] text-white leading-relaxed">{query}</p>
            </div>
          </motion.div>

          {/* Lumi's work */}
          <AnimatePresence initial={false}>
            {!showAnswer && (
              <motion.div key="log" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0, height:0 }} transition={{ duration:0.25 }} className="overflow-hidden">
                <WorkLog phases={task.phases} stepsDone={stepsDone}/>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Lumi's answer — a plain message of its own */}
          <AnimatePresence>
            {showAnswer && (
              <motion.div initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} className="flex gap-2.5 px-4 pt-2 pb-4">
                <LumiAvatar/>
                <div className="flex-1 min-w-0 space-y-3 pt-0.5">
                  {task.answer.map((block, i) => (
                    <motion.div key={i} initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} transition={{ delay: 0.1 + i * 0.15 }}>
                      <AnswerBlockView block={block}/>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Input */}
      <div className="flex-none border-t border-[#ffffff0a] px-3 py-3 bg-[#0d0e14]">
        <div className="max-w-[760px] mx-auto flex items-center gap-2 px-3 py-2 rounded-xl bg-[#16171f] border border-[#ffffff10] focus-within:border-violet-500/30 transition-colors">
          <input
            value={chatInput}
            onChange={e => setChatInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && send()}
            disabled={!showAnswer}
            placeholder={showAnswer ? "Nhắn với Lumi..." : "Lumi đang làm..."}
            className="flex-1 bg-transparent text-[12px] text-white placeholder:text-[#374151] outline-none disabled:cursor-not-allowed"
          />
          <button type="button" onClick={send} disabled={!showAnswer || !chatInput.trim()} title="Gửi"
            className="w-7 h-7 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center flex-none">
            <Send size={12} className="text-white"/>
          </button>
        </div>
      </div>
    </div>
  );
}
