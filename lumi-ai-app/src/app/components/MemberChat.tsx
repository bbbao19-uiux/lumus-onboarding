import { useState, useRef, useEffect } from "react";
import { ArrowLeft, Send, Circle, AtSign } from "lucide-react";

export interface Member {
  id: string;
  name: string;
  avatar: string;
  color: string;
  status: "online" | "away" | "offline";
  role: string;
}

interface DmMessage {
  id: string;
  from: "me" | "them";
  content: string;
  time: string;
}

type DmStore = Record<string, DmMessage[]>;

const STATUS_COLOR: Record<Member["status"], string> = {
  online: "bg-emerald-400",
  away: "bg-amber-400",
  offline: "bg-[#374151]",
};

const STATUS_LABEL: Record<Member["status"], string> = {
  online: "Đang hoạt động",
  away: "Vắng mặt",
  offline: "Ngoại tuyến",
};

const SEED_DMS: DmStore = {
  m1: [
    { id: "1", from: "them", content: "Bạn đã xem file RetentionStrategy chưa?", time: "9:10" },
    { id: "2", from: "me", content: "Chưa, mình đang xem. File này của bạn à?", time: "9:11" },
    { id: "3", from: "them", content: "Đúng, mình tạo tuần trước. Cần chỉnh sửa thì báo mình nhé!", time: "9:12" },
  ],
  m2: [
    { id: "1", from: "them", content: "Sprint này task của bạn tiến độ sao rồi?", time: "Hôm qua" },
  ],
};

function Avatar({ member, size = 8 }: { member: Member; size?: number }) {
  const px = size * 4;
  return (
    <div className="relative flex-none" style={{ width: px, height: px }}>
      <div
        style={{ width: px, height: px, background: member.color }}
        className="rounded-full flex items-center justify-center text-white font-bold"
        // font size ~40% of avatar size
        children={<span style={{ fontSize: px * 0.38 }}>{member.avatar}</span>}
      />
      <span
        className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#13151f] ${STATUS_COLOR[member.status]}`}
      />
    </div>
  );
}

export function MemberChat({ members }: { members: Member[] }) {
  const [activeMember, setActiveMember] = useState<Member | null>(null);
  const [dms, setDms] = useState<DmStore>(SEED_DMS);
  const [input, setInput] = useState("");
  const [showMentionHint, setShowMentionHint] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const currentMessages = activeMember ? (dms[activeMember.id] ?? []) : [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentMessages]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInput(val);
    setShowMentionHint(val.includes("@"));
  };

  const handleSend = () => {
    if (!input.trim() || !activeMember) return;
    const now = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    const msg: DmMessage = { id: Date.now().toString(), from: "me", content: input.trim(), time: now };
    setDms((prev) => ({ ...prev, [activeMember.id]: [...(prev[activeMember.id] ?? []), msg] }));
    setInput("");
    setShowMentionHint(false);

    // Simulate reply
    setTimeout(() => {
      const reply: DmMessage = {
        id: (Date.now() + 1).toString(),
        from: "them",
        content: "Đã nhận! Mình sẽ phản hồi sớm.",
        time: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
      };
      setDms((prev) => ({ ...prev, [activeMember.id]: [...(prev[activeMember.id] ?? []), reply] }));
    }, 1000);
  };

  const unread = (memberId: string) => {
    const msgs = dms[memberId] ?? [];
    return msgs.filter((m) => m.from === "them").length > 0 && memberId === "m2" ? 1 : 0;
  };

  // ── Member list ──
  if (!activeMember) {
    return (
      <div className="flex flex-col h-full bg-[#13151f]">
        <div className="px-4 py-3.5 border-b border-[#ffffff0f]">
          <p className="text-[13px] font-semibold text-white">Members</p>
          <p className="text-[10px] text-[#6b7280] mt-0.5">Design hub · {members.length} thành viên</p>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {members.map((m) => (
            <button
              key={m.id}
              onClick={() => setActiveMember(m)}
              className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 transition-colors text-left group"
            >
              <Avatar member={m} size={9} />
              <div className="flex-1 min-w-0">
                <p className="text-[12px] font-medium text-white truncate">{m.name}</p>
                <p className="text-[10px] text-[#6b7280]">
                  <span className={`inline-block w-1.5 h-1.5 rounded-full ${STATUS_COLOR[m.status]} mr-1 align-middle`} />
                  {STATUS_LABEL[m.status]} · {m.role}
                </p>
              </div>
              {unread(m.id) > 0 && (
                <span className="w-4 h-4 rounded-full bg-violet-600 text-[9px] font-bold text-white flex items-center justify-center flex-none">
                  {unread(m.id)}
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="px-4 py-3 border-t border-[#ffffff0f]">
          <p className="text-[10px] text-[#4b5563]">
            Gõ <span className="text-violet-400">@tên</span> trong chat AI để mention thành viên
          </p>
        </div>
      </div>
    );
  }

  // ── DM conversation ──
  return (
    <div className="flex flex-col h-full bg-[#13151f]">
      {/* Header */}
      <div className="flex items-center gap-3 px-3 py-3 border-b border-[#ffffff0f]">
        <button
          onClick={() => setActiveMember(null)}
          className="w-6 h-6 flex items-center justify-center rounded text-[#6b7280] hover:text-white hover:bg-white/5 transition-colors flex-none"
        >
          <ArrowLeft size={14} />
        </button>
        <Avatar member={activeMember} size={8} />
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold text-white leading-tight truncate">{activeMember.name}</p>
          <p className="text-[10px] text-[#6b7280] leading-tight">
            <span className={`inline-block w-1.5 h-1.5 rounded-full ${STATUS_COLOR[activeMember.status]} mr-1 align-middle`} />
            {STATUS_LABEL[activeMember.status]}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {currentMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-center px-4">
            <Avatar member={activeMember} size={12} />
            <p className="text-[12px] font-medium text-white mt-1">{activeMember.name}</p>
            <p className="text-[11px] text-[#6b7280]">
              Bắt đầu cuộc trò chuyện với {activeMember.name.split(" ")[0]}
            </p>
          </div>
        ) : (
          currentMessages.map((msg) => (
            <div key={msg.id} className={`flex gap-2 items-end ${msg.from === "me" ? "flex-row-reverse" : ""}`}>
              {msg.from === "them" && (
                <div className="flex-none w-5 h-5 rounded-full overflow-hidden mb-0.5">
                  <div
                    style={{ background: activeMember.color }}
                    className="w-full h-full flex items-center justify-center text-white font-bold text-[9px]"
                  >
                    {activeMember.avatar}
                  </div>
                </div>
              )}
              <div
                className={`max-w-[78%] rounded-2xl px-3 py-2 text-[11px] leading-relaxed ${
                  msg.from === "me"
                    ? "bg-[#2a2040] border border-violet-500/10 text-white rounded-br-sm"
                    : "bg-[#1e2235] border border-[#ffffff08] text-[#d1d5db] rounded-bl-sm"
                }`}
              >
                {/* Highlight @mentions in message */}
                <p>
                  {msg.content.split(/(@\S+)/g).map((part, i) =>
                    part.startsWith("@") ? (
                      <span key={i} className="text-violet-400 font-medium">{part}</span>
                    ) : (
                      <span key={i}>{part}</span>
                    )
                  )}
                </p>
                <p className={`text-[9px] mt-1 ${msg.from === "me" ? "text-violet-300/30 text-right" : "text-[#4b5563]"}`}>
                  {msg.time}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex-none px-3 pb-3 pt-2 border-t border-[#ffffff0f]">
        {showMentionHint && (
          <div className="flex items-center gap-1.5 mb-1.5 px-1">
            <AtSign size={10} className="text-violet-400" />
            <p className="text-[9px] text-violet-400">Mention sẽ gửi thông báo tới thành viên đó</p>
          </div>
        )}
        <div className="flex items-center gap-2 bg-[#1e2235] rounded-xl px-3 py-2 border border-[#ffffff0a] focus-within:border-[#ffffff1a] transition-colors">
          <input
            ref={inputRef}
            value={input}
            onChange={handleInputChange}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
            placeholder={`Nhắn với ${activeMember.name.split(" ")[0]}...`}
            className="flex-1 bg-transparent text-[12px] text-white placeholder:text-[#4b5563] outline-none"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            className="w-6 h-6 flex items-center justify-center rounded-lg bg-[#2a2a3e] hover:bg-violet-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex-none"
          >
            <Send size={11} className="text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}
