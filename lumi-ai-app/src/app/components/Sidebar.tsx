import { useState } from "react";
import { Sparkles, ChevronDown, Plus, FolderOpen, GitBranch, Bot } from "lucide-react";
import { AccountMenu, type Account } from "./DeptModals";

// ── Chat history ──────────────────────────────────────────────────────────────

interface Chat { id: string; title: string; }

const CHATS: Chat[] = [
  { id: "c1", title: "Chiến lược tái định vị thương hiệu 2025" },
  { id: "c2", title: "Phân tích tệp khách hàng Q2" },
  { id: "c3", title: "Workflow onboarding cho thành viên mới" },
  { id: "c4", title: "Brainstorm tính năng gamification" },
  { id: "c5", title: "Tóm tắt RetentionStrategy.docx" },
  { id: "c6", title: "KPI Q3 và roadmap sản phẩm" },
  { id: "c7", title: "Checklist ra mắt sản phẩm mới" },
  { id: "c8", title: "So sánh đối thủ cạnh tranh" },
  { id: "c9", title: "Phân tích churn rate tháng 4" },
  { id: "c10", title: "Ý tưởng campaign tháng 6" },
];

function getDepts(type: Account["type"]): { id: string; name: string }[] {
  if (type === "team-with-dept" || type === "sava-meta") return [{ id: "design-hub", name: "Design hub" }];
  return [];
}

// ── Props ─────────────────────────────────────────────────────────────────────

export interface SidebarProps {
  currentAccount: Account;
  view: "department" | "ai-chat" | "workflow" | "super-agent";
  activeChat: string | null;
  onLogoClick: () => void;
  onSelectDept: (id: string) => void;
  onSelectChat: (id: string) => void;
  onSelectWorkflow: () => void;
  onSelectSuperAgent: () => void;
  onCreateDept: () => void;
  onSwitchAccount: () => void;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function Sidebar({
  currentAccount, view, activeChat,
  onLogoClick, onSelectDept, onSelectChat, onSelectWorkflow, onSelectSuperAgent, onCreateDept, onSwitchAccount,
}: SidebarProps) {
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const depts = getDepts(currentAccount.type);

  return (
    <aside className="flex flex-col w-52 flex-none bg-[#13151f] border-r border-[#ffffff0f] h-full overflow-hidden">

      {/* ── 1. Logo ── */}
      <button
        onClick={onLogoClick}
        className="flex items-center gap-2.5 px-4 py-4 border-b border-[#ffffff0f] hover:bg-white/5 transition-colors group w-full text-left flex-none"
      >
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none group-hover:scale-105 transition-transform">
          <Sparkles size={14} className="text-white" />
        </div>
        <div>
          <p className="text-[13px] font-bold text-white leading-tight">Lumi</p>
          <p className="text-[9px] text-[#6b7280] leading-tight">AI</p>
        </div>
      </button>

      {/* ── 2. Phòng ban ── */}
      <div className="flex-none border-b border-[#ffffff0f] pt-3 pb-2">
        <p className="px-4 pb-1.5 text-[9px] text-[#4b5563] uppercase tracking-widest">Phòng ban</p>
        <div className="px-2">
          {depts.length === 0 ? (
            <p className="px-2 py-1 text-[11px] text-[#4b5563]">Chưa có phòng ban nào</p>
          ) : (
            depts.map((d) => (
              <button
                key={d.id}
                onClick={() => onSelectDept(d.id)}
                className={`w-full flex items-center gap-2 px-2 py-2 rounded-lg text-[12px] transition-colors ${
                  view === "department"
                    ? "bg-violet-600/20 text-violet-300"
                    : "text-[#9ca3af] hover:text-white hover:bg-white/5"
                }`}
              >
                <div className="w-4 h-4 rounded bg-violet-500/20 flex items-center justify-center flex-none">
                  <FolderOpen size={10} className="text-violet-400" />
                </div>
                <span className="truncate flex-1 text-left">{d.name}</span>
              </button>
            ))
          )}
          {/* Create dept button — logic handled by onCreateDept in App */}
          <button
            onClick={onCreateDept}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] text-[#4b5563] hover:text-[#9ca3af] hover:bg-white/5 transition-colors mt-0.5"
          >
            <Plus size={12} className="flex-none" />
            <span>Tạo phòng ban</span>
          </button>
        </div>
      </div>

      {/* ── 2.5 Quy trình mẫu ── */}
      <div className="flex-none border-b border-[#ffffff0f] py-2 px-2">
        <button
          onClick={onSelectWorkflow}
          className={`w-full flex items-center gap-2 px-2 py-2 rounded-lg text-[12px] transition-colors ${
            view === "workflow"
              ? "bg-violet-600/20 text-violet-300"
              : "text-[#9ca3af] hover:text-white hover:bg-white/5"
          }`}
        >
          <div className={`w-4 h-4 rounded flex items-center justify-center flex-none ${view === "workflow" ? "bg-violet-500/20" : "bg-[#ffffff08]"}`}>
            <GitBranch size={10} className={view === "workflow" ? "text-violet-400" : "text-[#6b7280]"} />
          </div>
          <span className="truncate flex-1 text-left">Quy trình mẫu</span>
        </button>
      </div>

      {/* ── 2.6 Super Agent ── */}
      <div className="flex-none border-b border-[#ffffff0f] py-2 px-2">
        <button
          onClick={onSelectSuperAgent}
          className={`w-full flex items-center gap-2 px-2 py-2 rounded-lg text-[12px] transition-colors ${
            view === "super-agent"
              ? "bg-violet-600/20 text-violet-300"
              : "text-[#9ca3af] hover:text-white hover:bg-white/5"
          }`}
        >
          <div className={`w-4 h-4 rounded flex items-center justify-center flex-none ${view === "super-agent" ? "bg-violet-500/20" : "bg-[#ffffff08]"}`}>
            <Bot size={10} className={view === "super-agent" ? "text-violet-400" : "text-[#6b7280]"} />
          </div>
          <span className="truncate flex-1 text-left">Super Agent</span>
        </button>
      </div>

      {/* ── 3. Chats ── */}
      <div className="flex flex-col flex-1 min-h-0 border-b border-[#ffffff0f]">
        <div className="flex items-center justify-between px-4 pt-3 pb-1.5 flex-none">
          <p className="text-[9px] text-[#4b5563] uppercase tracking-widest">Chats</p>
          <button
            onClick={onLogoClick}
            title="Chat mới"
            className="w-4 h-4 flex items-center justify-center rounded text-[#4b5563] hover:text-[#9ca3af] hover:bg-white/10 transition-colors"
          >
            <Plus size={11} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-2">
          {CHATS.map((c) => (
            <button
              key={c.id}
              onClick={() => onSelectChat(c.id)}
              className={`w-full text-left px-2 py-1.5 rounded-lg text-[11px] truncate transition-colors ${
                activeChat === c.id && view === "ai-chat"
                  ? "bg-white/10 text-white"
                  : "text-[#6b7280] hover:text-white hover:bg-white/5"
              }`}
            >
              {c.title}
            </button>
          ))}
        </div>
      </div>

      {/* ── 4. Tài khoản ── */}
      <div className="relative px-3 py-3 flex-none">
        <button
          onClick={() => setShowAccountMenu(!showAccountMenu)}
          className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors"
        >
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-pink-500 to-orange-400 flex items-center justify-center flex-none text-[9px] font-bold text-white">Q</div>
          <p className="text-[11px] text-[#9ca3af] truncate flex-1">{currentAccount.email.slice(0, 18)}...</p>
          <ChevronDown size={10} className="text-[#4b5563] flex-none" />
        </button>
        {showAccountMenu && (
          <AccountMenu
            account={currentAccount}
            onSwitch={() => { onSwitchAccount(); setShowAccountMenu(false); }}
            onClose={() => setShowAccountMenu(false)}
          />
        )}
      </div>
    </aside>
  );
}
