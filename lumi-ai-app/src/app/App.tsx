import { useState, useRef, useEffect, useCallback } from "react";
import {
  FolderOpen, Clock, Eye, Upload, MoreHorizontal, Search, Bell, File, Folder,
  Bot, X, FileText, AlertCircle, Lock, Unlock, Zap, ShieldCheck,
  Check, History, Save, Plus, Star, Info,
} from "lucide-react";
import { ChatPanel } from "./components/ChatPanel";
import { WorkflowPage } from "./components/WorkflowPage";
import { SuperAgentPage } from "./components/SuperAgentPage";
import { WorkspacePage } from "./components/WorkspacePage";
import { AIChat } from "./components/AIChat";
import { Sidebar } from "./components/Sidebar";
import { PricingPage } from "./components/PricingPage";
import {
  DepartmentBenefitsModal, DepartmentLimitModal,
  CreateDepartmentModal, SwitchAccountModal, SavaMetaWelcomeModal,
  ACCOUNTS, type Account, type AccountType,
} from "./components/DeptModals";
import { CreateNotificationModal } from "./components/notifications/CreateNotificationModal";
import { JunkScanner } from "./components/JunkScanner";
import { MascotNotifier } from "./components/notifications/MascotNotifier";
import type { MascotAnnouncement } from "./components/notifications/MascotNotifier";
import { Toaster } from "sonner";
import type { Member } from "./components/MemberChat";

// ── Notification types ────────────────────────────────────────────────────────

interface Notification {
  id: string;
  type: "permission_request" | "info" | "urgent" | "system";
  docName?: string;
  title?: string;
  message?: string;
  requester?: string;
  time: string;
  approved?: boolean;
  read?: boolean;
}

// ── Members ───────────────────────────────────────────────────────────────────

const MEMBERS: Member[] = [
  { id: "m1", name: "Nguyen Van A", avatar: "A", color: "#7c3aed", status: "online", role: "Designer" },
  { id: "m2", name: "Tran Thi B", avatar: "B", color: "#0891b2", status: "away", role: "PM" },
  { id: "m3", name: "Le Van C", avatar: "C", color: "#059669", status: "offline", role: "Developer" },
];

// ── Doc types ─────────────────────────────────────────────────────────────────

interface Doc {
  id: string; name: string; type: string; updatedAt: string;
  starred: boolean; owner: string;
  versions: { label: string; savedAt: string }[];
}

const INITIAL_DOCS: Doc[] = [
  { id: "d1", name: "Retention On Platform.docx", type: "docx", updatedAt: "Hôm nay, 9:30 SA", starred: true, owner: "m1", versions: [{ label: "v1.0 — Bản gốc", savedAt: "12/05" }, { label: "v1.1 — Cập nhật KPI", savedAt: "15/05" }] },
  { id: "d2", name: "LUMI Product Brief.md", type: "md", updatedAt: "Hôm qua, 3:00 CH", starred: false, owner: "me", versions: [{ label: "v1.0 — Bản gốc", savedAt: "10/05" }] },
];

// ── Doc icon ──────────────────────────────────────────────────────────────────

function DocIcon({ type }: { type: string }) {
  const s: Record<string, string> = { docx: "bg-blue-500/20 text-blue-400", pdf: "bg-red-500/20 text-red-400", md: "bg-emerald-500/20 text-emerald-400" };
  return <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold flex-none ${s[type] ?? "bg-gray-500/20 text-gray-400"}`}>{type.toUpperCase().slice(0, 3)}</div>;
}

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon }: { label: string; value: number; icon: any }) {
  return (
    <div className="flex-1 min-w-0 bg-[#1a1d2e] rounded-xl p-3.5 border border-[#ffffff08]">
      <Icon size={14} className="text-[#4b5563] mb-2" />
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-[11px] text-[#6b7280] mt-0.5">{label}</p>
    </div>
  );
}

// ── Doc card ─────────────────────────────────────────────────────────────────

function DocCard({ doc, ownerMember, hasAccess, onRequestAccess }: { doc: Doc; ownerMember: Member | undefined; hasAccess: boolean; onRequestAccess: (doc: Doc) => void }) {
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState("Nội dung tài liệu. Bạn có thể chỉnh sửa sau khi được cấp quyền.\n\n— Retention strategy overview\n— KPI targets Q3\n— Gamification roadmap");
  const [versions, setVersions] = useState(doc.versions);
  const [showVer, setShowVer] = useState(false);
  const [saved, setSaved] = useState(false);
  const isOwned = doc.owner === "me";
  const canEdit = isOwned || hasAccess;

  const handleSave = () => {
    setVersions((v) => [...v, { label: `v${v.length + 1}.0 — Chỉnh sửa mới`, savedAt: new Date().toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }) }]);
    setEditing(false); setSaved(true); setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="rounded-xl bg-[#1a1d2e] border border-[#ffffff08] overflow-hidden">
      <div className="flex items-center gap-2.5 px-3 py-2.5 group">
        <DocIcon type={doc.type} />
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-medium text-white truncate">{doc.name}</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <p className="text-[10px] text-[#6b7280]">{doc.updatedAt}</p>
            {ownerMember && <span className="text-[10px] text-[#4b5563]">· {ownerMember.name.split(" ").pop()}</span>}
          </div>
        </div>
        {doc.starred && <Star size={12} className="text-amber-400 flex-none" />}
        {isOwned ? (
          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 flex-none">mine</span>
        ) : hasAccess ? (
          <span className="flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 flex-none"><Unlock size={8} /> edit</span>
        ) : (
          <button onClick={() => onRequestAccess(doc)} className="flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 hover:bg-amber-500/20 transition-colors flex-none"><Lock size={8} /> xin quyền</button>
        )}
        <button className="opacity-0 group-hover:opacity-100 transition-opacity text-[#6b7280] hover:text-white flex-none"><MoreHorizontal size={14} /></button>
      </div>
      {saved && <div className="mx-3 mb-2 flex items-center gap-1.5 text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2.5 py-1.5"><Check size={11} /> Phiên bản mới đã được lưu</div>}
      {canEdit && (
        <div className="mx-3 mb-3">
          {editing ? (
            <div className="space-y-2">
              <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4} className="w-full bg-[#0f1117] border border-violet-500/30 rounded-lg px-3 py-2 text-[11px] text-[#d1d5db] leading-relaxed outline-none resize-none focus:border-violet-500/60 transition-colors" />
              <div className="flex items-center gap-2">
                <button onClick={handleSave} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-[10px] text-white transition-colors"><Save size={10} /> Lưu phiên bản mới</button>
                <button onClick={() => setEditing(false)} className="px-3 py-1.5 rounded-lg bg-[#1e2235] text-[10px] text-[#9ca3af] hover:text-white transition-colors">Huỷ</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setEditing(true)} className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-dashed border-[#ffffff10] text-[10px] text-[#6b7280] hover:text-white hover:border-violet-500/30 transition-colors">
              <FileText size={10} /> Mở & chỉnh sửa tài liệu
            </button>
          )}
        </div>
      )}
      <div className="border-t border-[#ffffff08]">
        <button onClick={() => setShowVer(!showVer)} className="w-full flex items-center gap-2 px-3 py-2 text-[10px] text-[#6b7280] hover:text-white transition-colors">
          <History size={10} /><span>{versions.length} phiên bản</span>
          {showVer ? <span className="ml-auto text-[#4b5563]">▴</span> : <span className="ml-auto text-[#4b5563]">▾</span>}
        </button>
        {showVer && <div className="px-3 pb-2.5 space-y-1">{versions.map((v, i) => <div key={i} className="flex items-center justify-between text-[10px]"><span className="text-[#9ca3af]">{v.label}</span><span className="text-[#4b5563]">{v.savedAt}</span></div>)}</div>}
      </div>
    </div>
  );
}

// ── Notification panel ────────────────────────────────────────────────────────

function NotificationPanel({ notifications, onApprove, onReject, onClose, defaultTab = "requests" }: {
  notifications: Notification[];
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onClose: () => void;
  defaultTab?: "announcements" | "requests";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<"announcements" | "requests">(defaultTab);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h);
  }, [onClose]);

  const pendingRequests = notifications.filter((n) => n.type === "permission_request" && !n.approved);
  const announcements = notifications.filter((n) => n.type !== "permission_request");
  const approved = notifications.filter((n) => n.type === "permission_request" && n.approved);

  return (
    <div ref={ref} className="absolute right-0 top-full mt-2 w-80 bg-[#1a1d2e] border border-[#ffffff0f] rounded-xl shadow-2xl z-50 overflow-hidden">
      {/* Header + tabs */}
      <div className="px-4 pt-3 border-b border-[#ffffff0f]">
        <p className="text-[13px] font-semibold text-white mb-2.5">Thông báo</p>
        <div className="flex gap-0 -mb-px">
          <button
            onClick={() => setActiveTab("announcements")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium border-b-2 transition-colors ${
              activeTab === "announcements"
                ? "text-white border-violet-500"
                : "text-[#6b7280] border-transparent hover:text-[#9ca3af]"
            }`}
          >
            Thông báo
            {announcements.length > 0 && (
              <span className="px-1.5 py-0.5 rounded text-[9px] bg-blue-500/20 text-blue-400">
                {announcements.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("requests")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium border-b-2 transition-colors ${
              activeTab === "requests"
                ? "text-white border-violet-500"
                : "text-[#6b7280] border-transparent hover:text-[#9ca3af]"
            }`}
          >
            Yêu cầu
            {pendingRequests.length > 0 && (
              <span className="px-1.5 py-0.5 rounded text-[9px] bg-amber-500/20 text-amber-400">
                {pendingRequests.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="max-h-80 overflow-y-auto">
        {/* Tab: Thông báo */}
        {activeTab === "announcements" && (
          announcements.length === 0 ? (
            <div className="px-4 py-6 text-center text-[11px] text-[#4b5563]">Chưa có thông báo nào</div>
          ) : (
            announcements.map((n) => (
              <div key={n.id} className="px-4 py-3 hover:bg-white/5 transition-colors border-b border-[#ffffff05]">
                <div className="flex items-start gap-2.5">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-none mt-0.5 ${
                    n.type === "urgent" ? "bg-amber-500/20 text-amber-400" :
                    n.type === "system" ? "bg-emerald-500/20 text-emerald-400" :
                    "bg-blue-500/20 text-blue-400"
                  }`}>
                    {n.type === "urgent" ? <AlertCircle size={12} /> : n.type === "system" ? <Zap size={12} /> : <Info size={12} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] font-medium text-white">{n.title}</p>
                      <span className="text-[9px] text-[#4b5563] flex-none mt-0.5">{n.time}</span>
                    </div>
                    <p className="text-[10px] text-[#9ca3af] mt-0.5 line-clamp-2">{n.message}</p>
                  </div>
                </div>
              </div>
            ))
          )
        )}

        {/* Tab: Yêu cầu */}
        {activeTab === "requests" && (
          pendingRequests.length === 0 && approved.length === 0 ? (
            <div className="px-4 py-6 text-center text-[11px] text-[#4b5563]">Không có yêu cầu nào</div>
          ) : (
            <>
              {pendingRequests.map((n) => (
                <div key={n.id} className="px-4 py-3 hover:bg-white/5 transition-colors border-b border-[#ffffff05]">
                  <div className="flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-none mt-0.5"><Zap size={12} className="text-white" /></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] text-white"><span className="font-medium text-emerald-400">@DepartmentAI</span> chuyển yêu cầu cấp quyền</p>
                      <p className="text-[10px] text-[#9ca3af] mt-0.5">File: <span className="text-white font-medium">"{n.docName}"</span></p>
                      <div className="flex items-center gap-2 mt-2">
                        <button onClick={() => onApprove(n.id)} className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[10px] text-white transition-colors"><ShieldCheck size={10} /> Phê duyệt</button>
                        <button onClick={() => onReject(n.id)} className="px-3 py-1 rounded-lg bg-[#252a41] text-[10px] text-[#9ca3af] hover:text-white transition-colors">Từ chối</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {approved.map((n) => (
                <div key={n.id} className="px-4 py-2.5 opacity-60 flex items-center gap-2">
                  <ShieldCheck size={12} className="text-emerald-400 flex-none" />
                  <p className="text-[11px] text-[#9ca3af]">Đã cấp quyền: <span className="text-white">"{n.docName}"</span></p>
                </div>
              ))}
            </>
          )
        )}
      </div>
    </div>
  );
}

// ── Tip banner ────────────────────────────────────────────────────────────────

function TipBanner({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3 bg-[#13151f] border border-[#ffffff0f] rounded-xl mb-5 text-[11px]">
      <div className="flex-none flex -space-x-1.5 mt-0.5">
        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center border-2 border-[#13151f] z-10"><Bot size={11} className="text-white" /></div>
        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center border-2 border-[#13151f]"><Bot size={11} className="text-white" /></div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-white mb-1">Hai AI, hai vai trò khác nhau trong Department</p>
        <p className="text-[#9ca3af] leading-relaxed">
          <span className="font-medium text-violet-400">LumiAI</span> đọc & tóm tắt tài liệu.{" "}
          <span className="font-medium text-emerald-400">@DepartmentAI</span> thực thi lệnh workspace & cấp quyền.
          Gõ <kbd className="px-1 py-0.5 rounded bg-[#1e1635] border border-violet-500/20 text-violet-400 font-mono text-[9px]">@</kbd> trong chat để gọi đúng AI.
        </p>
      </div>
      <button onClick={onDismiss} className="flex-none text-[#4b5563] hover:text-white transition-colors mt-0.5"><X size={13} /></button>
    </div>
  );
}

// ── Stats ─────────────────────────────────────────────────────────────────────

const STATS = [
  { label: "Đang làm việc", value: 2, icon: Clock },
  { label: "Tài liệu", value: 1, icon: FileText },
  { label: "Đang xem xét", value: 0, icon: Eye },
  { label: "Đã gắn sao", value: 0, icon: Star },
];

// ── Main App ──────────────────────────────────────────────────────────────────

export default function App() {
  // View state
  const [view, setView] = useState<"department" | "ai-chat" | "pricing" | "workflow" | "super-agent">("ai-chat");
  // Bumped on every logo click so <AIChat> remounts and drops back to its "new chat" screen.
  const [chatResetKey, setChatResetKey] = useState(0);
  const [prevView, setPrevView] = useState<"department" | "ai-chat">("ai-chat");
  const [activeChat, setActiveChat] = useState<string | null>(null);

  // Account
  const [currentAccount, setCurrentAccount] = useState<Account>(ACCOUNTS[3]);
  const [showSwitchAccount, setShowSwitchAccount] = useState(false);
  const [showSavaMetaWelcome, setShowSavaMetaWelcome] = useState(false);

  // Show Sava Meta welcome when account switches to sava-meta
  useEffect(() => {
    if (currentAccount.type === "sava-meta") setShowSavaMetaWelcome(true);
  }, [currentAccount.id]);

  // Department modals
  const [showBenefits, setShowBenefits] = useState(false);
  const [showLimit, setShowLimit] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showCreateNotification, setShowCreateNotification] = useState(false);

  // Department tab
  const [deptTab, setDeptTab] = useState<"files" | "workspace">("files");

  // Department state
  const [showTipBanner, setShowTipBanner] = useState(true);
  const [panelOpen, setPanelOpen] = useState(true);
  const [docs] = useState<Doc[]>(INITIAL_DOCS);
  const [grantedDocs, setGrantedDocs] = useState<Set<string>>(new Set());
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [mascotAnnouncement, setMascotAnnouncement] = useState<MascotAnnouncement | null>(null);
  const [chatPrefill, setChatPrefill] = useState("");

  const pendingCount = notifications.filter((n) => n.type === "permission_request" && !n.approved).length;
  const totalBadge = pendingCount;

  const handleSendNotification = (data: { title: string; message: string; type: "info" | "urgent" | "system" }) => {
    const id = Date.now().toString();
    const newNotif: Notification = { id, ...data, time: "Vừa xong", requester: "Admin", read: false };
    setNotifications((prev) => [newNotif, ...prev]);
    setMascotAnnouncement({ id, ...data, time: "Vừa xong" });
  };

  const handlePermissionRequest = (docName: string) => {
    setNotifications((prev) => [...prev, {
      id: Date.now().toString(), type: "permission_request", docName,
      requester: "Bạn", time: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }), approved: false,
    }]);
  };

  const handleApprove = (id: string) => {
    const n = notifications.find((x) => x.id === id);
    if (!n) return;
    setNotifications((prev) => prev.map((x) => x.id === id ? { ...x, approved: true } : x));
    setGrantedDocs((prev) => { const s = new Set(prev); if (n.docName) s.add(n.docName); return s; });
    setMascotAnnouncement({
      id: Date.now().toString(),
      type: "permission_granted",
      title: "Quyền truy cập đã được cấp!",
      message: `Bạn đã được cấp quyền chỉnh sửa "${n.docName}".`,
      time: "Vừa xong",
      greeting: "Tin vui cho bạn nè! 🎉",
    });
  };

  const handleReject = (id: string) => {
    const n = notifications.find((x) => x.id === id);
    if (!n) return;
    setNotifications((prev) => prev.filter((x) => x.id !== id));
    setMascotAnnouncement({
      id: Date.now().toString(),
      type: "permission_denied",
      title: "Yêu cầu bị từ chối",
      message: `Yêu cầu truy cập "${n.docName}" đã bị từ chối.`,
      time: "Vừa xong",
      greeting: "Hmm, có chút tin không hay... 😕",
    });
  };

  const handleRequestAccess = (doc: Doc) => {
    setChatPrefill(`@DepartmentAI xin quyền chỉnh sửa "${doc.name}" `);
    setPanelOpen(true);
    setTimeout(() => setChatPrefill(""), 200);
  };

  // Create department — routes based on account type
  const handleCreateDept = () => {
    const t: AccountType = currentAccount.type;
    if (t === "free" || t === "solo") setShowBenefits(true);
    else if (t === "team-with-dept" || t === "sava-meta") setShowLimit(true);
    else setShowCreate(true);
  };

  // Open pricing page (full-screen, hides everything else)
  const handleGoToPricing = useCallback(() => {
    setPrevView(view === "pricing" ? "department" : (view as "department" | "ai-chat"));
    setView("pricing");
    setShowBenefits(false);
  }, [view]);

  // Pricing page — full screen, hides everything else
  if (view === "pricing") {
    return (
      <div className="flex h-screen w-full bg-[#0a0b10] text-white overflow-hidden font-sans">
        <PricingPage
          currentAccount={currentAccount}
          onBack={() => setView(prevView)}
        />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-[#0f1117] text-white overflow-hidden font-sans">

      {/* ── Shared Sidebar ── */}
      <Sidebar
        currentAccount={currentAccount}
        view={view}
        activeChat={activeChat}
        onLogoClick={() => { setView("ai-chat"); setActiveChat(null); setChatResetKey(k => k + 1); }}
        onSelectDept={() => { setPrevView("department"); setView("department"); }}
        onSelectChat={(id) => { setPrevView("ai-chat"); setView("ai-chat"); setActiveChat(id); }}
        onSelectWorkflow={() => setView("workflow")}
        onSelectSuperAgent={() => setView("super-agent")}
        onCreateDept={handleCreateDept}
        onSwitchAccount={() => setShowSwitchAccount(true)}
      />

      {/* ── Main area ── */}
      <div className="flex flex-1 min-w-0 overflow-hidden">

        {/* Department view */}
        {view === "department" && (
          <>
            <main className="flex-1 min-w-0 overflow-y-auto">
              {/* Top bar + announcement banners (sticky together) */}
              <div className="sticky top-0 z-10">
              <div className="flex items-center justify-between px-6 py-3 bg-[#0f1117]/90 backdrop-blur border-b border-[#ffffff0f]">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-violet-500/20 flex items-center justify-center flex-none"><FolderOpen size={11} className="text-violet-400" /></div>
                  <p className="text-[13px] font-semibold text-white">Design hub</p>
                  <span className="text-[#4b5563] text-[12px]">/</span>
                  <p className="text-[12px] text-[#6b7280]">2 members</p>
                </div>
                <div className="flex items-center gap-2">
                  {/* Tab toggle */}
                  <div className="flex bg-[#1a1d2e] border border-[#ffffff08] rounded-lg p-0.5 gap-0.5">
                    <button
                      onClick={() => setDeptTab("files")}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-medium transition-all ${deptTab === "files" ? "bg-violet-600 text-white" : "text-[#6b7280] hover:text-white"}`}
                    >
                      <File size={10} /> Tài liệu
                    </button>
                    <button
                      onClick={() => setDeptTab("workspace")}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-medium transition-all ${deptTab === "workspace" ? "bg-violet-600 text-white" : "text-[#6b7280] hover:text-white"}`}
                    >
                      <Eye size={10} /> Workspace
                    </button>
                  </div>
                  {deptTab === "files" && <>
                    <button
                      onClick={() => setShowCreateNotification(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 rounded-lg border border-emerald-500/20 text-[11px] text-emerald-400 hover:text-emerald-300 font-medium transition-colors"
                    >
                      <Plus size={11} /> Tạo thông báo
                    </button>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1a1d2e] rounded-lg border border-[#ffffff08] text-[11px] text-[#6b7280]"><Search size={11} /><span>LUMI.md</span></div>
                    <button className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1a1d2e] rounded-lg border border-[#ffffff08] text-[11px] text-[#9ca3af] hover:text-white transition-colors"><Upload size={11} /> Upload</button>
                  </>}
                  <div className="relative">
                    <button onClick={() => setShowNotifications(!showNotifications)} className="relative w-7 h-7 flex items-center justify-center rounded-lg bg-[#1a1d2e] border border-[#ffffff08] text-[#9ca3af] hover:text-white transition-colors">
                      <Bell size={13} />
                      {totalBadge > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 border-2 border-[#0f1117] text-[8px] font-bold text-white flex items-center justify-center">{totalBadge}</span>}
                    </button>
                    {showNotifications && <NotificationPanel notifications={notifications} onApprove={handleApprove} onReject={handleReject} onClose={() => setShowNotifications(false)} defaultTab={pendingCount > 0 ? "requests" : "announcements"} />}
                  </div>
                </div>
              </div>
              </div>{/* end sticky wrapper */}

              {/* Workspace tab — full height, no scroll */}
              {deptTab === "workspace" && (
                <div className="flex-1 flex overflow-hidden" style={{ height: "calc(100vh - 52px)" }}>
                  <WorkspacePage />
                </div>
              )}

              {deptTab === "files" && <div className="px-6 py-5">
                {showTipBanner && <TipBanner onDismiss={() => setShowTipBanner(false)} />}

                {/* Stats */}
                <div className="flex gap-3 mb-6">
                  {STATS.map((s) => <StatCard key={s.label} {...s} />)}
                </div>

                {/* Junk scanner */}
                <section className="mb-6">
                  <JunkScanner />
                </section>

                {/* Recent files */}
                <section className="mb-6">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2"><Clock size={13} className="text-[#6b7280]" /><p className="text-[12px] font-semibold text-white">Recent working files</p></div>
                    <button className="text-[10px] text-[#6b7280] hover:text-white transition-colors">See all</button>
                  </div>
                  <div className="space-y-3">
                    {docs.map((doc) => (
                      <DocCard key={doc.id} doc={doc} ownerMember={MEMBERS.find((m) => m.id === doc.owner)} hasAccess={grantedDocs.has(doc.name)} onRequestAccess={handleRequestAccess} />
                    ))}
                  </div>
                </section>

                {/* Working folders */}
                <section className="mb-6">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2"><Folder size={13} className="text-[#6b7280]" /><p className="text-[12px] font-semibold text-white">Working folders</p></div>
                    <button className="text-[10px] text-[#6b7280] hover:text-white transition-colors">See all</button>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-3 rounded-xl bg-[#1a1d2e] border border-dashed border-[#ffffff14] text-[11px] text-[#4b5563]"><AlertCircle size={12} /> No folders found</div>
                </section>

                {/* Bottom row */}
                <div className="grid grid-cols-2 gap-4">
                  <section>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2"><File size={13} className="text-[#6b7280]" /><p className="text-[12px] font-semibold text-white">Self docs</p></div>
                      <button className="text-[10px] text-[#6b7280] hover:text-white transition-colors">See all</button>
                    </div>
                    <div className="space-y-1.5">
                      {docs.filter((d) => d.owner === "me").map((doc) => (
                        <div key={doc.id} className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#1a1d2e] border border-[#ffffff08] cursor-pointer hover:border-[#ffffff14] transition-colors">
                          <DocIcon type={doc.type} />
                          <div className="flex-1 min-w-0"><p className="text-[11px] font-medium text-white truncate">{doc.name}</p><p className="text-[10px] text-[#6b7280]">{doc.updatedAt}</p></div>
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 flex-none">approved</span>
                        </div>
                      ))}
                    </div>
                  </section>
                  <section>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2"><Bot size={13} className="text-[#6b7280]" /><p className="text-[12px] font-semibold text-white">Chat duyệt</p></div>
                      <button className="text-[10px] text-[#6b7280] hover:text-white transition-colors">See all</button>
                    </div>
                    <div className="flex flex-col items-center justify-center gap-2 px-3 py-6 rounded-xl bg-[#1a1d2e] border border-dashed border-[#ffffff14] text-[11px] text-[#4b5563]"><Bot size={18} className="text-[#374151]" />Không có tài liệu nào cần duyệt</div>
                  </section>
                </div>
              </div>}
            </main>

            {/* Right chat panel */}
            {panelOpen && deptTab === "files" && (
              <aside className="flex-none w-72 border-l border-[#ffffff0f] flex flex-col">
                <ChatPanel
                  onClose={() => setPanelOpen(false)}
                  prefillMessage={chatPrefill}
                  onPermissionRequest={handlePermissionRequest}
                  grantedPermissions={grantedDocs}
                />
              </aside>
            )}
          </>
        )}

        {/* AI Chat view */}
        {view === "ai-chat" && <AIChat key={chatResetKey} />}

        {/* Workflow view */}
        {view === "workflow" && <WorkflowPage />}

        {/* Super Agent view */}
        {view === "super-agent" && <SuperAgentPage />}
      </div>

      {/* Floating toggle (department only) */}
      {view === "department" && !panelOpen && (
        <button
          onClick={() => setPanelOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full flex items-center justify-center group"
          style={{ background: "linear-gradient(135deg,#7c3aed 0%,#4f46e5 100%)", boxShadow: "0 0 0 1px rgba(139,92,246,0.3),0 8px 32px rgba(109,40,217,0.45)" }}
        >
          <span className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" style={{ boxShadow: "0 0 0 4px rgba(139,92,246,0.25)" }} />
          <Bot size={22} className="text-white relative z-10" />
          <span className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 border-2 border-[#0f1117] flex items-center justify-center z-10"><Zap size={9} className="text-white" /></span>
          {totalBadge > 0 && <span className="absolute -top-1 -left-1 w-5 h-5 rounded-full bg-amber-500 border-2 border-[#0f1117] text-[9px] font-bold text-white flex items-center justify-center z-10">{totalBadge}</span>}
        </button>
      )}

      {/* Modals */}
      {showBenefits && <DepartmentBenefitsModal planName={currentAccount.plan} onClose={() => setShowBenefits(false)} onPricing={handleGoToPricing} />}
      {showSavaMetaWelcome && <SavaMetaWelcomeModal onClose={() => setShowSavaMetaWelcome(false)} />}
      {showLimit && <DepartmentLimitModal onClose={() => setShowLimit(false)} />}
      {showCreate && <CreateDepartmentModal onClose={() => setShowCreate(false)} onCreated={() => {}} />}
      {showSwitchAccount && <SwitchAccountModal currentAccount={currentAccount} onSwitch={(a) => setCurrentAccount(a)} onClose={() => setShowSwitchAccount(false)} />}
      
      {showCreateNotification && (
        <CreateNotificationModal 
          onClose={() => setShowCreateNotification(false)} 
          onSend={handleSendNotification} 
        />
      )}

      <MascotNotifier
        announcement={mascotAnnouncement}
        onDismiss={() => setMascotAnnouncement(null)}
      />

      <Toaster
        position="bottom-right" 
        toastOptions={{
          style: {
            background: '#1a1d2e',
            border: '1px solid rgba(255,255,255,0.06)',
            color: '#fff',
            fontSize: '12px',
          },
        }}
      />
    </div>
  );
}
