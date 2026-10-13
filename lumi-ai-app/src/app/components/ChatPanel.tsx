import { useState, useRef, useEffect } from "react";
import {
  Bot, Send, Zap, FileText, Sparkles, ChevronRight,
  ArrowRight, ShieldCheck, Clock, Plus, File, X,
  Users, UserPlus, List,
} from "lucide-react";
import type { Member } from "./MemberChat";

// ── Color tokens ──────────────────────────────────────────────────────────────

const LUMI = {
  gradient: "from-violet-500 to-indigo-600", name: "text-violet-400",
  bubble: "bg-[#1c1635] border border-violet-500/20", ts: "text-violet-300/40",
  badge: "bg-violet-500/15 text-violet-400 border-violet-500/20",
  border: "border-violet-500/50", send: "bg-violet-600 hover:bg-violet-500",
};
const DEPT = {
  gradient: "from-emerald-500 to-teal-600", name: "text-emerald-400",
  bubble: "bg-[#0d1f1a] border border-emerald-500/20", ts: "text-emerald-300/40",
  badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  border: "border-emerald-500/50", send: "bg-emerald-600 hover:bg-emerald-500",
};

// ── Types ─────────────────────────────────────────────────────────────────────

type Sender = string;
interface Msg {
  id: string; sender: Sender; content: string; time: string;
  isRedirect?: boolean; redirectTarget?: string;
  permState?: "pending" | "granted"; permDoc?: string;
}
type ParticipantId = string;
interface Thread {
  id: string; title: string; participants: ParticipantId[];
  messages: Msg[]; lastActivity: string; contextFiles?: string[]; unread: number;
}

// ── Seed threads ──────────────────────────────────────────────────────────────

const SEED: Thread[] = [
  {
    id: "t1", title: "Retention Strategy", participants: ["lumi", "dept", "m1"],
    contextFiles: ["LUMI.md", "RetentionStrategy.docx"], lastActivity: "10:25", unread: 0,
    messages: [
      { id: "1", sender: "lumi", content: "Điểm hội tụ + streak bonus:\n• Leaderboard tạo động lực cạnh tranh\n• Quà vật lý offline → incentive thật để duy trì engagement", time: "10:24" },
      { id: "2", sender: "user", content: "@DepartmentAI tóm tắt nội dung RetentionStrategy.docx cho tôi", time: "10:25" },
      { id: "3", sender: "dept", content: "Việc đọc & tóm tắt tài liệu nằm ngoài scope của tôi.\n\nHãy hỏi @LumiAI để được tóm tắt chính xác →", time: "10:25", isRedirect: true, redirectTarget: "LumiAI" },
      { id: "4", sender: "lumi", content: "Dựa trên RetentionStrategy.docx:\n• Daily check-in + streak multiplier\n• Team challenge theo nhóm\n• Seasonal event gắn offline reward\n• Leaderboard real-time trên dashboard", time: "10:25" },
    ],
  },
  {
    id: "t2", title: "Sprint Q3", participants: ["m1", "m2"], lastActivity: "Hôm qua", unread: 2,
    messages: [
      { id: "1", sender: "m2", content: "Sprint này mình plan như thế nào nhỉ?", time: "Hôm qua" },
      { id: "2", sender: "user", content: "Mình đang chuẩn bị priority list, chia sẻ sau standup.", time: "Hôm qua" },
    ],
  },
  {
    id: "t3", title: "LUMI Brief", participants: ["lumi"],
    contextFiles: ["LUMI Product Brief.md"], lastActivity: "15/05", unread: 0, messages: [],
  },
  {
    id: "t4", title: "Design Review", participants: ["lumi", "m1", "m2", "m3"],
    contextFiles: ["DesignSystem.figma"], lastActivity: "14/05", unread: 0,
    messages: [
      { id: "1", sender: "lumi", content: "Review Design System v2.1 hoàn thành. 12 component cần cập nhật spacing.", time: "14/05" },
      { id: "2", sender: "m3", content: "Mình sẽ fix phần button states trước.", time: "14/05" },
    ],
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

const DOC_KW = ["tóm tắt", "đọc", "summary", "tìm", "nội dung", "file", "tài liệu", "so sánh"];
const PERM_KW = ["xin quyền", "cấp quyền", "quyền chỉnh sửa", "quyền truy cập", "xin phép"];
const isDocRead = (t: string) => DOC_KW.some((k) => t.toLowerCase().includes(k));
const isPermReq = (t: string) => t.toLowerCase().includes("@departmentai") && PERM_KW.some((k) => t.toLowerCase().includes(k));
const extractDoc = (t: string) => {
  const q = t.match(/[""](.+?)[""]/); if (q) return q[1];
  const e = t.match(/[\w\s]+\.(docx|pdf|md|xlsx)/i); return e ? e[0].trim() : "tài liệu này";
};
function extractMentionedIds(text: string, members: Member[]): string[] {
  return members
    .filter((m) => [m.name, ...m.name.split(" ")].filter((v) => v.length > 1).some((v) => text.includes("@" + v)))
    .map((m) => m.id);
}

// ── Participant icon ──────────────────────────────────────────────────────────

function PIcon({ id, members, size = 18 }: { id: string; members: Member[]; size?: number }) {
  const base = "rounded-full flex items-center justify-center flex-none ring-1 ring-[#13151f]";
  if (id === "lumi") return <div style={{ width: size, height: size }} className={`bg-gradient-to-br ${LUMI.gradient} ${base}`}><Bot size={size * 0.52} className="text-white" /></div>;
  if (id === "dept") return <div style={{ width: size, height: size }} className={`bg-gradient-to-br ${DEPT.gradient} ${base}`}><Zap size={size * 0.48} className="text-white" /></div>;
  const m = members.find((x) => x.id === id);
  if (!m) return null;
  return <div style={{ width: size, height: size, background: m.color, fontSize: size * 0.42 }} className={`${base} text-white font-bold`}>{m.avatar}</div>;
}

// ── Participant badge + popover ────────────────────────────────────────────────

function ParticipantBadge({ participants, members, onClick }: { participants: string[]; members: Member[]; onClick: (e: React.MouseEvent) => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1 px-1.5 py-1 rounded-lg bg-[#1e2235] border border-[#ffffff0a] hover:border-[#ffffff18] hover:bg-[#252840] transition-colors">
      <PIcon id={participants[0]} members={members} size={15} />
      {participants.length > 1 && <span className="text-[10px] font-semibold text-[#9ca3af]">{participants.length}</span>}
      <Users size={9} className="text-[#4b5563]" />
    </button>
  );
}

function ParticipantPopover({ participants, members, onClose }: { participants: string[]; members: Member[]; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [onClose]);
  const label = (id: string) => {
    if (id === "lumi") return { name: "LumiAI", sub: "Đọc & tóm tắt tài liệu" };
    if (id === "dept") return { name: "Department AI", sub: "Thực thi lệnh workspace" };
    const m = members.find((x) => x.id === id);
    return m ? { name: m.name, sub: m.role } : { name: id, sub: "" };
  };
  return (
    <div ref={ref} className="absolute right-0 top-full mt-1.5 w-52 bg-[#1a1d2e] border border-[#ffffff0f] rounded-xl shadow-2xl z-50 overflow-hidden">
      <p className="px-3 py-2 text-[10px] text-[#4b5563] uppercase tracking-wider border-b border-[#ffffff08]">{participants.length} thành viên</p>
      <div className="py-1 max-h-44 overflow-y-auto">
        {participants.map((id) => { const { name, sub } = label(id); return (
          <div key={id} className="flex items-center gap-2.5 px-3 py-1.5 hover:bg-white/5">
            <PIcon id={id} members={members} size={22} />
            <div className="min-w-0"><p className="text-[11px] font-medium text-white truncate">{name}</p><p className="text-[9px] text-[#6b7280] truncate">{sub}</p></div>
          </div>
        ); })}
      </div>
    </div>
  );
}

// ── Message bubble ────────────────────────────────────────────────────────────

function Bubble({ msg, members }: { msg: Msg; members: Member[] }) {
  if (msg.sender === "user") return (
    <div className="flex justify-end">
      <div className="max-w-[78%] rounded-2xl rounded-br-sm px-3 py-2 bg-[#2a2040] border border-violet-500/10 text-[11px] text-[#e2e8f0] leading-relaxed">
        <p className="whitespace-pre-line">{msg.content}</p>
        <p className="text-[9px] text-violet-300/30 mt-1 text-right">{msg.time}</p>
      </div>
    </div>
  );
  const isAI = msg.sender === "lumi" || msg.sender === "dept";
  if (isAI) {
    const c = msg.sender === "lumi" ? LUMI : DEPT;
    const name = msg.sender === "lumi" ? "LumiAI" : "Department AI";
    return (
      <div className="flex gap-2 items-end">
        <PIcon id={msg.sender} members={members} size={22} />
        <div className="flex-1 min-w-0">
          <p className={`text-[9px] font-semibold mb-1 ${c.name} uppercase tracking-wide`}>{name}</p>
          <div className={`rounded-2xl rounded-bl-sm px-3 py-2 text-[11px] leading-relaxed ${c.bubble} text-[#d1d5db]`}>
            <p className="whitespace-pre-line">{msg.content}</p>
            {msg.isRedirect && msg.redirectTarget && (
              <button className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-[10px] text-violet-300">
                <ArrowRight size={10} /> Hỏi @{msg.redirectTarget}
              </button>
            )}
            {msg.permState && msg.permDoc && (msg.permState === "pending"
              ? <div className="mt-2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[10px] text-amber-300"><Clock size={10} className="animate-pulse" /> Chờ owner duyệt — <span className="font-medium">{msg.permDoc}</span></div>
              : <div className="mt-2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[10px] text-emerald-300"><ShieldCheck size={10} /> Quyền chỉnh sửa <span className="font-medium ml-0.5">{msg.permDoc}</span> đã được cấp!</div>
            )}
            <p className={`text-[9px] mt-1.5 ${c.ts}`}>{msg.time}</p>
          </div>
        </div>
      </div>
    );
  }
  const m = members.find((x) => x.id === msg.sender);
  if (!m) return null;
  return (
    <div className="flex gap-2 items-end">
      <div style={{ width: 22, height: 22, background: m.color, fontSize: 9 }} className="rounded-full flex items-center justify-center text-white font-bold flex-none">{m.avatar}</div>
      <div className="flex-1 min-w-0">
        <p className="text-[9px] font-semibold mb-1 text-[#9ca3af] uppercase tracking-wide">{m.name.split(" ").slice(-1)[0]}</p>
        <div className="rounded-2xl rounded-bl-sm px-3 py-2 text-[11px] leading-relaxed bg-[#1e2235] border border-[#ffffff08] text-[#d1d5db]">
          <p className="whitespace-pre-line">{msg.content}</p>
          <p className="text-[9px] mt-1.5 text-[#4b5563]">{msg.time}</p>
        </div>
      </div>
    </div>
  );
}

// ── Thread row in list ────────────────────────────────────────────────────────

function ThreadRow({ thread, members, active, onClick }: { thread: Thread; members: Member[]; active: boolean; onClick: () => void }) {
  const [showPop, setShowPop] = useState(false);
  const last = thread.messages[thread.messages.length - 1];
  const preview = last ? last.content.replace(/\n/g, " ").slice(0, 46) + (last.content.length > 46 ? "…" : "") : "Chưa có tin nhắn";
  return (
    <div className={`relative flex items-start gap-2.5 px-3 py-2.5 transition-colors cursor-pointer ${active ? "bg-violet-600/10 border-r-2 border-violet-500" : "hover:bg-white/5"}`} onClick={onClick}>
      <div className="flex-none pt-0.5 relative">
        <ParticipantBadge participants={thread.participants} members={members} onClick={(e) => { e.stopPropagation(); setShowPop(!showPop); }} />
        {showPop && <ParticipantPopover participants={thread.participants} members={members} onClose={() => setShowPop(false)} />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1 mb-0.5">
          <p className={`text-[12px] font-medium truncate ${active ? "text-white" : "text-[#d1d5db]"}`}>{thread.title}</p>
          <span className="text-[9px] text-[#4b5563] flex-none">{thread.lastActivity}</span>
        </div>
        <p className="text-[10px] text-[#6b7280] truncate">{preview}</p>
        {thread.contextFiles && <div className="flex items-center gap-1 mt-0.5"><File size={8} className="text-[#4b5563]" /><span className="text-[9px] text-[#4b5563] truncate">{thread.contextFiles.join(", ")}</span></div>}
      </div>
      {thread.unread > 0 && <span className="flex-none w-4 h-4 rounded-full bg-violet-600 text-[9px] font-bold text-white flex items-center justify-center mt-0.5">{thread.unread}</span>}
    </div>
  );
}

// ── Props ────────────────────────────────────────────────────────────────────

export interface ChatPanelProps {
  onClose?: () => void;
  prefillMessage?: string;
  onPermissionRequest?: (docName: string, msgId: string) => void;
  grantedPermissions?: Set<string>;
  members?: Member[];
}

// ── Main component ────────────────────────────────────────────────────────────

export function ChatPanel({ onClose, prefillMessage, onPermissionRequest, grantedPermissions, members = [] }: ChatPanelProps) {
  const [threads, setThreads] = useState<Thread[]>(SEED);
  const [recentIds, setRecentIds] = useState<string[]>(["t1", "t2", "t3"]);
  const [activeId, setActiveId] = useState("t1");
  const [tab, setTab] = useState<"chat" | "list">("chat");
  const [input, setInput] = useState("");
  const [showAC, setShowAC] = useState(false);
  const [acQuery, setAcQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const thread = threads.find((t) => t.id === activeId)!;
  const recentThreads = recentIds.map((id) => threads.find((t) => t.id === id)).filter(Boolean) as Thread[];
  const isDeptMode = input.includes("@DepartmentAI");
  const activeColors = isDeptMode ? DEPT : LUMI;
  const totalUnread = threads.reduce((n, t) => n + t.unread, 0);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [thread?.messages.length, tab, activeId]);

  useEffect(() => {
    if (!grantedPermissions || grantedPermissions.size === 0) return;
    setThreads((prev) => prev.map((t) => ({ ...t, messages: t.messages.map((m) => m.permState === "pending" && m.permDoc && grantedPermissions.has(m.permDoc) ? { ...m, permState: "granted" as const } : m) })));
  }, [grantedPermissions]);

  useEffect(() => {
    if (prefillMessage) { setInput(prefillMessage); setTab("chat"); inputRef.current?.focus(); }
  }, [prefillMessage]);

  const updateThread = (id: string, fn: (t: Thread) => Thread) =>
    setThreads((prev) => prev.map((t) => (t.id === id ? fn(t) : t)));

  const openThread = (id: string) => {
    setActiveId(id);
    setRecentIds((prev) => { const w = prev.filter((x) => x !== id); return [id, ...w].slice(0, 3); });
    setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, unread: 0 } : t)));
    setTab("chat");
    setShowParticipants(false);
  };

  const closeRecent = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = recentIds.filter((x) => x !== id);
    setRecentIds(next);
    if (activeId === id && next.length > 0) setActiveId(next[0]);
  };

  const newThread = () => {
    const id = `t${Date.now()}`;
    setThreads((prev) => [{ id, title: "Thread mới", participants: ["lumi"], messages: [], lastActivity: "Vừa xong", unread: 0 }, ...prev]);
    openThread(id);
  };

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    const now = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    const mentionedIds = extractMentionedIds(text, members);
    updateThread(activeId, (t) => ({
      ...t,
      messages: [...t.messages, { id: Date.now().toString(), sender: "user", content: text, time: now }],
      lastActivity: now,
      participants: [...new Set([...t.participants, ...mentionedIds])],
    }));
    setInput(""); setShowAC(false);

    const mentionsDept = text.includes("@DepartmentAI");
    const docRead = isDocRead(text);
    const permReq = isPermReq(text);

    setTimeout(() => {
      const t2 = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      let reply: Msg;
      if (permReq) {
        const docName = extractDoc(text);
        const msgId = (Date.now() + 1).toString();
        reply = { id: msgId, sender: "dept", content: `Đã nhận yêu cầu. Tôi sẽ gửi thông báo tới owner của "${docName}" để xin cấp quyền chỉnh sửa.`, time: t2, permState: "pending", permDoc: docName };
        onPermissionRequest?.(docName, msgId);
      } else if (mentionsDept && docRead) {
        reply = { id: (Date.now() + 1).toString(), sender: "dept", content: "Việc đọc & tóm tắt tài liệu nằm ngoài scope của tôi.\n\nHãy hỏi @LumiAI để được tóm tắt →", time: t2, isRedirect: true, redirectTarget: "LumiAI" };
        setTimeout(() => {
          updateThread(activeId, (t) => ({ ...t, messages: [...t.messages, { id: (Date.now() + 2).toString(), sender: "lumi", content: "Đã nhận. Đang tóm tắt từ context...", time: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) }] }));
        }, 600);
      } else if (mentionsDept) {
        reply = { id: (Date.now() + 1).toString(), sender: "dept", content: "Đã nhận lệnh. Đang thực thi trong workspace...", time: t2 };
      } else {
        reply = { id: (Date.now() + 1).toString(), sender: "lumi", content: "Đang xử lý từ tài liệu trong context...", time: t2 };
      }
      updateThread(activeId, (t) => ({ ...t, messages: [...t.messages, reply], lastActivity: t2 }));
    }, 700);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value; setInput(val);
    const at = val.lastIndexOf("@");
    if (at !== -1 && !val.slice(at).includes(" ")) { setAcQuery(val.slice(at + 1)); setShowAC(true); } else setShowAC(false);
  };

  const AI_AC = [
    { id: "dept-ai", label: "DepartmentAI", sub: "Thực thi lệnh workspace", colors: DEPT, isMember: false, member: null },
    { id: "lumi-ai", label: "LumiAI", sub: "Đọc & tóm tắt tài liệu", colors: LUMI, isMember: false, member: null },
  ];
  const MEMBER_AC = members.map((m) => ({ id: m.id, label: m.name, sub: `${m.role} · thêm vào thread`, colors: null, isMember: true, member: m }));
  const filteredAC = [...AI_AC, ...MEMBER_AC].filter((o) =>
    o.label.toLowerCase().includes(acQuery.toLowerCase()) ||
    o.label.split(" ").some((w) => w.toLowerCase().startsWith(acQuery.toLowerCase()))
  );
  const handleACSelect = (opt: typeof filteredAC[0]) => {
    const at = input.lastIndexOf("@");
    const mention = opt.isMember ? "@" + opt.label.split(" ").slice(-1)[0] : "@" + opt.label;
    setInput(input.slice(0, at) + mention + " ");
    setShowAC(false); inputRef.current?.focus();
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full bg-[#13151f]">

      {/* ── Main tab bar: Chat | Danh sách ── */}
      <div className="flex-none flex items-center border-b border-[#ffffff0f] bg-[#0f1117]">
        <button
          onClick={() => setTab("chat")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-medium transition-colors relative ${tab === "chat" ? "text-white" : "text-[#6b7280] hover:text-[#9ca3af]"}`}
        >
          <span>Chat</span>
          {tab === "chat" && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-500 rounded-t-full" />}
        </button>
        <button
          onClick={() => setTab("list")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-medium transition-colors relative ${tab === "list" ? "text-white" : "text-[#6b7280] hover:text-[#9ca3af]"}`}
        >
          <List size={11} />
          <span>Danh sách</span>
          {totalUnread > 0 && <span className="w-3.5 h-3.5 rounded-full bg-violet-600 text-[8px] font-bold text-white flex items-center justify-center">{totalUnread}</span>}
          {tab === "list" && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-500 rounded-t-full" />}
        </button>
        {onClose && (
          <button onClick={onClose} className="flex-none w-8 flex items-center justify-center py-2.5 text-[#4b5563] hover:text-white transition-colors">
            <X size={12} />
          </button>
        )}
      </div>

      {/* ── Thread sub-tabs (only when Chat tab active) ── */}
      {tab === "chat" && (
        <div className="flex-none flex items-center border-b border-[#ffffff08] bg-[#13151f] overflow-x-auto">
          {recentThreads.map((t) => (
            <div
              key={t.id}
              onClick={() => setActiveId(t.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 cursor-pointer flex-none transition-colors border-b-2 ${
                t.id === activeId
                  ? "border-violet-500 bg-violet-500/8 text-white"
                  : "border-transparent text-[#6b7280] hover:text-[#9ca3af] hover:bg-white/4"
              }`}
              style={{ maxWidth: 100 }}
            >
              <span className="text-[10px] font-medium truncate flex-1 min-w-0">{t.title}</span>
              {t.unread > 0 && <span className="w-3.5 h-3.5 rounded-full bg-violet-500 text-[7px] font-bold text-white flex items-center justify-center flex-none">{t.unread}</span>}
              <button
                onClick={(e) => closeRecent(t.id, e)}
                className="flex-none w-3.5 h-3.5 flex items-center justify-center rounded text-[#4b5563] hover:text-white hover:bg-white/10 transition-colors"
              >
                <X size={9} />
              </button>
            </div>
          ))}
          <button onClick={newThread} className="flex-none px-2 py-1.5 text-[#4b5563] hover:text-[#9ca3af] transition-colors">
            <Plus size={11} />
          </button>
        </div>
      )}

      {/* ── Danh sách tab ── */}
      {tab === "list" && (
        <div className="flex flex-col flex-1 overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b border-[#ffffff08]">
            <p className="text-[10px] text-[#6b7280]">{threads.length} threads</p>
            <button onClick={newThread} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-600/20 border border-violet-500/20 text-[10px] text-violet-400 hover:bg-violet-600/30 transition-colors">
              <Plus size={10} /> New thread
            </button>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-[#ffffff05]">
            {threads.map((t) => <ThreadRow key={t.id} thread={t} members={members} active={t.id === activeId} onClick={() => openThread(t.id)} />)}
          </div>
        </div>
      )}

      {/* ── Chat tab content ── */}
      {tab === "chat" && (
        <>
          {/* Thread header */}
          <div className="flex-none flex items-center gap-2 px-3 py-2 border-b border-[#ffffff08]">
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-semibold text-white truncate">{thread.title}</p>
              {thread.contextFiles && <div className="flex items-center gap-1 mt-0.5"><File size={8} className="text-[#4b5563]" /><span className="text-[9px] text-[#4b5563] truncate">{thread.contextFiles.join(" · ")}</span></div>}
            </div>
            <div className="relative flex-none">
              <ParticipantBadge participants={thread.participants} members={members} onClick={(e) => { e.stopPropagation(); setShowParticipants(!showParticipants); }} />
              {showParticipants && <ParticipantPopover participants={thread.participants} members={members} onClose={() => setShowParticipants(false)} />}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
            {thread.messages.length === 0 ? (
              <div className="mt-3 rounded-xl border border-[#ffffff0a] bg-[#1a1d2e] p-3.5 space-y-3">
                <p className="text-[11px] text-[#9ca3af] leading-relaxed">Gọi <span className="text-violet-400 font-medium">LumiAI</span> để đọc tài liệu, <span className="text-emerald-400 font-medium">@DepartmentAI</span> để thực thi lệnh, hoặc <span className="text-[#9ca3af] font-medium">@tên member</span> để thêm người vào thread.</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { icon: <FileText size={12} />, label: "Tóm tắt tài liệu", pre: "" },
                    { icon: <Sparkles size={12} />, label: "Brainstorm ý tưởng", pre: "" },
                    { icon: <Zap size={12} />, label: "Tạo folder mới", pre: "@DepartmentAI " },
                    { icon: <ChevronRight size={12} />, label: "Tìm theo từ khóa", pre: "" },
                  ].map((c) => (
                    <button key={c.label} onClick={() => { setInput(c.pre + c.label); inputRef.current?.focus(); }} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0f1117] border border-[#ffffff08] text-[10px] text-[#9ca3af] hover:text-white hover:bg-[#1a1d2e] transition-all text-left">
                      <span className="text-violet-400 flex-none">{c.icon}</span>{c.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              thread.messages.map((msg) => <Bubble key={msg.id} msg={msg} members={members} />)
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="flex-none px-3 pb-3 pt-1.5 border-t border-[#ffffff0f]">
            <div className="flex items-center gap-1.5 mb-1.5 px-0.5">
              <span className={`w-1.5 h-1.5 rounded-full flex-none transition-colors ${isDeptMode ? "bg-emerald-400" : "bg-violet-400"}`} />
              <p className="text-[9px] text-[#4b5563]">
                {isDeptMode
                  ? <span className={DEPT.name}>Department AI · Thực thi lệnh</span>
                  : <>Gõ <kbd className="px-1 py-0.5 rounded bg-[#1e1635] border border-violet-500/20 text-violet-400 font-mono text-[9px]">@</kbd> để gọi AI hoặc thêm member</>
                }
              </p>
            </div>
            {showAC && filteredAC.length > 0 && (
              <div className="mb-1.5 rounded-xl border border-[#ffffff0f] bg-[#1a1d2e] shadow-xl overflow-hidden">
                {filteredAC.map((opt) => (
                  <button key={opt.id} onMouseDown={() => handleACSelect(opt)} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-[#1e2235] transition-colors text-left">
                    {opt.isMember && opt.member ? (
                      <div style={{ width: 24, height: 24, background: opt.member.color, fontSize: 10 }} className="rounded-full flex items-center justify-center text-white font-bold flex-none">{opt.member.avatar}</div>
                    ) : (
                      <span className={`w-6 h-6 rounded-lg bg-gradient-to-br ${opt.colors!.gradient} flex items-center justify-center text-white flex-none`}>
                        {opt.id === "dept-ai" ? <Zap size={12} /> : <Bot size={12} />}
                      </span>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className={`text-[11px] font-semibold truncate ${opt.isMember ? "text-white" : opt.colors!.name}`}>@{opt.isMember ? opt.label.split(" ").slice(-1)[0] : opt.label}</p>
                      <p className="text-[9px] text-[#6b7280] truncate">{opt.sub}</p>
                    </div>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded border flex-none ${opt.isMember ? "bg-[#1e2235] border-[#ffffff0a] text-[#6b7280]" : opt.colors!.badge}`}>
                      {opt.isMember ? <><UserPlus size={8} className="inline mr-0.5" />add</> : opt.id === "dept-ai" ? "cmd" : "doc"}
                    </span>
                  </button>
                ))}
              </div>
            )}
            <div className={`flex items-center gap-2 bg-[#1a1d2e] rounded-xl px-3 py-2 border transition-all ${focused ? activeColors.border : "border-[#ffffff0a]"}`}>
              <span className={`w-1.5 h-1.5 rounded-full flex-none transition-colors ${isDeptMode ? "bg-emerald-400" : "bg-violet-400"}`} />
              <input ref={inputRef} value={input} onChange={handleInputChange} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()} placeholder={isDeptMode ? "Nhập lệnh cho DepartmentAI..." : "Nhắn tin..."} className="flex-1 bg-transparent text-[12px] text-white placeholder:text-[#4b5563] outline-none" />
              <button onClick={handleSend} disabled={!input.trim()} className={`w-6 h-6 flex items-center justify-center rounded-lg transition-colors flex-none ${input.trim() ? activeColors.send : "bg-[#1e2235] text-[#374151] cursor-not-allowed"}`}>
                <Send size={11} className="text-white" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
