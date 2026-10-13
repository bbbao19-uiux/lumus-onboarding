import { useState, useEffect, useRef } from "react";
import {
  BarChart3, Users, TrendingUp, CheckCircle2, Loader2,
  Circle, Bot, Zap, ArrowRight, ChevronLeft, ShieldCheck,
  Sparkles, Send, FileUp, FileText, ExternalLink,
  Copy, Phone, MessageCircle, Database,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// ── Types ──────────────────────────────────────────────────────────────────────

interface WorkflowData {
  id: string;
  category: string;
  title: string;
  description: string;
  badge: string;
  badgeType: "time" | "stability";
  creator: "Hệ thống" | "Cộng đồng";
}

// ── Data ───────────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { id: "all",      label: "Tất cả"              },
  { id: "ketoan",   label: "Kế toán"              },
  { id: "nhansu",   label: "Nhân sự"              },
  { id: "banhang",  label: "Bán hàng & Marketing" },
];

const CATEGORY_CONFIG: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  ketoan:  { icon: BarChart3,   color: "text-blue-400",    bg: "bg-blue-500/15"    },
  nhansu:  { icon: Users,       color: "text-violet-400",  bg: "bg-violet-500/15"  },
  banhang: { icon: TrendingUp,  color: "text-emerald-400", bg: "bg-emerald-500/15" },
};

const WORKFLOWS: WorkflowData[] = [
  { id: "w1",  category: "ketoan",  title: "Tự động đối soát doanh thu sàn TMĐT & kiểm tra VietQR",  description: "Thu thập dữ liệu từ các sàn thương mại điện tử, đối soát với VietQR và cảnh báo sai lệch tự động.", badge: "Tiết kiệm 4h/ngày",    badgeType: "time", creator: "Hệ thống" },
  { id: "w10", category: "nhansu",  title: "Tuyển dụng tự động từ TopCV & LinkedIn",                  description: "Tự động thu thập CV từ TopCV & LinkedIn, sàng lọc theo tiêu chí và gửi lời mời phỏng vấn qua Zalo.", badge: "Tiết kiệm 12h/tuần", badgeType: "time", creator: "Hệ thống" },
  { id: "w11", category: "nhansu",  title: "Sàng lọc CV tải lên & xếp hạng ứng viên",                description: "Tải lên CV, AI tự động sàng lọc, xếp hạng theo JD và xuất kết quả vào Google Sheet để team theo dõi.", badge: "Tiết kiệm 10h/đợt", badgeType: "time", creator: "Hệ thống" },
  { id: "w12", category: "banhang", title: "Sản xuất nội dung đa kênh tự động hóa",                   description: "Biến ý tưởng thô thành bài Facebook giật tít, kịch bản TikTok viral và bài LinkedIn chuyên nghiệp chỉ trong vài giây.", badge: "Tiết kiệm 5h/ngày", badgeType: "time", creator: "Hệ thống" },
  { id: "w13", category: "banhang", title: "Phân loại Lead & Soạn kịch bản chốt đơn",                 description: "AI chấm điểm BANT, phân loại Hot/Warm/Cold và soạn sẵn kịch bản gọi điện hoặc nhắn Zalo cá nhân hóa cho từng khách hàng.", badge: "Tăng 50% tỷ lệ chốt", badgeType: "time", creator: "Hệ thống" },
];

type FlowStep = { label: string; emoji: string; color: string };

const APP_FLOWS: Record<string, FlowStep[]> = {
  default: [
    { label: "Shopee / Lazada", emoji: "🛒", color: "bg-orange-500/15 border-orange-500/25"  },
    { label: "VietQR API",      emoji: "💳", color: "bg-blue-500/15 border-blue-500/25"      },
    { label: "LumiAI",          emoji: "🤖", color: "bg-violet-500/15 border-violet-500/25"  },
    { label: "Báo cáo",         emoji: "📊", color: "bg-emerald-500/15 border-emerald-500/25"},
  ],
  w10: [
    { label: "TopCV / LinkedIn", emoji: "🔍", color: "bg-blue-500/15 border-blue-500/25"      },
    { label: "AI Screening",     emoji: "🤖", color: "bg-violet-500/15 border-violet-500/25"  },
    { label: "Lọc & Xếp hạng",  emoji: "🏅", color: "bg-amber-500/15 border-amber-500/25"    },
    { label: "Zalo / Email",     emoji: "💬", color: "bg-emerald-500/15 border-emerald-500/25"},
  ],
  w11: [
    { label: "Tải lên CV",       emoji: "📂", color: "bg-violet-500/15 border-violet-500/25"  },
    { label: "AI Screening",     emoji: "🤖", color: "bg-blue-500/15 border-blue-500/25"      },
    { label: "Lọc & Xếp hạng",  emoji: "🏅", color: "bg-amber-500/15 border-amber-500/25"    },
    { label: "Google Sheet",     emoji: "📊", color: "bg-emerald-500/15 border-emerald-500/25"},
  ],
  w12: [
    { label: "Ý tưởng gốc",      emoji: "💡", color: "bg-amber-500/15 border-amber-500/25"    },
    { label: "AI Xào nấu",       emoji: "🤖", color: "bg-violet-500/15 border-violet-500/25"  },
    { label: "FB / TikTok / LI", emoji: "📱", color: "bg-blue-500/15 border-blue-500/25"      },
    { label: "Lên lịch đăng",    emoji: "🚀", color: "bg-emerald-500/15 border-emerald-500/25"},
  ],
  w13: [
    { label: "Excel / Chat Log", emoji: "📋", color: "bg-blue-500/15 border-blue-500/25"      },
    { label: "AI BANT Scoring",  emoji: "🤖", color: "bg-violet-500/15 border-violet-500/25"  },
    { label: "Hot/Warm/Cold",    emoji: "🏷️", color: "bg-amber-500/15 border-amber-500/25"    },
    { label: "CRM / Zalo / Call",emoji: "📞", color: "bg-emerald-500/15 border-emerald-500/25"},
  ],
};

const MOCK_CVS = [
  { id: "cv1", name: "Nguyen_PhuongLinh_CV.pdf",  size: "2.4 MB" },
  { id: "cv2", name: "Tran_MinhTuan_UX.pdf",       size: "1.8 MB" },
  { id: "cv3", name: "Le_HoangAnh_Design.pdf",     size: "3.1 MB" },
  { id: "cv4", name: "Pham_ThanhHoa_CV.pdf",       size: "2.0 MB" },
  { id: "cv5", name: "Vo_MinhKhoi_Portfolio.pdf",  size: "4.2 MB" },
];

const BOT_NAMES: Record<string, string> = {
  coordinator: "Coordinator Bot",
  analytics:   "Analytics Bot",
  system:      "Hệ thống",
};

// ── CV Upload Setup (right-column form for w11) ───────────────────────────────

function CVUploadSetup({ onActivate }: { onActivate: () => void }) {
  const [uploaded, setUploaded] = useState(false);
  const [portfolios, setPortfolios] = useState<Record<string, string>>({});
  const [requirements, setRequirements] = useState("");
  const canActivate = uploaded;

  return (
    <div className="flex flex-col gap-5 h-full overflow-y-auto">
      <div>
        <p className="text-[14px] font-semibold text-white">Thiết lập nhanh</p>
        <p className="text-[11px] text-[#6b7280] mt-0.5">Tải CV và mô tả yêu cầu để AI sàng lọc chính xác hơn</p>
      </div>

      {/* Step 1: Upload CVs */}
      <div className="space-y-2">
        <label className="text-[11px] font-medium text-[#9ca3af] flex items-center gap-2">
          <span className="text-[10px] font-bold text-violet-400 bg-violet-500/15 w-5 h-5 rounded flex items-center justify-center">1</span>
          Tải lên CV ứng viên
        </label>
        {!uploaded ? (
          <motion.button
            onClick={() => setUploaded(true)}
            whileHover={{ borderColor: "rgba(139,92,246,0.4)" }}
            className="w-full flex flex-col items-center gap-3 px-6 py-8 bg-[#13151f] border-2 border-dashed border-[#ffffff10] rounded-2xl transition-colors group"
          >
            <div className="w-12 h-12 rounded-xl bg-violet-500/15 flex items-center justify-center group-hover:bg-violet-500/25 transition-colors">
              <FileUp size={22} className="text-violet-400" />
            </div>
            <div className="text-center">
              <p className="text-[13px] font-medium text-white">Nhấn để tải CV lên</p>
              <p className="text-[11px] text-[#4b5563] mt-0.5">Hỗ trợ PDF, DOCX — tối đa 10 MB/file</p>
            </div>
            <span className="text-[10px] text-violet-400 bg-violet-500/10 px-3 py-1 rounded-full border border-violet-500/20">
              Chọn file
            </span>
          </motion.button>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[11px] font-medium text-[#9ca3af]">5 file đã tải lên</p>
              <button onClick={() => setUploaded(false)} className="text-[10px] text-[#6b7280] hover:text-white transition-colors">Thay đổi</button>
            </div>
            {MOCK_CVS.map((cv, i) => (
              <motion.div key={cv.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07, duration: 0.18 }}
                className="bg-[#13151f] border border-[#ffffff08] rounded-xl overflow-hidden">
                <div className="flex items-center gap-3 px-3 py-2.5">
                  <div className="w-8 h-8 rounded-lg bg-red-500/15 flex items-center justify-center flex-none">
                    <FileText size={14} className="text-red-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-medium text-white truncate">{cv.name}</p>
                    <p className="text-[9px] text-[#4b5563]">{cv.size}</p>
                  </div>
                  <CheckCircle2 size={14} className="text-emerald-400 flex-none" />
                </div>
                <div className="px-3 pb-2.5">
                  <input
                    value={portfolios[cv.id] ?? ""}
                    onChange={(e) => setPortfolios((p) => ({ ...p, [cv.id]: e.target.value }))}
                    placeholder="Portfolio URL (không bắt buộc)"
                    className="w-full bg-[#0f1117] border border-[#ffffff08] rounded-lg px-3 py-1.5 text-[10px] text-white placeholder:text-[#374151] outline-none focus:border-violet-500/40 transition-colors"
                  />
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>

      {/* Step 2: Job Requirements */}
      <div className="space-y-2">
        <label className="text-[11px] font-medium text-[#9ca3af] flex items-center gap-2">
          <span className="text-[10px] font-bold text-violet-400 bg-violet-500/15 w-5 h-5 rounded flex items-center justify-center">2</span>
          Yêu cầu tuyển dụng (JD)
          <span className="text-[9px] text-[#4b5563] font-normal ml-1">— không bắt buộc</span>
        </label>
        <textarea
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          rows={5}
          placeholder={"Dán mô tả công việc hoặc yêu cầu của bạn vào đây...\n\nVD:\n- Vị trí: Senior UI/UX Designer\n- Kinh nghiệm: 3+ năm product/SaaS\n- Kỹ năng: Figma, Design System, Prototyping\n- Ưu tiên: Có portfolio case study B2B"}
          className="w-full bg-[#13151f] border border-[#ffffff0f] rounded-xl px-4 py-2.5 text-[11px] text-white placeholder:text-[#374151] outline-none focus:border-violet-500/50 transition-colors resize-none leading-relaxed"
        />
        {requirements.trim().length > 0 && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="text-[10px] text-violet-400 flex items-center gap-1">
            <Sparkles size={9} /> AI sẽ tạo thêm 1 hồ sơ lý tưởng từ JD của bạn
          </motion.p>
        )}
      </div>

      <div className="mt-auto pt-2">
        <button
          onClick={onActivate}
          disabled={!canActivate}
          className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-[14px] transition-all shadow-lg shadow-violet-900/30"
        >
          <Zap size={16} className="text-yellow-300" />
          Bắt đầu ngay
        </button>
        {!uploaded && (
          <p className="text-[10px] text-[#4b5563] text-center mt-2">Tải CV lên để tiếp tục</p>
        )}
      </div>
    </div>
  );
}

// ── Workflow Card ──────────────────────────────────────────────────────────────

function WorkflowCard({ workflow, onUse }: { workflow: WorkflowData; onUse: () => void }) {
  const [hovered, setHovered] = useState(false);
  const cat = CATEGORY_CONFIG[workflow.category];
  const Icon = cat.icon;

  return (
    <motion.div
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl p-5 flex flex-col gap-3 hover:border-[#ffffff14] transition-colors relative overflow-hidden"
    >
      <motion.div
        animate={{ opacity: hovered ? 1 : 0 }}
        className="absolute inset-0 bg-gradient-to-br from-violet-500/5 to-transparent pointer-events-none"
      />

      <div className="flex items-start justify-between gap-3">
        <div className={`w-9 h-9 rounded-xl ${cat.bg} flex items-center justify-center flex-none`}>
          <Icon size={16} className={cat.color} />
        </div>
        <span className={`text-[9px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full flex-none ${
          workflow.badgeType === "time"
            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20"
            : "bg-blue-500/15 text-blue-400 border border-blue-500/20"
        }`}>
          {workflow.badge}
        </span>
      </div>

      <p className="text-[13px] font-semibold text-white leading-snug">{workflow.title}</p>
      <p className="text-[11px] text-[#6b7280] leading-relaxed line-clamp-2 flex-1">{workflow.description}</p>

      <div className="flex items-center justify-between mt-auto pt-1">
        <span className={`text-[10px] font-medium ${
          workflow.creator === "Hệ thống" ? "text-violet-400/70" : "text-amber-400/70"
        }`}>
          Bởi {workflow.creator}
        </span>
        <motion.button
          animate={{ opacity: hovered ? 1 : 0, y: hovered ? 0 : 4 }}
          onClick={onUse}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 hover:bg-violet-500 rounded-lg text-[11px] font-medium text-white transition-colors"
        >
          Dùng mẫu này <ArrowRight size={10} />
        </motion.button>
      </div>
    </motion.div>
  );
}

// ── State 1: Discovery ─────────────────────────────────────────────────────────

function WorkflowDiscovery({ onSelect }: { onSelect: (w: WorkflowData) => void }) {
  const [activeCategory, setActiveCategory] = useState("all");
  const filtered = activeCategory === "all" ? WORKFLOWS : WORKFLOWS.filter((w) => w.category === activeCategory);

  return (
    <motion.div
      key="discovery"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.18 }}
      className="flex flex-col h-full"
    >
      <div className="flex-none px-6 py-5 border-b border-[#ffffff0f]">
        <p className="text-[18px] font-bold text-white">Quy trình mẫu</p>
        <p className="text-[12px] text-[#6b7280] mt-0.5">Chọn quy trình phù hợp và kích hoạt chỉ trong vài giây</p>
        <div className="flex gap-2 mt-4">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium transition-all ${
                activeCategory === cat.id
                  ? "bg-violet-600 text-white shadow-lg shadow-violet-900/30"
                  : "bg-[#1a1d2e] text-[#9ca3af] hover:text-white hover:bg-[#252840] border border-[#ffffff08]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        <motion.div
          key={activeCategory}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.14 }}
          className="grid grid-cols-3 gap-4"
        >
          {filtered.map((w) => (
            <WorkflowCard key={w.id} workflow={w} onUse={() => onSelect(w)} />
          ))}
        </motion.div>
      </div>
    </motion.div>
  );
}

// ── State 2: Config ────────────────────────────────────────────────────────────

function WorkflowConfig({ workflow, onBack, onActivate }: {
  workflow: WorkflowData;
  onBack: () => void;
  onActivate: () => void;
}) {
  const [account, setAccount] = useState("Account_Shop_01");
  const [channels, setChannels] = useState({ zalo: true, email: false, telegram: false });
  const cat = CATEGORY_CONFIG[workflow.category];
  const Icon = cat.icon;

  return (
    <motion.div
      key="config"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="flex flex-col h-full"
    >
      <div className="flex-none flex items-center gap-2 px-6 py-3.5 border-b border-[#ffffff0f]">
        <button onClick={onBack} className="flex items-center gap-1 text-[11px] text-[#6b7280] hover:text-white transition-colors">
          <ChevronLeft size={14} /> Quy trình mẫu
        </button>
        <span className="text-[#ffffff15] text-[12px]">/</span>
        <p className="text-[12px] text-[#6b7280]">Cấu hình</p>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: process summary */}
        <div className="w-[55%] flex-none border-r border-[#ffffff08] p-8 flex flex-col gap-6 overflow-y-auto">
          <div className="flex items-start gap-3">
            <div className={`w-10 h-10 rounded-xl ${cat.bg} flex items-center justify-center flex-none mt-0.5`}>
              <Icon size={18} className={cat.color} />
            </div>
            <p className="text-[15px] font-bold text-white leading-snug">{workflow.title}</p>
          </div>

          <p className="text-[12px] text-[#9ca3af] leading-relaxed">{workflow.description}</p>

          <div>
            <p className="text-[10px] text-[#4b5563] uppercase tracking-widest mb-3">Luồng xử lý dữ liệu</p>
            <div className="flex items-center flex-wrap gap-0">
              {(APP_FLOWS[workflow.id] ?? APP_FLOWS.default).map((app, i, arr) => (
                <div key={app.label} className="flex items-center">
                  <div className={`flex flex-col items-center gap-1.5 px-3 py-2.5 rounded-xl border ${app.color}`} style={{ minWidth: 72 }}>
                    <span className="text-[18px]">{app.emoji}</span>
                    <span className="text-[9px] text-white/60 text-center leading-tight">{app.label}</span>
                  </div>
                  {i < arr.length - 1 && (
                    <div className="flex items-center px-1">
                      <div className="w-5 h-px bg-[#ffffff12]" />
                      <ArrowRight size={10} className="text-[#374151] -ml-0.5" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 mt-auto">
            <div className="flex-1 bg-[#13151f] rounded-xl p-3 border border-[#ffffff07]">
              <p className="text-[10px] text-[#4b5563] mb-1">Hiệu quả</p>
              <p className="text-[13px] font-bold text-emerald-400">{workflow.badge}</p>
            </div>
            <div className="flex-1 bg-[#13151f] rounded-xl p-3 border border-[#ffffff07]">
              <p className="text-[10px] text-[#4b5563] mb-1">Nguồn</p>
              <p className="text-[13px] font-bold text-violet-400">Bởi {workflow.creator}</p>
            </div>
          </div>
        </div>

        {/* Right: form */}
        <div className="flex-1 p-8 flex flex-col gap-6 overflow-y-auto">
          {workflow.id === "w11" ? (
            <CVUploadSetup onActivate={onActivate} />
          ) : workflow.id === "w12" ? (
            <MarketingContentSetup onActivate={onActivate} />
          ) : workflow.id === "w13" ? (
            <SalesLeadSetup onActivate={onActivate} />
          ) : (<>
          <div>
            <p className="text-[14px] font-semibold text-white">Thiết lập nhanh</p>
            <p className="text-[11px] text-[#6b7280] mt-0.5">Điền 3 thông tin dưới đây để kích hoạt</p>
          </div>

          {/* 1. Account */}
          <div className="space-y-2">
            <label className="text-[11px] font-medium text-[#9ca3af] flex items-center gap-2">
              <span className="text-[10px] font-bold text-violet-400 bg-violet-500/15 w-5 h-5 rounded flex items-center justify-center">1</span>
              Chọn tài khoản kết nối
            </label>
            <select
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              className="w-full bg-[#13151f] border border-[#ffffff0f] rounded-xl px-4 py-2.5 text-[12px] text-white outline-none focus:border-violet-500/50 transition-colors cursor-pointer"
            >
              <option>Account_Shop_01</option>
              <option>System_Account_2026</option>
              <option>Shopee_Main_2025</option>
            </select>
          </div>

          {/* 2. Channels */}
          <div className="space-y-2">
            <label className="text-[11px] font-medium text-[#9ca3af] flex items-center gap-2">
              <span className="text-[10px] font-bold text-violet-400 bg-violet-500/15 w-5 h-5 rounded flex items-center justify-center">2</span>
              Nhận báo cáo qua
            </label>
            <div className="space-y-2">
              {([
                { key: "zalo",     label: "Zalo OA",  emoji: "💬" },
                { key: "email",    label: "Email",    emoji: "📧" },
                { key: "telegram", label: "Telegram", emoji: "✈️" },
              ] as const).map(({ key, label, emoji }) => (
                <label
                  key={key}
                  className="flex items-center gap-3 p-3 bg-[#13151f] border border-[#ffffff07] rounded-xl cursor-pointer hover:border-[#ffffff14] transition-colors"
                >
                  <div
                    onClick={() => setChannels((p) => ({ ...p, [key]: !p[key] }))}
                    className={`w-4 h-4 rounded flex items-center justify-center flex-none transition-all ${
                      channels[key] ? "bg-violet-600" : "border border-[#ffffff20]"
                    }`}
                  >
                    {channels[key] && (
                      <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                        <path d="M1 4L3 6L7 2" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                  <span className="text-[14px]">{emoji}</span>
                  <span className="text-[12px] text-[#d1d5db]">{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 3. Activate */}
          <div className="mt-auto">
            <button
              onClick={onActivate}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-[14px] transition-all shadow-lg shadow-violet-900/30 hover:shadow-violet-900/50"
            >
              <Zap size={16} className="text-yellow-300" />
              Bắt đầu ngay
            </button>
            <p className="text-[10px] text-[#4b5563] text-center mt-2">Hệ thống sẽ tự động chạy mỗi ngày lúc 6:00 SA</p>
          </div>
          </>)}
        </div>
      </div>
    </motion.div>
  );
}

// ── Post-workflow chat helpers ─────────────────────────────────────────────────

interface ChatMsg { id: string; role: "user" | "ai"; content: string; }

const SUGGESTIONS: Record<string, string[]> = {
  default: [
    "Tóm tắt kết quả đối soát hôm nay",
    "Có bao nhiêu đơn lệch so với hôm qua?",
    "Xuất báo cáo dạng PDF",
    "Lên lịch chạy lại vào ngày mai",
  ],
  hr: [
    "Tóm tắt hồ sơ 5 ứng viên được chọn",
    "So sánh 2 ứng viên hàng đầu",
    "Gợi ý câu hỏi phỏng vấn",
    "Gửi kết quả cho hiring manager",
  ],
  marketing: [
    "Viết thêm 1 hook khác cho Facebook",
    "Chỉnh kịch bản TikTok ngắn hơn 15s",
    "Lên lịch đăng bài LinkedIn vào thứ Hai",
    "Tạo thêm biến thể cho A/B testing",
  ],
  sales: [
    "Tóm tắt top 3 lead cần gọi hôm nay",
    "Viết lại kịch bản cho lead Cold",
    "Bắn toàn bộ Hot lead vào CRM",
    "Tạo báo cáo lead theo nguồn",
  ],
};

function getAIResponse(q: string, ctx: "default" | "hr" | "marketing" | "sales"): string {
  const t = q.toLowerCase();
  if (ctx === "hr") {
    if (t.includes("tóm tắt") || t.includes("hồ sơ"))
      return "5 ứng viên được chọn đều có trên 3 năm kinh nghiệm UI/UX. Nguyễn Phương Linh dẫn đầu với 94% điểm phù hợp — portfolio mạnh với 12 case study SaaS, mức kỳ vọng 18–22 triệu.";
    if (t.includes("so sánh"))
      return "Phương Linh (94%) vs Minh Tuấn (91%): Phương Linh mạnh về UI System & Figma, Minh Tuấn có nền UX Research sâu hơn. Nếu cần visual gấp → Phương Linh. Nếu research-driven → Minh Tuấn.";
    if (t.includes("câu hỏi") || t.includes("phỏng vấn"))
      return "Gợi ý 3 câu hỏi: (1) Kể về 1 dự án bạn thiết kế từ zero đến launch? (2) Cách bạn xử lý feedback trái chiều từ stakeholder? (3) Quy trình bàn giao (handoff) thiết kế sang lập trình của bạn?";
    if (t.includes("gửi") || t.includes("hiring"))
      return "Đã chuẩn bị bản tóm tắt kết quả tuyển dụng. Bạn muốn gửi qua email hay Slack cho hiring manager?";
    return "Tôi sẵn sàng hỗ trợ về 5 ứng viên vừa lọc. Bạn muốn xem chi tiết hơn về ai?";
  }
  if (t.includes("tóm tắt") || t.includes("kết quả"))
    return "Hôm nay đối soát 1.200 đơn: 1.197 khớp (99.75%), 3 đơn lệch tổng 2.4 triệu đồng. Đã gửi khiếu nại. Tỷ lệ lệch thấp hơn 50% so với hôm qua.";
  if (t.includes("lệch") || t.includes("bao nhiêu"))
    return "3 đơn lệch hôm nay, giảm từ 6 đơn hôm qua. Chi tiết: 2 Shopee (800k + 1.2tr), 1 Lazada (400k). Hệ thống đã gắn tag 'cần xử lý'.";
  if (t.includes("pdf") || t.includes("xuất"))
    return "Đang chuẩn bị file PDF. Báo cáo gồm: bảng tổng hợp, danh sách đơn lệch và trạng thái xử lý. Gửi qua email hay Zalo OA?";
  if (t.includes("lịch") || t.includes("ngày mai"))
    return "Đã lên lịch chạy tự động 6:00 SA ngày mai. Nếu phát hiện đơn lệch, cảnh báo gửi qua Zalo OA trước 7:00 SA.";
  return "Tôi có thể giúp phân tích sâu hơn, xuất báo cáo, hoặc lên lịch cho ngày tiếp theo. Bạn cần gì?";
}

function getAIResponseMarketing(q: string): string {
  const t = q.toLowerCase();
  if (t.includes("hook") || t.includes("facebook"))
    return "Hook mới: \"Bạn đang trả lương cho nhân viên để làm việc mà robot có thể làm tốt hơn 10 lần?\" — cách tiếp cận pain point trực tiếp thường có CTR cao hơn 40% so với hook tích cực.";
  if (t.includes("tiktok") || t.includes("kịch bản") || t.includes("15s"))
    return "Kịch bản 15s rút gọn: (0-2s) Hook giật gân, (2-8s) Demo nhanh dashboard AI đang chạy, (8-13s) Con số kết quả thực tế, (13-15s) CTA follow. Tip: dùng text overlay lớn ở 3s đầu để giữ chân người dùng.";
  if (t.includes("lịch") || t.includes("monday") || t.includes("thứ hai") || t.includes("linkedin"))
    return "Đã lên lịch đăng LinkedIn vào 8:00 SA thứ Hai — đây là khung giờ có engagement cao nhất cho B2B content. Tôi cũng đặt nhắc nhở reply comment trong 2h đầu để boost thuật toán.";
  if (t.includes("a/b") || t.includes("biến thể"))
    return "Đã tạo 2 biến thể: Biến thể A dùng hook số liệu (\"4 tiếng/ngày\"), Biến thể B dùng hook câu hỏi (\"Bao giờ bạn mới ngừng làm thủ công?\"). Chạy A/B 3 ngày rồi tôi báo cáo winner.";
  return "Nội dung đã được tạo cho 3 kênh. Tôi có thể điều chỉnh tone, viết thêm biến thể, hoặc lên lịch đăng — bạn muốn bắt đầu từ đâu?";
}

function getAIResponseSales(q: string): string {
  const t = q.toLowerCase();
  if (t.includes("top") || t.includes("hôm nay") || t.includes("gọi"))
    return "Top 3 ưu tiên hôm nay: (1) Phạm Thị Thu — 85đ, đang dùng HubSpot muốn chuyển, nên gọi trước 10h. (2) Nguyễn Văn Đức — 92đ, cần demo CRM cho team 20 người. (3) Hoàng Minh Khoa — 80đ, đang trong giai đoạn quyết định. Tôi đã sort theo xác suất chốt cao nhất.";
  if (t.includes("cold") || t.includes("kịch bản"))
    return "Kịch bản mới cho Cold lead: \"Chào anh/chị [Tên]! Em biết thời điểm chưa phù hợp — em chỉ gửi anh/chị 1 case study 2 phút về doanh nghiệp tương tự vừa tiết kiệm được [X] triệu/tháng. Khi nào có nhu cầu cụ thể hơn, mình kết nối lại nhé?\" — tiếp cận nhẹ nhàng, tạo ấn tượng tốt để nurture dài hạn.";
  if (t.includes("crm") || t.includes("bắn"))
    return "Đã push thành công 2 Hot lead vào CRM: Nguyễn Văn Đức và Phạm Thị Thu. Mỗi lead kèm đầy đủ: điểm BANT, pain point, objection và kịch bản AI riêng. Sales rep đã được assign tự động.";
  if (t.includes("báo cáo") || t.includes("nguồn"))
    return "Breakdown theo nguồn: Facebook Ads (3 leads, 1 Hot), Google Form (2 leads, 1 Warm), Chatbot (1 Hot). Facebook Ads cho chất lượng lead cao nhất (avg score 68.5). Đề xuất tăng budget Facebook Ads thêm 20%.";
  return "Dashboard lead đã sẵn sàng. Tôi có thể tóm tắt script cho từng lead, push vào CRM, hoặc lên lịch gọi điện — bạn muốn bắt đầu với ai?";
}

function CompletionDivider() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="flex items-center gap-3 my-2"
    >
      <div className="flex-1 h-px bg-[#ffffff08]" />
      <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-medium">
        <CheckCircle2 size={11} /> Quy trình hoàn thành
      </div>
      <div className="flex-1 h-px bg-[#ffffff08]" />
    </motion.div>
  );
}

function AIGreeting() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2, duration: 0.2 }}
      className="flex gap-3 items-start"
    >
      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none shadow-lg">
        <Sparkles size={14} className="text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] text-[#6b7280] mb-1.5">LumiAI</p>
        <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
          <p className="text-[12px] text-[#d1d5db] leading-relaxed">
            Quy trình đã hoàn tất! 🎉 Bạn có câu hỏi gì về kết quả vừa rồi không? Tôi sẵn sàng phân tích sâu hơn.
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function ChatInputBar({
  ctx,
  onSend,
}: {
  ctx: "default" | "hr" | "marketing" | "sales";
  onSend: (text: string) => void;
}) {
  const [input, setInput] = useState("");

  const submit = (text: string) => {
    if (!text.trim()) return;
    onSend(text.trim());
    setInput("");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="flex-none px-6 pb-5 pt-3 border-t border-[#ffffff08]"
    >
      {/* Suggestion chips */}
      <div className="flex gap-2 flex-wrap mb-3">
        {SUGGESTIONS[ctx].map((s) => (
          <button
            key={s}
            onClick={() => submit(s)}
            className="px-2.5 py-1 rounded-full bg-[#1a1d2e] border border-[#ffffff0a] text-[10px] text-[#9ca3af] hover:text-white hover:border-violet-500/30 hover:bg-violet-500/10 transition-all"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="flex items-center gap-2 bg-[#16171f] border border-[#ffffff10] rounded-xl px-4 py-2.5">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit(input)}
          placeholder="Hỏi về kết quả quy trình..."
          className="flex-1 bg-transparent text-[13px] text-white placeholder:text-[#4b5563] outline-none"
        />
        <button
          onClick={() => submit(input)}
          disabled={!input.trim()}
          className="w-7 h-7 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center flex-none"
        >
          <Send size={12} className="text-white" />
        </button>
      </div>
    </motion.div>
  );
}

// ── State 3: Running ───────────────────────────────────────────────────────────

type MilestoneStatus = "pending" | "running" | "done";
type ActionState = "idle" | "approved" | "skipped";

interface AgentMsg {
  id: string;
  bot: string;
  gradient: string;
  content: string;
  showActions?: boolean;
  actionState?: ActionState;
}

function WorkflowRunning({ workflow, onBack }: { workflow: WorkflowData; onBack: () => void }) {
  const bottomRef = useRef<HTMLDivElement>(null);

  const [milestones, setMilestones] = useState<{ label: string; sub: string; status: MilestoneStatus }[]>([
    { label: "Quét dữ liệu đầu vào",            sub: "1.200 đơn hàng từ Shopee & Lazada", status: "running" },
    { label: "Đối soát dòng tiền và dữ liệu",   sub: "Phân tích với VietQR",              status: "pending" },
    { label: "Xuất báo cáo & Gửi thông báo",    sub: "Zalo OA",                           status: "pending" },
  ]);

  const [messages, setMessages] = useState<AgentMsg[]>([]);
  const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>([]);
  const [aiTyping, setAiTyping] = useState(false);
  const isCompleted = milestones.every((m) => m.status === "done");

  const handleChatSend = (text: string) => {
    setChatMsgs((p) => [...p, { id: Date.now().toString(), role: "user", content: text }]);
    setAiTyping(true);
    setTimeout(() => {
      setAiTyping(false);
      setChatMsgs((p) => [...p, { id: (Date.now() + 1).toString(), role: "ai", content: getAIResponse(text, "default") }]);
    }, 1400);
  };
  const [showTyping, setShowTyping] = useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, showTyping]);

  useEffect(() => {
    const ts: ReturnType<typeof setTimeout>[] = [];

    ts.push(setTimeout(() => setShowTyping(true), 700));
    ts.push(setTimeout(() => {
      setShowTyping(false);
      setMessages([{
        id: "m1", bot: "coordinator", gradient: "from-violet-500 to-indigo-600",
        content: "Sếp ơi, em đã kích hoạt 15 sub-agent để đối soát 1.200 đơn hàng hôm nay.",
      }]);
    }, 1600));
    ts.push(setTimeout(() => {
      setMilestones((p) => p.map((m, i) => ({ ...m, status: (i === 0 ? "done" : i === 1 ? "running" : "pending") as MilestoneStatus })));
    }, 2400));
    ts.push(setTimeout(() => setShowTyping(true), 3200));
    ts.push(setTimeout(() => {
      setShowTyping(false);
      setMessages((p) => [...p, {
        id: "m2", bot: "analytics", gradient: "from-blue-500 to-cyan-600",
        content: "Em phát hiện 3 đơn hàng lệch tiền đối soát (đính kèm ảnh chụp màn hình). Sếp bấm nút bên dưới để em tự soạn văn bản khiếu nại gửi đối tác nhé.",
        showActions: true, actionState: "idle",
      }]);
    }, 4400));

    return () => ts.forEach(clearTimeout);
  }, []);

  const handleApprove = () => {
    setMessages((p) => p.map((m) => m.id === "m2" ? { ...m, actionState: "approved" as ActionState } : m));
    setTimeout(() => {
      setMilestones((p) => p.map((m, i) => ({ ...m, status: (i <= 1 ? "done" : "running") as MilestoneStatus })));
      setMessages((p) => [...p, {
        id: "m3", bot: "system", gradient: "from-emerald-500 to-teal-600",
        content: "✅ Đã soạn và gửi văn bản khiếu nại tới đối tác thành công. Báo cáo đầy đủ sẽ được gửi qua Zalo OA trong vài phút.",
      }]);
    }, 1400);
    setTimeout(() => {
      setMilestones((p) => p.map((m) => ({ ...m, status: "done" as MilestoneStatus })));
    }, 4000);
  };

  const handleSkip = () => {
    setMessages((p) => p.map((m) => m.id === "m2" ? { ...m, actionState: "skipped" as ActionState } : m));
    setMessages((p) => [...p, {
      id: "m3", bot: "system", gradient: "from-emerald-500 to-teal-600",
      content: "Đã bỏ qua yêu cầu khiếu nại. Tiếp tục xuất báo cáo tổng hợp...",
    }]);
    setTimeout(() => {
      setMilestones((p) => p.map((m) => ({ ...m, status: "done" as MilestoneStatus })));
    }, 2000);
  };

  return (
    <motion.div
      key="running"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="flex h-full"
    >
      {/* Left: milestone stepper */}
      <div className="w-56 flex-none bg-[#13151f] border-r border-[#ffffff08] flex flex-col">
        <div className="px-4 py-4 border-b border-[#ffffff08]">
          <button onClick={onBack} className="flex items-center gap-1 text-[10px] text-[#6b7280] hover:text-white transition-colors mb-3">
            <ChevronLeft size={12} /> Quy trình mẫu
          </button>
          <div className="flex items-center gap-2 mb-0.5">
            <motion.div
              animate={{ scale: [1, 1.4, 1] }}
              transition={{ duration: 1.6, repeat: Infinity }}
              className="w-2 h-2 rounded-full bg-emerald-400"
            />
            <p className="text-[11px] font-semibold text-white">Đang chạy</p>
          </div>
          <p className="text-[10px] text-[#6b7280] leading-snug line-clamp-2">{workflow.title}</p>
        </div>

        <div className="flex-1 px-4 py-5">
          {milestones.map((m, i) => (
            <div key={i} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="flex-none mt-0.5">
                  {m.status === "done"    && <CheckCircle2 size={16} className="text-emerald-400" />}
                  {m.status === "running" && <Loader2      size={16} className="text-violet-400 animate-spin" />}
                  {m.status === "pending" && <Circle       size={16} className="text-[#2d3748]" />}
                </div>
                {i < milestones.length - 1 && (
                  <div
                    className={`w-px my-1.5 transition-colors duration-700 ${m.status === "done" ? "bg-emerald-400/30" : "bg-[#ffffff08]"}`}
                    style={{ minHeight: 28 }}
                  />
                )}
              </div>
              <div className="pb-5 min-w-0">
                <p className={`text-[11px] font-medium leading-snug transition-colors ${
                  m.status === "done" ? "text-[#6b7280]" : m.status === "running" ? "text-white" : "text-[#374151]"
                }`}>{m.label}</p>
                <p className="text-[9px] text-[#374151] mt-0.5">{m.sub}</p>
                {m.status === "running" && (
                  <div className="flex gap-1 mt-1.5">
                    {[0, 1, 2].map((d) => (
                      <motion.div
                        key={d}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1.2, repeat: Infinity, delay: d * 0.2 }}
                        className="w-1 h-1 rounded-full bg-violet-400"
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right: agent feed */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-none flex items-center justify-between px-6 py-3.5 border-b border-[#ffffff08]">
          <div>
            <p className="text-[13px] font-semibold text-white">Live Agent Feed</p>
            <p className="text-[10px] text-[#6b7280]">Cập nhật theo thời gian thực</p>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-emerald-400 font-medium">
            <motion.div
              animate={{ scale: [1, 1.5, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full bg-emerald-400"
            />
            15 agent đang hoạt động
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="flex gap-3 items-start"
              >
                <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${msg.gradient} flex items-center justify-center flex-none shadow-lg`}>
                  <Bot size={14} className="text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-[#6b7280] mb-1.5">
                    {BOT_NAMES[msg.bot] ?? msg.bot}
                    <span className="ml-2 text-[#2d3748]">Vừa xong</span>
                  </p>
                  <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                    <p className="text-[12px] text-[#d1d5db] leading-relaxed">{msg.content}</p>

                    {msg.showActions && msg.actionState === "idle" && (
                      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[#ffffff08]">
                        <button
                          onClick={handleApprove}
                          className="flex items-center gap-1.5 px-3.5 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-[11px] font-semibold text-white transition-colors"
                        >
                          <ShieldCheck size={12} /> Duyệt gửi khiếu nại
                        </button>
                        <button
                          onClick={handleSkip}
                          className="text-[11px] text-[#6b7280] hover:text-white transition-colors px-2 py-2"
                        >
                          Bỏ qua
                        </button>
                      </div>
                    )}
                    {msg.showActions && msg.actionState === "approved" && (
                      <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-[#ffffff08] text-[11px] text-emerald-400">
                        <CheckCircle2 size={12} /> Đã duyệt — đang soạn và gửi khiếu nại...
                      </div>
                    )}
                    {msg.showActions && msg.actionState === "skipped" && (
                      <p className="mt-3 pt-3 border-t border-[#ffffff08] text-[11px] text-[#4b5563]">Đã bỏ qua</p>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}

            {showTyping && (
              <motion.div
                key="typing"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex gap-3 items-start"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none">
                  <Bot size={14} className="text-white" />
                </div>
                <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex gap-1 items-center h-4">
                    {[0, 1, 2].map((d) => (
                      <motion.div
                        key={d}
                        animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 0.8, repeat: Infinity, delay: d * 0.15 }}
                        className="w-1.5 h-1.5 rounded-full bg-[#4b5563]"
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
            {/* Post-workflow chat */}
            {isCompleted && (
              <>
                <CompletionDivider />
                <AIGreeting />
                {chatMsgs.map((m) => (
                  <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }} className="flex gap-3 items-start">
                    {m.role === "ai" ? (
                      <>
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none shadow-lg">
                          <Sparkles size={14} className="text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] text-[#6b7280] mb-1.5">LumiAI</p>
                          <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                            <p className="text-[12px] text-[#d1d5db] leading-relaxed">{m.content}</p>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-end w-full">
                        <div className="max-w-[72%] bg-[#2a2040] border border-violet-500/10 rounded-2xl rounded-br-sm px-4 py-2.5">
                          <p className="text-[12px] text-white leading-relaxed">{m.content}</p>
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
                {aiTyping && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none">
                      <Sparkles size={14} className="text-white" />
                    </div>
                    <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                      <div className="flex gap-1 items-center h-4">
                        {[0, 1, 2].map((d) => (
                          <motion.div key={d} animate={{ y: [0, -4, 0] }}
                            transition={{ duration: 0.8, repeat: Infinity, delay: d * 0.15 }}
                            className="w-1.5 h-1.5 rounded-full bg-[#4b5563]" />
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </>
            )}
          <div ref={bottomRef} />
        </div>
        {isCompleted && <ChatInputBar ctx="default" onSend={handleChatSend} />}
      </div>
    </motion.div>
  );
}

// ── State 3: Running — HR (Tuyển dụng) ────────────────────────────────────────

const HR_CANDIDATES = [
  { initials: "PL", name: "Nguyễn Phương Linh", score: 94, skills: ["Figma", "Prototyping", "UI System"],   color: "bg-violet-500" },
  { initials: "MT", name: "Trần Minh Tuấn",     score: 91, skills: ["UX Research", "Wireframing", "Design Sprint"], color: "bg-blue-500"   },
  { initials: "HA", name: "Lê Hoàng Anh",       score: 90, skills: ["Motion Design", "Figma", "User Testing"],     color: "bg-emerald-500"},
];

function CandidateCard() {
  return (
    <div className="mt-3 space-y-2">
      <p className="text-[10px] text-white/40 uppercase tracking-widest">Top 3 ứng viên nổi bật</p>
      {HR_CANDIDATES.map((c) => (
        <div key={c.name} className="flex items-center gap-3 bg-[#13151f] border border-[#ffffff07] rounded-xl px-3 py-2.5">
          <div className={`w-8 h-8 rounded-full ${c.color} flex items-center justify-center text-[11px] font-bold text-white flex-none`}>
            {c.initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold text-white truncate">{c.name}</p>
            <div className="flex gap-1 mt-0.5 flex-wrap">
              {c.skills.map((s) => (
                <span key={s} className="text-[8px] px-1.5 py-0.5 rounded bg-white/5 text-white/40">{s}</span>
              ))}
            </div>
          </div>
          <div className="flex flex-col items-end flex-none">
            <span className="text-[13px] font-bold text-emerald-400">{c.score}%</span>
            <span className="text-[8px] text-white/25">phù hợp</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function WorkflowRunningHR({ workflow, onBack }: { workflow: WorkflowData; onBack: () => void }) {
  const bottomRef = useRef<HTMLDivElement>(null);

  const [milestones, setMilestones] = useState<{ label: string; sub: string; status: MilestoneStatus }[]>([
    { label: "Thu thập CV từ các nguồn",     sub: "TopCV · LinkedIn",              status: "running" },
    { label: "Đánh giá & Sàng lọc tiêu chí", sub: "Đối chiếu JD Senior UI/UX",   status: "pending" },
    { label: "Gửi lời mời & Chốt lịch hẹn", sub: "Zalo · Email",                 status: "pending" },
  ]);

  const [messages, setMessages] = useState<AgentMsg[]>([]);
  const [showTyping, setShowTyping] = useState(false);
  const [showCVDetail, setShowCVDetail] = useState(false);
  const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>([]);
  const [aiTyping, setAiTyping] = useState(false);
  const isCompleted = milestones.every((m) => m.status === "done");

  const handleChatSend = (text: string) => {
    setChatMsgs((p) => [...p, { id: Date.now().toString(), role: "user", content: text }]);
    setAiTyping(true);
    setTimeout(() => {
      setAiTyping(false);
      setChatMsgs((p) => [...p, { id: (Date.now() + 1).toString(), role: "ai", content: getAIResponse(text, "hr") }]);
    }, 1400);
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, showTyping]);

  useEffect(() => {
    const ts: ReturnType<typeof setTimeout>[] = [];

    ts.push(setTimeout(() => setShowTyping(true), 700));
    ts.push(setTimeout(() => {
      setShowTyping(false);
      setMessages([{
        id: "m1", bot: "sourcing", gradient: "from-violet-500 to-indigo-600",
        content: "Sếp ơi, em đã quét và thu thập thành công 45 CV từ TopCV và LinkedIn cho vị trí Senior UI/UX Designer.",
      }]);
    }, 1600));
    ts.push(setTimeout(() => {
      setMilestones((p) => p.map((m, i) => ({ ...m, status: (i === 0 ? "done" : i === 1 ? "running" : "pending") as MilestoneStatus })));
    }, 2400));
    ts.push(setTimeout(() => setShowTyping(true), 3200));
    ts.push(setTimeout(() => {
      setShowTyping(false);
      setMessages((p) => [...p, {
        id: "m2", bot: "screening", gradient: "from-blue-500 to-cyan-600",
        content: "Em đã đối chiếu và lọc được 5 ứng viên xuất sắc nhất đạt trên 90% tiêu chí (đính kèm file tóm tắt hồ sơ). Em đã soạn sẵn tin nhắn mời phỏng vấn qua Zalo, sếp duyệt nhé.",
        showActions: true, actionState: "idle",
      }]);
    }, 4400));

    return () => ts.forEach(clearTimeout);
  }, []);

  const handleApproveSchedule = () => {
    setMessages((p) => p.map((m) => m.id === "m2" ? { ...m, actionState: "approved" as ActionState } : m));
    setTimeout(() => {
      setMilestones((p) => p.map((m, i) => ({ ...m, status: (i <= 1 ? "done" : "running") as MilestoneStatus })));
      setMessages((p) => [...p, {
        id: "m3", bot: "system", gradient: "from-emerald-500 to-teal-600",
        content: "✅ Đã gửi lời mời phỏng vấn qua Zalo tới 5 ứng viên. Lịch hẹn sẽ được xác nhận và đồng bộ lên Google Calendar tự động.",
      }]);
    }, 1400);
    setTimeout(() => {
      setMilestones((p) => p.map((m) => ({ ...m, status: "done" as MilestoneStatus })));
    }, 4000);
  };

  const BOT_NAMES_HR: Record<string, string> = {
    sourcing:  "Sourcing Bot",
    screening: "Screening Bot",
    system:    "Hệ thống",
  };

  return (
    <motion.div
      key="running-hr"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="flex h-full"
    >
      {/* Left: milestone stepper */}
      <div className="w-56 flex-none bg-[#13151f] border-r border-[#ffffff08] flex flex-col">
        <div className="px-4 py-4 border-b border-[#ffffff08]">
          <button onClick={onBack} className="flex items-center gap-1 text-[10px] text-[#6b7280] hover:text-white transition-colors mb-3">
            <ChevronLeft size={12} /> Quy trình mẫu
          </button>
          <div className="flex items-center gap-2 mb-0.5">
            <motion.div animate={{ scale: [1, 1.4, 1] }} transition={{ duration: 1.6, repeat: Infinity }}
              className="w-2 h-2 rounded-full bg-emerald-400" />
            <p className="text-[11px] font-semibold text-white">Đang chạy</p>
          </div>
          <p className="text-[10px] text-[#6b7280] leading-snug line-clamp-2">{workflow.title}</p>
        </div>

        <div className="flex-1 px-4 py-5">
          {milestones.map((m, i) => (
            <div key={i} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="flex-none mt-0.5">
                  {m.status === "done"    && <CheckCircle2 size={16} className="text-emerald-400" />}
                  {m.status === "running" && <Loader2      size={16} className="text-violet-400 animate-spin" />}
                  {m.status === "pending" && <Circle       size={16} className="text-[#2d3748]" />}
                </div>
                {i < milestones.length - 1 && (
                  <div className={`w-px my-1.5 transition-colors duration-700 ${m.status === "done" ? "bg-emerald-400/30" : "bg-[#ffffff08]"}`}
                    style={{ minHeight: 28 }} />
                )}
              </div>
              <div className="pb-5 min-w-0">
                <p className={`text-[11px] font-medium leading-snug transition-colors ${
                  m.status === "done" ? "text-[#6b7280]" : m.status === "running" ? "text-white" : "text-[#374151]"
                }`}>{m.label}</p>
                <p className="text-[9px] text-[#374151] mt-0.5">{m.sub}</p>
                {m.status === "running" && (
                  <div className="flex gap-1 mt-1.5">
                    {[0, 1, 2].map((d) => (
                      <motion.div key={d} animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1.2, repeat: Infinity, delay: d * 0.2 }}
                        className="w-1 h-1 rounded-full bg-violet-400" />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right: agent feed */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-none flex items-center justify-between px-6 py-3.5 border-b border-[#ffffff08]">
          <div>
            <p className="text-[13px] font-semibold text-white">Live Agent Feed</p>
            <p className="text-[10px] text-[#6b7280]">Cập nhật theo thời gian thực</p>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-emerald-400 font-medium">
            <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ duration: 1.8, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            8 agent đang hoạt động
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div key={msg.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: "easeOut" }} className="flex gap-3 items-start">
                <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${msg.gradient} flex items-center justify-center flex-none shadow-lg`}>
                  <Bot size={14} className="text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-[#6b7280] mb-1.5">
                    {BOT_NAMES_HR[msg.bot] ?? msg.bot}
                    <span className="ml-2 text-[#2d3748]">Vừa xong</span>
                  </p>
                  <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                    <p className="text-[12px] text-[#d1d5db] leading-relaxed">{msg.content}</p>

                    {msg.showActions && msg.actionState === "idle" && (
                      <>
                        <CandidateCard />
                        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[#ffffff08]">
                          <button onClick={handleApproveSchedule}
                            className="flex items-center gap-1.5 px-3.5 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-[11px] font-semibold text-white transition-colors">
                            <ShieldCheck size={12} /> Duyệt gửi lịch hẹn
                          </button>
                          <button onClick={() => setShowCVDetail(!showCVDetail)}
                            className="text-[11px] text-violet-400 hover:text-violet-300 transition-colors px-2 py-2 underline underline-offset-2">
                            Xem chi tiết CV
                          </button>
                        </div>
                        <AnimatePresence>
                          {showCVDetail && (
                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.18 }}
                              className="overflow-hidden mt-3 pt-3 border-t border-[#ffffff08]">
                              <p className="text-[10px] text-white/40 uppercase tracking-widest mb-2">Chi tiết hồ sơ — Nguyễn Phương Linh</p>
                              {[
                                { label: "Kinh nghiệm", value: "4 năm UI/UX tại startup SaaS" },
                                { label: "Portfolio",   value: "behance.net/phuonglinh — 12 case study" },
                                { label: "Kỳ vọng",     value: "18–22 triệu / tháng" },
                                { label: "Thời gian",   value: "Có thể bắt đầu trong 2 tuần" },
                              ].map((r) => (
                                <div key={r.label} className="flex gap-2 mb-1.5">
                                  <span className="text-[10px] text-[#4b5563] w-24 flex-none">{r.label}</span>
                                  <span className="text-[10px] text-[#d1d5db]">{r.value}</span>
                                </div>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </>
                    )}
                    {msg.showActions && msg.actionState === "approved" && (
                      <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-[#ffffff08] text-[11px] text-emerald-400">
                        <CheckCircle2 size={12} /> Đã duyệt — đang gửi lời mời qua Zalo...
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}

            {showTyping && (
              <motion.div key="typing" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }} className="flex gap-3 items-start">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none">
                  <Bot size={14} className="text-white" />
                </div>
                <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex gap-1 items-center h-4">
                    {[0, 1, 2].map((d) => (
                      <motion.div key={d} animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 0.8, repeat: Infinity, delay: d * 0.15 }}
                        className="w-1.5 h-1.5 rounded-full bg-[#4b5563]" />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
            {/* Post-workflow chat — HR */}
            {isCompleted && (
              <>
                <CompletionDivider />
                <AIGreeting />
                {chatMsgs.map((m) => (
                  <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }} className="flex gap-3 items-start">
                    {m.role === "ai" ? (
                      <>
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none shadow-lg">
                          <Sparkles size={14} className="text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] text-[#6b7280] mb-1.5">LumiAI</p>
                          <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                            <p className="text-[12px] text-[#d1d5db] leading-relaxed">{m.content}</p>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-end w-full">
                        <div className="max-w-[72%] bg-[#2a2040] border border-violet-500/10 rounded-2xl rounded-br-sm px-4 py-2.5">
                          <p className="text-[12px] text-white leading-relaxed">{m.content}</p>
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
                {aiTyping && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none">
                      <Sparkles size={14} className="text-white" />
                    </div>
                    <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                      <div className="flex gap-1 items-center h-4">
                        {[0, 1, 2].map((d) => (
                          <motion.div key={d} animate={{ y: [0, -4, 0] }}
                            transition={{ duration: 0.8, repeat: Infinity, delay: d * 0.15 }}
                            className="w-1.5 h-1.5 rounded-full bg-[#4b5563]" />
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </>
            )}
          <div ref={bottomRef} />
        </div>
        {isCompleted && <ChatInputBar ctx="hr" onSend={handleChatSend} />}
      </div>
    </motion.div>
  );
}

// ── State 3: Running — CV Upload (w11) ────────────────────────────────────────

interface CVCandidate {
  rank: number; initials: string; name: string; score: number;
  portfolio: boolean; color: string;
  title: string; experience: string; location: string;
  skills: string[]; bio: string; isIdeal?: boolean;
}

const CV_RANKING: CVCandidate[] = [
  { rank: 1, initials: "PL", name: "Nguyễn Phương Linh", score: 96, portfolio: true,  color: "bg-violet-500",
    title: "Senior UI/UX Designer", experience: "4 năm", location: "Hà Nội",
    skills: ["Figma", "Design System", "Prototyping", "User Research"],
    bio: "Chuyên sâu product SaaS, 12 case study B2B. Kỳ vọng 18–22 triệu." },
  { rank: 2, initials: "HA", name: "Lê Hoàng Anh",       score: 92, portfolio: true,  color: "bg-blue-500",
    title: "UI/UX Designer", experience: "3 năm", location: "TP.HCM",
    skills: ["Motion Design", "Figma", "User Testing", "Wireframing"],
    bio: "Mạnh về motion & micro-interaction. Portfolio game & fintech." },
  { rank: 3, initials: "MT", name: "Trần Minh Tuấn",     score: 89, portfolio: false, color: "bg-emerald-500",
    title: "Product Designer", experience: "3 năm", location: "TP.HCM",
    skills: ["UX Research", "Design Sprint", "Miro", "Figma"],
    bio: "Background research-driven, từng dẫn dắt design sprint tại startup Series B." },
  { rank: 4, initials: "TH", name: "Phạm Thanh Hoa",     score: 85, portfolio: true,  color: "bg-amber-500",
    title: "UI Designer", experience: "2 năm", location: "Đà Nẵng",
    skills: ["Figma", "Illustrator", "HTML/CSS", "Responsive Design"],
    bio: "Xuất thân từ graphic design, chuyển sang UI. Portfolio thương mại điện tử đẹp." },
  { rank: 5, initials: "MK", name: "Võ Minh Khôi",       score: 78, portfolio: false, color: "bg-rose-500",
    title: "Junior UX Designer", experience: "1 năm", location: "Hà Nội",
    skills: ["Figma", "User Journey", "Sketch"],
    bio: "Tốt nghiệp loại giỏi ngành Thiết kế. Tiềm năng cao, cần mentoring." },
];

const IDEAL_PROFILE: CVCandidate = {
  rank: 0, initials: "★", name: "Hồ sơ lý tưởng từ JD", score: 100, portfolio: true, color: "bg-gradient-to-br from-amber-400 to-yellow-500", isIdeal: true,
  title: "Senior UI/UX Designer · 3+ năm", experience: "3+ năm", location: "Hà Nội / TP.HCM",
  skills: ["Figma", "Design System", "Prototyping", "User Research", "SaaS/B2B"],
  bio: "Cần người chủ động, có kinh nghiệm product SaaS, làm việc được với PO và dev. Portfolio ít nhất 3 case study end-to-end.",
};

// ── Candidate Result Widget (Grid / List) ─────────────────────────────────────

type ViewMode = "grid" | "list";

function ScoreBar({ score, isIdeal }: { score: number; isIdeal?: boolean }) {
  const color = isIdeal ? "bg-amber-400" : score >= 90 ? "bg-emerald-400" : score >= 80 ? "bg-blue-400" : "bg-amber-400";
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex-1 h-1 bg-[#ffffff08] rounded-full overflow-hidden">
        <motion.div initial={{ width: 0 }} animate={{ width: `${score}%` }} transition={{ duration: 0.6, ease: "easeOut" }}
          className={`h-full rounded-full ${color}`} />
      </div>
      <span className={`text-[10px] font-bold flex-none ${isIdeal ? "text-amber-400" : score >= 90 ? "text-emerald-400" : "text-blue-400"}`}>{score}%</span>
    </div>
  );
}

function CandidateGridCard({ c }: { c: CVCandidate }) {
  const isIdeal = c.isIdeal;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl p-3 flex flex-col gap-2 relative overflow-hidden ${
        isIdeal
          ? "bg-gradient-to-br from-amber-500/10 to-yellow-500/5 border border-amber-500/30"
          : "bg-[#0f1117] border border-[#ffffff07] hover:border-[#ffffff14] transition-colors"
      }`}
    >
      {isIdeal && (
        <div className="absolute top-2 right-2 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30">
          <Sparkles size={8} className="text-amber-400" />
          <span className="text-[8px] text-amber-400 font-semibold">LÝ TƯỞNG</span>
        </div>
      )}

      {/* Avatar + name */}
      <div className="flex items-center gap-2">
        <div className={`w-8 h-8 rounded-full ${isIdeal ? "bg-gradient-to-br from-amber-400 to-yellow-500" : c.color} flex items-center justify-center text-[11px] font-bold text-white flex-none shadow-sm`}>
          {c.initials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold text-white truncate leading-tight">{c.name}</p>
          <p className="text-[9px] text-[#6b7280] truncate">{c.title}</p>
        </div>
      </div>

      {/* Score bar */}
      <ScoreBar score={c.score} isIdeal={isIdeal} />

      {/* Meta row */}
      <div className="flex items-center gap-2 text-[9px] text-[#4b5563]">
        <span>🕐 {c.experience}</span>
        <span>📍 {c.location}</span>
        {c.portfolio && <ExternalLink size={8} className="ml-auto text-[#4b5563]" />}
      </div>

      {/* Skills */}
      <div className="flex flex-wrap gap-1">
        {c.skills.slice(0, 3).map((s) => (
          <span key={s} className={`text-[8px] px-1.5 py-0.5 rounded ${
            isIdeal ? "bg-amber-500/15 text-amber-300" : "bg-[#ffffff07] text-[#6b7280]"
          }`}>{s}</span>
        ))}
        {c.skills.length > 3 && <span className="text-[8px] text-[#4b5563]">+{c.skills.length - 3}</span>}
      </div>

      {/* Bio */}
      <p className="text-[9px] text-[#4b5563] leading-relaxed line-clamp-2">{c.bio}</p>
    </motion.div>
  );
}

function CandidateListRow({ c, index }: { c: CVCandidate; index: number }) {
  const isIdeal = c.isIdeal;
  return (
    <motion.div
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl ${
        isIdeal
          ? "bg-gradient-to-r from-amber-500/10 to-transparent border border-amber-500/20"
          : "bg-[#0f1117] border border-[#ffffff06] hover:border-[#ffffff10] transition-colors"
      }`}
    >
      {/* Rank / star */}
      <span className={`text-[10px] w-5 text-center flex-none font-bold ${isIdeal ? "text-amber-400" : "text-[#4b5563]"}`}>
        {isIdeal ? "★" : `#${c.rank}`}
      </span>

      {/* Avatar */}
      <div className={`w-7 h-7 rounded-full ${isIdeal ? "bg-gradient-to-br from-amber-400 to-yellow-500" : c.color} flex items-center justify-center text-[9px] font-bold text-white flex-none`}>
        {c.initials}
      </div>

      {/* Name + title */}
      <div className="w-36 flex-none min-w-0">
        <p className="text-[10px] font-semibold text-white truncate">{c.name}</p>
        <p className="text-[8px] text-[#4b5563] truncate">{c.title}</p>
      </div>

      {/* Score bar */}
      <div className="flex-1 min-w-0">
        <ScoreBar score={c.score} isIdeal={isIdeal} />
      </div>

      {/* Skills */}
      <div className="flex gap-1 w-40 flex-none flex-wrap">
        {c.skills.slice(0, 2).map((s) => (
          <span key={s} className={`text-[8px] px-1.5 py-0.5 rounded ${isIdeal ? "bg-amber-500/15 text-amber-300" : "bg-[#ffffff07] text-[#6b7280]"}`}>{s}</span>
        ))}
      </div>

      {/* Exp + location */}
      <div className="text-[9px] text-[#4b5563] w-28 flex-none">
        <span>🕐 {c.experience}</span>
        <span className="mx-1">·</span>
        <span>📍 {c.location}</span>
      </div>

      {/* Portfolio icon */}
      {c.portfolio && <ExternalLink size={9} className="text-[#374151] flex-none" />}
      {!c.portfolio && <div className="w-[9px] flex-none" />}
    </motion.div>
  );
}

function CandidateResultWidget({ showIdeal }: { showIdeal: boolean }) {
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const candidates = showIdeal ? [IDEAL_PROFILE, ...CV_RANKING] : CV_RANKING;

  return (
    <div className="mt-3 bg-[#13151f] border border-[#ffffff08] rounded-xl overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-[#ffffff07]">
        <p className="text-[10px] text-[#6b7280]">
          {CV_RANKING.length} ứng viên{showIdeal ? " + 1 hồ sơ lý tưởng" : ""}
        </p>
        <div className="flex items-center gap-1 bg-[#0f1117] border border-[#ffffff08] rounded-lg p-0.5">
          <button
            onClick={() => setViewMode("grid")}
            className={`flex items-center gap-1 px-2 py-1 rounded text-[9px] font-medium transition-all ${viewMode === "grid" ? "bg-violet-600 text-white" : "text-[#6b7280] hover:text-white"}`}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
              <rect x="0" y="0" width="4" height="4" rx="0.5"/><rect x="6" y="0" width="4" height="4" rx="0.5"/>
              <rect x="0" y="6" width="4" height="4" rx="0.5"/><rect x="6" y="6" width="4" height="4" rx="0.5"/>
            </svg>
            Grid
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`flex items-center gap-1 px-2 py-1 rounded text-[9px] font-medium transition-all ${viewMode === "list" ? "bg-violet-600 text-white" : "text-[#6b7280] hover:text-white"}`}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
              <rect x="0" y="1" width="10" height="1.5" rx="0.5"/>
              <rect x="0" y="4.25" width="10" height="1.5" rx="0.5"/>
              <rect x="0" y="7.5" width="10" height="1.5" rx="0.5"/>
            </svg>
            List
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-3 max-h-72 overflow-y-auto">
        <AnimatePresence mode="wait">
          {viewMode === "grid" ? (
            <motion.div key="grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="grid grid-cols-2 gap-2">
              {candidates.map((c) => (
                <CandidateGridCard key={c.name} c={c} />
              ))}
            </motion.div>
          ) : (
            <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-1.5">
              {candidates.map((c, i) => (
                <CandidateListRow key={c.name} c={c} index={i} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function WorkflowRunningCV({ workflow, onBack }: { workflow: WorkflowData; onBack: () => void }) {
  const bottomRef = useRef<HTMLDivElement>(null);

  const [milestones, setMilestones] = useState<{ label: string; sub: string; status: MilestoneStatus }[]>([
    { label: "Xử lý & Phân tích CV",           sub: "5 CV được tải lên",             status: "running" },
    { label: "Đánh giá & Xếp hạng ứng viên",   sub: "So sánh theo tiêu chí JD",      status: "pending" },
    { label: "Xuất kết quả vào Google Sheet",   sub: "Sheets API",                    status: "pending" },
  ]);

  const [messages, setMessages] = useState<AgentMsg[]>([]);
  const [showTyping, setShowTyping] = useState(false);
  const [showIdealProfile] = useState(true);
  const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>([]);
  const [aiTyping, setAiTyping] = useState(false);
  const isCompleted = milestones.every((m) => m.status === "done");

  const handleChatSend = (text: string) => {
    setChatMsgs((p) => [...p, { id: Date.now().toString(), role: "user", content: text }]);
    setAiTyping(true);
    setTimeout(() => {
      setAiTyping(false);
      setChatMsgs((p) => [...p, { id: (Date.now() + 1).toString(), role: "ai", content: getAIResponse(text, "hr") }]);
    }, 1400);
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, showTyping, chatMsgs, aiTyping]);

  useEffect(() => {
    const ts: ReturnType<typeof setTimeout>[] = [];
    ts.push(setTimeout(() => setShowTyping(true), 700));
    ts.push(setTimeout(() => {
      setShowTyping(false);
      setMessages([{ id: "m1", bot: "processing", gradient: "from-violet-500 to-indigo-600",
        content: "Em đã xử lý xong 5 CV được tải lên. Phát hiện 3 ứng viên có portfolio chất lượng cao và 2 ứng viên cần xem xét thêm. Em cũng đã đọc JD và tạo xong hồ sơ lý tưởng làm chuẩn đối chiếu." }]);
    }, 1600));
    ts.push(setTimeout(() => {
      setMilestones((p) => p.map((m, i) => ({ ...m, status: (i === 0 ? "done" : i === 1 ? "running" : "pending") as MilestoneStatus })));
    }, 2400));
    ts.push(setTimeout(() => setShowTyping(true), 3200));
    ts.push(setTimeout(() => {
      setShowTyping(false);
      setMessages((p) => [...p, { id: "m2", bot: "ranking", gradient: "from-amber-500 to-orange-500",
        content: "Xếp hạng hoàn tất! Nguyễn Phương Linh dẫn đầu với 96% — gần khớp nhất với hồ sơ lý tưởng từ JD. Sếp xem bảng kết quả bên dưới (chuyển sang List view để xem chi tiết) và xuất vào Google Sheet nhé?",
        showActions: true, actionState: "idle" }]);
    }, 4400));
    return () => ts.forEach(clearTimeout);
  }, []);

  const handleExportSheet = () => {
    setMessages((p) => p.map((m) => m.id === "m2" ? { ...m, actionState: "approved" as ActionState } : m));
    setTimeout(() => {
      setMilestones((p) => p.map((m, i) => ({ ...m, status: (i <= 1 ? "done" : "running") as MilestoneStatus })));
      setMessages((p) => [...p, { id: "m3", bot: "system", gradient: "from-emerald-500 to-teal-600",
        content: "✅ Đã xuất thành công kết quả vào Google Sheet. Bảng gồm đầy đủ điểm số, portfolio và nhận xét AI cho từng ứng viên. Link đã sao chép vào clipboard." }]);
    }, 1400);
    setTimeout(() => setMilestones((p) => p.map((m) => ({ ...m, status: "done" as MilestoneStatus }))), 4000);
  };

  const BOT_NAMES_CV: Record<string, string> = { processing: "Processing Bot", ranking: "Ranking Bot", system: "Hệ thống" };

  return (
    <motion.div key="running-cv" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }} className="flex h-full">
      {/* Milestone stepper */}
      <div className="w-56 flex-none bg-[#13151f] border-r border-[#ffffff08] flex flex-col">
        <div className="px-4 py-4 border-b border-[#ffffff08]">
          <button onClick={onBack} className="flex items-center gap-1 text-[10px] text-[#6b7280] hover:text-white transition-colors mb-3">
            <ChevronLeft size={12} /> Quy trình mẫu
          </button>
          <div className="flex items-center gap-2 mb-0.5">
            <motion.div animate={{ scale: [1, 1.4, 1] }} transition={{ duration: 1.6, repeat: Infinity }}
              className="w-2 h-2 rounded-full bg-emerald-400" />
            <p className="text-[11px] font-semibold text-white">Đang chạy</p>
          </div>
          <p className="text-[10px] text-[#6b7280] leading-snug line-clamp-2">{workflow.title}</p>
        </div>
        <div className="flex-1 px-4 py-5">
          {milestones.map((m, i) => (
            <div key={i} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="flex-none mt-0.5">
                  {m.status === "done"    && <CheckCircle2 size={16} className="text-emerald-400" />}
                  {m.status === "running" && <Loader2      size={16} className="text-violet-400 animate-spin" />}
                  {m.status === "pending" && <Circle       size={16} className="text-[#2d3748]" />}
                </div>
                {i < milestones.length - 1 && (
                  <div className={`w-px my-1.5 transition-colors duration-700 ${m.status === "done" ? "bg-emerald-400/30" : "bg-[#ffffff08]"}`} style={{ minHeight: 28 }} />
                )}
              </div>
              <div className="pb-5 min-w-0">
                <p className={`text-[11px] font-medium leading-snug transition-colors ${m.status === "done" ? "text-[#6b7280]" : m.status === "running" ? "text-white" : "text-[#374151]"}`}>{m.label}</p>
                <p className="text-[9px] text-[#374151] mt-0.5">{m.sub}</p>
                {m.status === "running" && (
                  <div className="flex gap-1 mt-1.5">
                    {[0, 1, 2].map((d) => (
                      <motion.div key={d} animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1.2, repeat: Infinity, delay: d * 0.2 }}
                        className="w-1 h-1 rounded-full bg-violet-400" />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Agent feed */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-none flex items-center justify-between px-6 py-3.5 border-b border-[#ffffff08]">
          <div>
            <p className="text-[13px] font-semibold text-white">Live Agent Feed</p>
            <p className="text-[10px] text-[#6b7280]">Cập nhật theo thời gian thực</p>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-emerald-400 font-medium">
            <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ duration: 1.8, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            6 agent đang hoạt động
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div key={msg.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }} className="flex gap-3 items-start">
                <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${msg.gradient} flex items-center justify-center flex-none shadow-lg`}>
                  <Bot size={14} className="text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-[#6b7280] mb-1.5">{BOT_NAMES_CV[msg.bot] ?? msg.bot}<span className="ml-2 text-[#2d3748]">Vừa xong</span></p>
                  <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                    <p className="text-[12px] text-[#d1d5db] leading-relaxed">{msg.content}</p>

                    {msg.showActions && msg.actionState === "idle" && (
                      <>
                        <CandidateResultWidget showIdeal={showIdealProfile} />
                        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[#ffffff08]">
                          <button onClick={handleExportSheet}
                            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-[11px] font-semibold text-white transition-colors">
                            <CheckCircle2 size={12} /> Xuất vào Google Sheet
                          </button>
                        </div>
                      </>
                    )}
                    {msg.showActions && msg.actionState === "approved" && (
                      <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-[#ffffff08] text-[11px] text-emerald-400">
                        <CheckCircle2 size={12} /> Đang xuất dữ liệu vào Google Sheet...
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}

            {showTyping && (
              <motion.div key="typing" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="flex gap-3 items-start">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none">
                  <Bot size={14} className="text-white" />
                </div>
                <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex gap-1 items-center h-4">
                    {[0, 1, 2].map((d) => (
                      <motion.div key={d} animate={{ y: [0, -4, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: d * 0.15 }}
                        className="w-1.5 h-1.5 rounded-full bg-[#4b5563]" />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Post-workflow chat */}
            {isCompleted && (
              <>
                <CompletionDivider />
                <AIGreeting />
                {chatMsgs.map((m) => (
                  <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }} className="flex gap-3 items-start">
                    {m.role === "ai" ? (
                      <>
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none shadow-lg">
                          <Sparkles size={14} className="text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] text-[#6b7280] mb-1.5">LumiAI</p>
                          <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                            <p className="text-[12px] text-[#d1d5db] leading-relaxed">{m.content}</p>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-end w-full">
                        <div className="max-w-[72%] bg-[#2a2040] border border-violet-500/10 rounded-2xl rounded-br-sm px-4 py-2.5">
                          <p className="text-[12px] text-white leading-relaxed">{m.content}</p>
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
                {aiTyping && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none">
                      <Sparkles size={14} className="text-white" />
                    </div>
                    <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                      <div className="flex gap-1 items-center h-4">
                        {[0, 1, 2].map((d) => (
                          <motion.div key={d} animate={{ y: [0, -4, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: d * 0.15 }}
                            className="w-1.5 h-1.5 rounded-full bg-[#4b5563]" />
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </>
            )}
          </AnimatePresence>
          <div ref={bottomRef} />
        </div>
        {isCompleted && <ChatInputBar ctx="hr" onSend={handleChatSend} />}
      </div>
    </motion.div>
  );
}

// ── Marketing Content Setup (right-column for w12) ───────────────────────────

const TONE_OPTIONS = [
  { id: "haihuoc",    label: "😂 Hài hước & Viral"     },
  { id: "chuyen-gia", label: "🎓 Chuyên gia & Tin cậy"  },
  { id: "giatgan",    label: "⚡ Giật gân & Bắt trend"  },
  { id: "truyencam",  label: "✨ Truyền cảm hứng"       },
];

const CHANNEL_OPTIONS = [
  { id: "facebook", label: "Facebook Page", emoji: "📘" },
  { id: "tiktok",   label: "TikTok",        emoji: "🎵" },
  { id: "linkedin", label: "LinkedIn",      emoji: "💼" },
];

function MarketingContentSetup({ onActivate }: { onActivate: () => void }) {
  const [material, setMaterial] = useState("");
  const [channels, setChannels] = useState<Record<string, boolean>>({ facebook: true, tiktok: false, linkedin: false });
  const [tone, setTone] = useState("giatgan");
  const canActivate = material.trim().length >= 20 && Object.values(channels).some(Boolean);

  return (
    <div className="flex flex-col gap-5 h-full">
      <div>
        <p className="text-[14px] font-semibold text-white">Thiết lập nhanh</p>
        <p className="text-[11px] text-[#6b7280] mt-0.5">Cung cấp chất liệu và AI sẽ tạo nội dung đa kênh</p>
      </div>

      <div className="space-y-2">
        <label className="text-[11px] font-medium text-[#9ca3af] flex items-center gap-2">
          <span className="text-[10px] font-bold text-violet-400 bg-violet-500/15 w-5 h-5 rounded flex items-center justify-center">1</span>
          Chất liệu gốc
        </label>
        <textarea
          value={material}
          onChange={(e) => setMaterial(e.target.value)}
          rows={4}
          placeholder={"Dán link sản phẩm, tài liệu tính năng, hoặc ý tưởng thô của bạn...\nVD: 'Sava AI giúp tự động hóa báo cáo cho kế toán, tiết kiệm 4h/ngày, dùng được ngay không cần coding'"}
          className="w-full bg-[#13151f] border border-[#ffffff0f] rounded-xl px-4 py-2.5 text-[12px] text-white placeholder:text-[#374151] outline-none focus:border-violet-500/50 transition-colors resize-none leading-relaxed"
        />
        <p className={`text-[10px] ${material.trim().length >= 20 ? "text-emerald-400" : "text-[#4b5563]"}`}>
          {material.trim().length < 20 ? `Nhập ít nhất 20 ký tự (còn thiếu ${20 - material.trim().length})` : "✓ Đã đủ chất liệu"}
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-[11px] font-medium text-[#9ca3af] flex items-center gap-2">
          <span className="text-[10px] font-bold text-violet-400 bg-violet-500/15 w-5 h-5 rounded flex items-center justify-center">2</span>
          Kênh muốn đăng
        </label>
        <div className="flex gap-2">
          {CHANNEL_OPTIONS.map((ch) => (
            <button
              key={ch.id}
              onClick={() => setChannels((p) => ({ ...p, [ch.id]: !p[ch.id] }))}
              className={`flex-1 flex flex-col items-center gap-1.5 py-3 rounded-xl border transition-all text-[11px] font-medium ${
                channels[ch.id]
                  ? "bg-violet-600/20 border-violet-500/40 text-white"
                  : "bg-[#13151f] border-[#ffffff08] text-[#6b7280] hover:border-[#ffffff14]"
              }`}
            >
              <span className="text-[18px]">{ch.emoji}</span>
              <span>{ch.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-[11px] font-medium text-[#9ca3af] flex items-center gap-2">
          <span className="text-[10px] font-bold text-violet-400 bg-violet-500/15 w-5 h-5 rounded flex items-center justify-center">3</span>
          Tông giọng
        </label>
        <div className="grid grid-cols-2 gap-2">
          {TONE_OPTIONS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTone(t.id)}
              className={`px-3 py-2.5 rounded-xl border text-[11px] text-left transition-all ${
                tone === t.id
                  ? "bg-violet-600/20 border-violet-500/40 text-white"
                  : "bg-[#13151f] border-[#ffffff08] text-[#6b7280] hover:border-[#ffffff14]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-auto">
        <button
          onClick={onActivate}
          disabled={!canActivate}
          className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-[14px] transition-all shadow-lg shadow-violet-900/30"
        >
          <Zap size={16} className="text-yellow-300" />
          Bắt đầu ngay
        </button>
        {!canActivate && (
          <p className="text-[10px] text-[#4b5563] text-center mt-2">Điền chất liệu gốc và chọn ít nhất 1 kênh</p>
        )}
      </div>
    </div>
  );
}

// ── Sales Lead Setup (right-column for w13) ───────────────────────────────────

const MOCK_LEADS_RAW = [
  { id: "lr1", name: "Nguyễn Văn Đức",  source: "Facebook Ads" },
  { id: "lr2", name: "Trần Thị Minh",   source: "Google Form"  },
  { id: "lr3", name: "Lê Văn Hùng",     source: "Facebook Ads" },
  { id: "lr4", name: "Phạm Thị Thu",    source: "Chatbot"      },
  { id: "lr5", name: "Hoàng Minh Khoa", source: "Zalo OA"      },
  { id: "lr6", name: "Võ Thị Lan",      source: "Google Form"  },
];

function SalesLeadSetup({ onActivate }: { onActivate: () => void }) {
  const [inputMode, setInputMode] = useState<"excel" | "chat">("excel");
  const [uploaded, setUploaded] = useState(false);
  const [chatLog, setChatLog] = useState("");
  const canActivate = uploaded || chatLog.trim().length >= 30;

  return (
    <div className="flex flex-col gap-5 h-full">
      <div>
        <p className="text-[14px] font-semibold text-white">Nạp dữ liệu khách hàng</p>
        <p className="text-[11px] text-[#6b7280] mt-0.5">AI sẽ phân tích và phân loại tự động theo BANT</p>
      </div>

      <div className="flex bg-[#13151f] border border-[#ffffff08] rounded-xl p-1 gap-1">
        <button
          onClick={() => setInputMode("excel")}
          className={`flex-1 py-2 rounded-lg text-[11px] font-medium transition-all ${
            inputMode === "excel" ? "bg-violet-600 text-white" : "text-[#6b7280] hover:text-white"
          }`}
        >
          📊 Tải file Excel
        </button>
        <button
          onClick={() => setInputMode("chat")}
          className={`flex-1 py-2 rounded-lg text-[11px] font-medium transition-all ${
            inputMode === "chat" ? "bg-violet-600 text-white" : "text-[#6b7280] hover:text-white"
          }`}
        >
          💬 Dán Chat Log
        </button>
      </div>

      {inputMode === "excel" ? (
        !uploaded ? (
          <motion.button
            onClick={() => setUploaded(true)}
            whileHover={{ borderColor: "rgba(139,92,246,0.4)" }}
            className="w-full flex flex-col items-center gap-3 px-6 py-8 bg-[#13151f] border-2 border-dashed border-[#ffffff10] rounded-2xl transition-colors group"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 flex items-center justify-center group-hover:bg-emerald-500/25 transition-colors">
              <FileUp size={22} className="text-emerald-400" />
            </div>
            <div className="text-center">
              <p className="text-[13px] font-medium text-white">Tải file Excel lên</p>
              <p className="text-[11px] text-[#4b5563] mt-0.5">Xuất từ Google Form / Facebook Ads Manager</p>
            </div>
          </motion.button>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[11px] font-medium text-[#9ca3af]">6 leads đã nạp</p>
              <button onClick={() => setUploaded(false)} className="text-[10px] text-[#6b7280] hover:text-white transition-colors">Thay đổi</button>
            </div>
            {MOCK_LEADS_RAW.map((l, i) => (
              <motion.div
                key={l.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="flex items-center gap-3 bg-[#13151f] border border-[#ffffff08] rounded-xl px-3 py-2"
              >
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-[10px] font-bold text-white flex-none">
                  {l.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-medium text-white truncate">{l.name}</p>
                  <p className="text-[9px] text-[#4b5563]">{l.source}</p>
                </div>
                <CheckCircle2 size={12} className="text-emerald-400 flex-none" />
              </motion.div>
            ))}
          </motion.div>
        )
      ) : (
        <div className="space-y-2">
          <p className="text-[10px] text-[#6b7280]">Dán nội dung hội thoại với khách để AI phân tích tâm lý sâu hơn</p>
          <textarea
            value={chatLog}
            onChange={(e) => setChatLog(e.target.value)}
            rows={6}
            placeholder={"Khách: Cho hỏi bên em có giải pháp CRM không?\nSales: Dạ có ạ, anh/chị đang cần quản lý bao nhiêu khách?\nKhách: Khoảng 200-300 khách/tháng, muốn tự động nhắc follow-up..."}
            className="w-full bg-[#13151f] border border-[#ffffff0f] rounded-xl px-4 py-2.5 text-[11px] text-white placeholder:text-[#374151] outline-none focus:border-violet-500/50 transition-colors resize-none leading-relaxed"
          />
          <p className={`text-[10px] ${chatLog.trim().length >= 30 ? "text-emerald-400" : "text-[#4b5563]"}`}>
            {chatLog.trim().length < 30 ? `Cần ít nhất 30 ký tự` : "✓ Sẵn sàng phân tích"}
          </p>
        </div>
      )}

      <div className="mt-auto">
        <button
          onClick={onActivate}
          disabled={!canActivate}
          className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-[14px] transition-all shadow-lg shadow-violet-900/30"
        >
          <Zap size={16} className="text-yellow-300" />
          Phân tích ngay
        </button>
        {!canActivate && (
          <p className="text-[10px] text-[#4b5563] text-center mt-2">Tải file hoặc dán chat log để tiếp tục</p>
        )}
      </div>
    </div>
  );
}

// ── Generated content mock data ───────────────────────────────────────────────

const MOCK_GENERATED = {
  facebook: {
    hook: "🔥 90% doanh nghiệp VN đang LÃNG PHÍ ít nhất 4 tiếng mỗi ngày mà không hay biết!",
    body: "Bạn đang dành bao nhiêu giờ mỗi ngày để:\n📌 Đối chiếu báo cáo thủ công\n📌 Copy-paste dữ liệu từ sheet này sang sheet kia\n📌 Chờ nhân viên tổng hợp số liệu\n\nCon số thực tế: trung bình 4.2 giờ/ngày bị \"ăn mất\" bởi các tác vụ lặp đi lặp lại!\n\n✅ Với Sava AI, toàn bộ quy trình được tự động 100% — không cần kỹ thuật, không cần coding.\n\n👇 Comment \"TỰ ĐỘNG\" để nhận bản demo MIỄN PHÍ 30 ngày ngay hôm nay!",
    hashtags: "#TuDongHoa #SavaAI #KinhDoanhThongMinh #ChuyenDoiSo #AIVietnamese",
  },
  tiktok: {
    hook: "\"Bạn làm 10 tiếng/ngày nhưng chỉ productive 6 tiếng — 4 tiếng còn lại đi đâu?\"",
    scenes: [
      { time: "0–3s",   type: "Hook",   desc: "Text overlay lớn: '4 tiếng mỗi ngày bị lãng phí!'" },
      { time: "3–10s",  type: "Visual", desc: "Cận cảnh bàn làm việc ngập giấy tờ, ánh mắt mệt mỏi" },
      { time: "10–20s", type: "Demo",   desc: "Dashboard Sava AI đang chạy báo cáo tự động, mượt mà" },
      { time: "20–27s", type: "Result", desc: "Owner mỉm cười, cà phê trên tay, nhìn báo cáo hoàn chỉnh" },
      { time: "27–30s", type: "CTA",    desc: "\"Follow để học tip tự động hóa tiếp theo! 🚀\"" },
    ],
    music: "🎵 Gợi ý: 'Phonk Business' hoặc nhạc Lo-fi trending tuần này",
  },
  linkedin: {
    title: "Tại sao tôi ngừng làm việc >8 tiếng/ngày — và doanh thu tăng 40%?",
    body: "Năm ngoái, team của tôi mất trung bình 4+ giờ/ngày cho các tác vụ administrative không tạo ra giá trị.\n\nSau khi triển khai tự động hóa toàn bộ quy trình:\n\n✅ Tiết kiệm 120 giờ nhân công/tháng\n✅ Sai sót giảm 97% (từ thủ công → AI)\n✅ Team tập trung 100% vào công việc tạo ra doanh thu\n\n3 nguyên tắc tôi học được:\n1️⃣ Đừng tự động hóa quy trình xấu — cải thiện trước, rồi mới tự động hóa\n2️⃣ Dữ liệu tốt = Quyết định tốt. Đầu tư vào luồng dữ liệu (data pipeline) trước\n3️⃣ AI khuếch đại con người, không thay thế\n\nBạn đang gặp khó khăn với quy trình nào? Comment bên dưới!",
    tags: "#Leadership #DigitalTransformation #Automation #AI #Vietnam #BusinessGrowth",
  },
};

// ── Generated content tab component ──────────────────────────────────────────

function ContentTabs({ onPublish }: { onPublish: () => void }) {
  const [activeTab, setActiveTab] = useState<"facebook" | "tiktok" | "linkedin">("facebook");
  const [copied, setCopied] = useState<Record<string, boolean>>({});

  const copy = (key: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopied((p) => ({ ...p, [key]: true }));
    setTimeout(() => setCopied((p) => ({ ...p, [key]: false })), 2000);
  };

  const TABS = [
    { id: "facebook" as const, label: "📘 Facebook", deepLink: "https://www.facebook.com/" },
    { id: "tiktok"   as const, label: "🎵 TikTok",   deepLink: "https://www.tiktok.com/"   },
    { id: "linkedin" as const, label: "💼 LinkedIn",  deepLink: "https://www.linkedin.com/" },
  ];

  return (
    <div className="mt-3 bg-[#13151f] border border-[#ffffff07] rounded-xl overflow-hidden">
      {/* Tab bar */}
      <div className="flex border-b border-[#ffffff08]">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2 text-[10px] font-medium transition-colors ${
              activeTab === tab.id ? "bg-[#1a1d2e] text-white border-b-2 border-violet-500" : "text-[#6b7280] hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="p-3 max-h-52 overflow-y-auto space-y-2">
        {activeTab === "facebook" && (
          <>
            <p className="text-[11px] font-semibold text-white leading-snug">{MOCK_GENERATED.facebook.hook}</p>
            <p className="text-[10px] text-[#9ca3af] leading-relaxed whitespace-pre-line">{MOCK_GENERATED.facebook.body}</p>
            <p className="text-[10px] text-blue-400">{MOCK_GENERATED.facebook.hashtags}</p>
          </>
        )}
        {activeTab === "tiktok" && (
          <>
            <p className="text-[10px] text-amber-400 italic mb-2">Hook 3s: {MOCK_GENERATED.tiktok.hook}</p>
            <div className="space-y-1.5">
              {MOCK_GENERATED.tiktok.scenes.map((s, i) => (
                <div key={i} className="flex gap-2">
                  <span className="text-[9px] text-[#4b5563] w-14 flex-none">{s.time}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded flex-none ${
                    s.type === "Hook" ? "bg-amber-500/15 text-amber-400" :
                    s.type === "CTA"  ? "bg-emerald-500/15 text-emerald-400" :
                    "bg-violet-500/15 text-violet-400"
                  }`}>{s.type}</span>
                  <span className="text-[10px] text-[#9ca3af] leading-snug">{s.desc}</span>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-[#6b7280] mt-2">{MOCK_GENERATED.tiktok.music}</p>
          </>
        )}
        {activeTab === "linkedin" && (
          <>
            <p className="text-[11px] font-semibold text-white leading-snug">{MOCK_GENERATED.linkedin.title}</p>
            <p className="text-[10px] text-[#9ca3af] leading-relaxed whitespace-pre-line">{MOCK_GENERATED.linkedin.body}</p>
            <p className="text-[10px] text-blue-400">{MOCK_GENERATED.linkedin.tags}</p>
          </>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex gap-2 p-3 border-t border-[#ffffff08]">
        <button
          onClick={onPublish}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 hover:bg-violet-500 rounded-lg text-[10px] font-semibold text-white transition-colors flex-1 justify-center"
        >
          <Zap size={10} className="text-yellow-300" /> Lên lịch qua Buffer
        </button>
        <button
          onClick={() => {
            const text = activeTab === "facebook"
              ? `${MOCK_GENERATED.facebook.hook}\n\n${MOCK_GENERATED.facebook.body}\n\n${MOCK_GENERATED.facebook.hashtags}`
              : activeTab === "linkedin"
              ? `${MOCK_GENERATED.linkedin.title}\n\n${MOCK_GENERATED.linkedin.body}\n\n${MOCK_GENERATED.linkedin.tags}`
              : MOCK_GENERATED.tiktok.hook;
            copy(activeTab, text);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1a1d2e] border border-[#ffffff10] hover:border-violet-500/30 rounded-lg text-[10px] text-[#9ca3af] hover:text-white transition-colors flex-1 justify-center"
        >
          {copied[activeTab] ? <><CheckCircle2 size={10} className="text-emerald-400" /> Đã copy!</> : <><Copy size={10} /> Sao chép + Mở</>}
        </button>
      </div>
    </div>
  );
}

// ── State 3: Running — Marketing (w12) ────────────────────────────────────────

function WorkflowRunningMarketing({ workflow, onBack }: { workflow: WorkflowData; onBack: () => void }) {
  const bottomRef = useRef<HTMLDivElement>(null);

  const [milestones, setMilestones] = useState<{ label: string; sub: string; status: MilestoneStatus }[]>([
    { label: "Phân tích chất liệu đầu vào",   sub: "Đọc và trích xuất insight",       status: "running" },
    { label: "AI \"Xào nấu\" đa kênh",         sub: "Facebook · TikTok · LinkedIn",    status: "pending" },
    { label: "Tạo bài viết & Chuẩn bị đăng",  sub: "3 định dạng hoàn chỉnh",          status: "pending" },
  ]);

  const [messages, setMessages] = useState<AgentMsg[]>([]);
  const [showTyping, setShowTyping] = useState(false);
  const [, setContentPublished] = useState(false);
  const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>([]);
  const [aiTyping, setAiTyping] = useState(false);
  const isCompleted = milestones.every((m) => m.status === "done");

  const handleChatSend = (text: string) => {
    setChatMsgs((p) => [...p, { id: Date.now().toString(), role: "user", content: text }]);
    setAiTyping(true);
    setTimeout(() => {
      setAiTyping(false);
      setChatMsgs((p) => [...p, { id: (Date.now() + 1).toString(), role: "ai", content: getAIResponseMarketing(text) }]);
    }, 1400);
  };

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, showTyping, chatMsgs, aiTyping]);

  useEffect(() => {
    const ts: ReturnType<typeof setTimeout>[] = [];
    ts.push(setTimeout(() => setShowTyping(true), 700));
    ts.push(setTimeout(() => {
      setShowTyping(false);
      setMessages([{ id: "m1", bot: "analyzer", gradient: "from-amber-500 to-orange-500",
        content: "Sếp ơi! Em đã đọc xong chất liệu gốc. Phát hiện 3 insight chính: (1) Điểm đau rõ ràng về thời gian, (2) Có con số cụ thể để tạo trust, (3) Tệp khách hàng rõ ràng là SME. Em bắt đầu \"xào nấu\" nội dung cho từng kênh nhé!" }]);
    }, 1600));
    ts.push(setTimeout(() => {
      setMilestones((p) => p.map((m, i) => ({ ...m, status: (i === 0 ? "done" : i === 1 ? "running" : "pending") as MilestoneStatus })));
    }, 2400));
    ts.push(setTimeout(() => setShowTyping(true), 3800));
    ts.push(setTimeout(() => {
      setShowTyping(false);
      setMilestones((p) => p.map((m, i) => ({ ...m, status: (i <= 1 ? "done" : "running") as MilestoneStatus })));
      setMessages((p) => [...p, { id: "m2", bot: "writer", gradient: "from-blue-500 to-cyan-500",
        content: "Nội dung cho cả 3 kênh đã hoàn chỉnh! Facebook dùng hook số liệu giật gân, TikTok có kịch bản 30s đầy đủ phân cảnh, LinkedIn có bài dài phong cách thought-leadership. Sếp xem và duyệt đăng nhé." ,
        showActions: true, actionState: "idle" }]);
    }, 5200));
    return () => ts.forEach(clearTimeout);
  }, []);

  const handlePublishAll = () => {
    setMessages((p) => p.map((m) => m.id === "m2" ? { ...m, actionState: "approved" as ActionState } : m));
    setContentPublished(true);
    setTimeout(() => {
      setMilestones((p) => p.map((m) => ({ ...m, status: "done" as MilestoneStatus })));
      setMessages((p) => [...p, { id: "m3", bot: "scheduler", gradient: "from-emerald-500 to-teal-600",
        content: "✅ Đã lên lịch! Facebook đăng lúc 7:30 SA, LinkedIn đăng 8:00 SA thứ Hai. Kịch bản TikTok đã sao chép vào clipboard — bạn chỉ cần mở app TikTok và quay theo script. Chúc content viral! 🚀" }]);
    }, 1600);
  };

  const BOT_NAMES_MKTG: Record<string, string> = {
    analyzer: "Insight Bot", writer: "Content Writer Bot", scheduler: "Scheduler Bot", system: "Hệ thống",
  };

  return (
    <motion.div key="running-mktg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }} className="flex h-full">
      {/* Left: milestone stepper */}
      <div className="w-56 flex-none bg-[#13151f] border-r border-[#ffffff08] flex flex-col">
        <div className="px-4 py-4 border-b border-[#ffffff08]">
          <button onClick={onBack} className="flex items-center gap-1 text-[10px] text-[#6b7280] hover:text-white transition-colors mb-3">
            <ChevronLeft size={12} /> Quy trình mẫu
          </button>
          <div className="flex items-center gap-2 mb-0.5">
            <motion.div animate={{ scale: [1, 1.4, 1] }} transition={{ duration: 1.6, repeat: Infinity }}
              className="w-2 h-2 rounded-full bg-emerald-400" />
            <p className="text-[11px] font-semibold text-white">Đang chạy</p>
          </div>
          <p className="text-[10px] text-[#6b7280] leading-snug line-clamp-2">{workflow.title}</p>
        </div>
        <div className="flex-1 px-4 py-5">
          {milestones.map((m, i) => (
            <div key={i} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="flex-none mt-0.5">
                  {m.status === "done"    && <CheckCircle2 size={16} className="text-emerald-400" />}
                  {m.status === "running" && <Loader2      size={16} className="text-violet-400 animate-spin" />}
                  {m.status === "pending" && <Circle       size={16} className="text-[#2d3748]" />}
                </div>
                {i < milestones.length - 1 && (
                  <div className={`w-px my-1.5 transition-colors duration-700 ${m.status === "done" ? "bg-emerald-400/30" : "bg-[#ffffff08]"}`} style={{ minHeight: 28 }} />
                )}
              </div>
              <div className="pb-5 min-w-0">
                <p className={`text-[11px] font-medium leading-snug transition-colors ${
                  m.status === "done" ? "text-[#6b7280]" : m.status === "running" ? "text-white" : "text-[#374151]"
                }`}>{m.label}</p>
                <p className="text-[9px] text-[#374151] mt-0.5">{m.sub}</p>
                {m.status === "running" && (
                  <div className="flex gap-1 mt-1.5">
                    {[0, 1, 2].map((d) => (
                      <motion.div key={d} animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1.2, repeat: Infinity, delay: d * 0.2 }}
                        className="w-1 h-1 rounded-full bg-violet-400" />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right: agent feed */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-none flex items-center justify-between px-6 py-3.5 border-b border-[#ffffff08]">
          <div>
            <p className="text-[13px] font-semibold text-white">Live Agent Feed</p>
            <p className="text-[10px] text-[#6b7280]">Cập nhật theo thời gian thực</p>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-emerald-400 font-medium">
            <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ duration: 1.8, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            5 agent đang hoạt động
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div key={msg.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }} className="flex gap-3 items-start">
                <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${msg.gradient} flex items-center justify-center flex-none shadow-lg`}>
                  <Bot size={14} className="text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-[#6b7280] mb-1.5">
                    {BOT_NAMES_MKTG[msg.bot] ?? msg.bot}
                    <span className="ml-2 text-[#2d3748]">Vừa xong</span>
                  </p>
                  <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                    <p className="text-[12px] text-[#d1d5db] leading-relaxed">{msg.content}</p>
                    {msg.showActions && msg.actionState === "idle" && (
                      <>
                        <ContentTabs onPublish={handlePublishAll} />
                        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[#ffffff08]">
                          <button onClick={handlePublishAll}
                            className="flex items-center gap-1.5 px-3.5 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-[11px] font-semibold text-white transition-colors">
                            <Zap size={12} className="text-yellow-300" /> Lên lịch tất cả
                          </button>
                          <span className="text-[10px] text-[#4b5563]">hoặc sao chép từng kênh bên trên</span>
                        </div>
                      </>
                    )}
                    {msg.showActions && msg.actionState === "approved" && (
                      <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-[#ffffff08] text-[11px] text-emerald-400">
                        <CheckCircle2 size={12} /> Đã duyệt — đang lên lịch đăng...
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}

            {showTyping && (
              <motion.div key="typing" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="flex gap-3 items-start">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center flex-none">
                  <Bot size={14} className="text-white" />
                </div>
                <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex gap-1 items-center h-4">
                    {[0, 1, 2].map((d) => (
                      <motion.div key={d} animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 0.8, repeat: Infinity, delay: d * 0.15 }}
                        className="w-1.5 h-1.5 rounded-full bg-[#4b5563]" />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {isCompleted && (
            <>
              <CompletionDivider />
              <AIGreeting />
              {chatMsgs.map((m) => (
                <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }} className="flex gap-3 items-start">
                  {m.role === "ai" ? (
                    <>
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none shadow-lg">
                        <Sparkles size={14} className="text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] text-[#6b7280] mb-1.5">LumiAI</p>
                        <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                          <p className="text-[12px] text-[#d1d5db] leading-relaxed">{m.content}</p>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-end w-full">
                      <div className="max-w-[72%] bg-[#2a2040] border border-violet-500/10 rounded-2xl rounded-br-sm px-4 py-2.5">
                        <p className="text-[12px] text-white leading-relaxed">{m.content}</p>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
              {aiTyping && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 items-start">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none">
                    <Sparkles size={14} className="text-white" />
                  </div>
                  <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                    <div className="flex gap-1 items-center h-4">
                      {[0, 1, 2].map((d) => (
                        <motion.div key={d} animate={{ y: [0, -4, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: d * 0.15 }}
                          className="w-1.5 h-1.5 rounded-full bg-[#4b5563]" />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </>
          )}
          <div ref={bottomRef} />
        </div>
        {isCompleted && (
          <ChatInputBar ctx="marketing" onSend={handleChatSend} />
        )}
      </div>
    </motion.div>
  );
}

// ── Lead data for w13 ─────────────────────────────────────────────────────────

interface Lead {
  id: string; name: string; phone: string; source: string;
  score: number; tag: "hot" | "warm" | "cold";
  budget: string; authority: string; need: string; timeline: string;
  pain: string; objection: string; script: string;
}

const MOCK_LEADS: Lead[] = [
  { id: "l1", name: "Nguyễn Văn Đức",  phone: "0901 234 567", source: "Facebook Ads", score: 92, tag: "hot",
    budget: "50–100 triệu", authority: "CEO / Chủ DN",  need: "CRM cho team 20 người", timeline: "Tháng này",
    pain: "Quản lý khách hàng thủ công, sót follow-up mỗi ngày",
    objection: "Đang so sánh 2–3 giải pháp, cần demo cụ thể",
    script: "Chào anh Đức! Em là [Tên] từ Sava AI. Em thấy anh vừa tìm hiểu về giải pháp CRM — với doanh nghiệp 20 người, vấn đề sót follow-up thường thiệt hại khoảng 15–20% doanh thu. Anh có 15 phút để em show cụ thể cách mình xử lý được không ạ?" },
  { id: "l4", name: "Phạm Thị Thu",    phone: "0944 567 890", source: "Chatbot",      score: 85, tag: "hot",
    budget: "20–50 triệu", authority: "Giám đốc Kinh doanh", need: "Quản lý lead cho team sales 10 người", timeline: "2 tuần tới",
    pain: "Leads đổ về nhiều nhưng team không xử lý kịp",
    objection: "Đang dùng HubSpot nhưng thấy đắt",
    script: "Chào chị Thu! Em biết chị đang tìm giải pháp thay thế HubSpot với chi phí tốt hơn. Sava AI đang có gói phù hợp đúng pain point đó — em có thể demo so sánh trực tiếp trong 20 phút không ạ chị?" },
  { id: "l5", name: "Hoàng Minh Khoa", phone: "0955 678 901", source: "Zalo OA",      score: 80, tag: "warm",
    budget: "10–30 triệu", authority: "Trưởng phòng Sales", need: "Tự động hóa gửi báo cáo KPI", timeline: "Quý này",
    pain: "Mỗi tuần mất 3 tiếng tổng hợp số liệu thủ công",
    objection: "Cần trình ban lãnh đạo phê duyệt trước",
    script: "Chào anh Khoa! Liên quan đến việc tự động hóa báo cáo KPI — em có case study khách hàng tương tự vừa tiết kiệm 3h/tuần và trình cho sếp thấy số liệu real-time. Anh tiện xem qua 5 phút không ạ?" },
  { id: "l2", name: "Trần Thị Minh",   phone: "0912 345 678", source: "Google Form",  score: 65, tag: "warm",
    budget: "Chưa xác định", authority: "Trưởng phòng Marketing", need: "Tool tự động hóa content", timeline: "Quý tới",
    pain: "Team content làm thủ công, tốn nhiều giờ",
    objection: "Ngân sách chưa được phê duyệt",
    script: "Chào chị Minh! Về nhu cầu tool content — em gửi chị bản so sánh chi phí làm thủ công vs tự động hóa, có số liệu cụ thể để chị dễ trình phê duyệt ngân sách. Chị tiện nhận qua email hay Zalo ạ?" },
  { id: "l3", name: "Lê Văn Hùng",     phone: "0933 456 789", source: "Facebook Ads", score: 42, tag: "cold",
    budget: "Dưới 10 triệu", authority: "Nhân viên",  need: "Tìm hiểu thông tin chung", timeline: "Không xác định",
    pain: "Chưa có pain point rõ ràng",
    objection: "Không có thẩm quyền quyết định",
    script: "Chào anh Hùng! Em gửi anh tài liệu giới thiệu về Sava AI để tham khảo trước. Khi nào anh và team có nhu cầu cụ thể hơn, mình kết nối lại nhé! Em để lại số anh có thể liên hệ bất cứ lúc nào." },
  { id: "l6", name: "Võ Thị Lan",      phone: "0966 789 012", source: "Google Form",  score: 38, tag: "cold",
    budget: "Chưa rõ", authority: "Thực tập sinh",  need: "Nghiên cứu thị trường", timeline: "Không xác định",
    pain: "Chỉ thu thập thông tin cho báo cáo",
    objection: "Không phải người ra quyết định",
    script: "Chào bạn Lan! Em gửi bạn bộ tài liệu white-paper về xu hướng tự động hóa SME Việt Nam để hỗ trợ nghiên cứu. Nếu cần thêm số liệu hoặc phỏng vấn chuyên gia, Sava AI sẵn sàng hỗ trợ bạn!" },
];

// ── Lead Dashboard Component ──────────────────────────────────────────────────

function LeadDashboard({ onCRMPush }: { onCRMPush: () => void }) {
  const [expandedLead, setExpandedLead] = useState<string | null>(null);
  const [pushedCRM, setPushedCRM] = useState<Set<string>>(new Set());
  const [copiedScript, setCopiedScript] = useState<string | null>(null);

  const TAG_CONFIG = {
    hot:  { label: "🔥 HOT",   bg: "bg-red-500/15",    text: "text-red-400",    border: "border-red-500/20"    },
    warm: { label: "🌡️ WARM", bg: "bg-amber-500/15",  text: "text-amber-400",  border: "border-amber-500/20"  },
    cold: { label: "❄️ COLD",  bg: "bg-blue-500/15",   text: "text-blue-400",   border: "border-blue-500/20"   },
  };

  const handleCopyScript = (lead: Lead) => {
    navigator.clipboard.writeText(lead.script).catch(() => {});
    setCopiedScript(lead.id);
    setTimeout(() => setCopiedScript(null), 2000);
  };

  const handlePushCRM = (leadId: string) => {
    setPushedCRM((p) => { const s = new Set(p); s.add(leadId); return s; });
    if (MOCK_LEADS.filter((l) => l.tag === "hot").every((l) => [...pushedCRM, leadId].includes(l.id))) {
      onCRMPush();
    }
  };

  return (
    <div className="mt-3 space-y-2">
      <p className="text-[10px] text-white/40 uppercase tracking-widest mb-2">Dashboard Lead — {MOCK_LEADS.length} khách hàng</p>
      {MOCK_LEADS.map((lead) => {
        const tagCfg = TAG_CONFIG[lead.tag];
        const isExpanded = expandedLead === lead.id;
        return (
          <div key={lead.id} className="bg-[#0f1117] border border-[#ffffff07] rounded-xl overflow-hidden">
            <div
              className="flex items-center gap-2.5 px-3 py-2.5 cursor-pointer hover:bg-white/5 transition-colors"
              onClick={() => setExpandedLead(isExpanded ? null : lead.id)}
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-[10px] font-bold text-white flex-none">
                {lead.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-semibold text-white truncate">{lead.name}</p>
                <p className="text-[9px] text-[#4b5563]">{lead.source} · {lead.authority}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-none">
                <span className="text-[12px] font-bold text-emerald-400">{lead.score}</span>
                <span className={`text-[8px] px-1.5 py-0.5 rounded-full border font-semibold ${tagCfg.bg} ${tagCfg.text} ${tagCfg.border}`}>
                  {tagCfg.label}
                </span>
              </div>
              <span className="text-[#4b5563] text-[10px]">{isExpanded ? "▴" : "▾"}</span>
            </div>

            <AnimatePresence>
              {isExpanded && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden">
                  <div className="px-3 pb-3 border-t border-[#ffffff07] space-y-2 pt-2">
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { label: "Ngân sách",    value: lead.budget    },
                        { label: "Tiến độ",      value: lead.timeline  },
                        { label: "Nhu cầu",      value: lead.need      },
                        { label: "Thẩm quyền",   value: lead.authority },
                      ].map((row) => (
                        <div key={row.label} className="bg-[#13151f] rounded-lg px-2.5 py-1.5">
                          <p className="text-[8px] text-[#4b5563] uppercase tracking-wide">{row.label}</p>
                          <p className="text-[10px] text-white mt-0.5 leading-snug">{row.value}</p>
                        </div>
                      ))}
                    </div>
                    <div className="bg-[#13151f] rounded-lg px-2.5 py-2">
                      <p className="text-[8px] text-amber-400 uppercase tracking-wide mb-0.5">Nỗi đau (Pain Point)</p>
                      <p className="text-[10px] text-[#d1d5db]">{lead.pain}</p>
                    </div>
                    <div className="bg-[#13151f] rounded-lg px-2.5 py-2">
                      <p className="text-[8px] text-red-400 uppercase tracking-wide mb-0.5">Sự do dự (Objection)</p>
                      <p className="text-[10px] text-[#d1d5db]">{lead.objection}</p>
                    </div>
                    <div className="bg-violet-500/5 border border-violet-500/10 rounded-lg px-2.5 py-2">
                      <p className="text-[8px] text-violet-400 uppercase tracking-wide mb-1">✨ Kịch bản AI soạn sẵn</p>
                      <p className="text-[10px] text-[#9ca3af] leading-relaxed italic">"{lead.script}"</p>
                    </div>
                    {/* Action buttons */}
                    <div className="flex gap-1.5 pt-0.5">
                      <button
                        onClick={() => handlePushCRM(lead.id)}
                        disabled={pushedCRM.has(lead.id)}
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-60 disabled:cursor-default rounded-lg text-[10px] font-semibold text-white transition-colors flex-1 justify-center"
                      >
                        {pushedCRM.has(lead.id)
                          ? <><CheckCircle2 size={10} /> Đã push CRM</>
                          : <><Database size={10} /> Bắn vào CRM</>}
                      </button>
                      <a
                        href={`tel:${lead.phone.replace(/\s/g, "")}`}
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600/20 border border-emerald-500/20 rounded-lg text-[10px] text-emerald-400 hover:bg-emerald-600/30 transition-colors flex-none"
                      >
                        <Phone size={10} /> Gọi
                      </a>
                      <button
                        onClick={() => handleCopyScript(lead)}
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-600/15 border border-blue-500/20 rounded-lg text-[10px] text-blue-400 hover:bg-blue-600/25 transition-colors flex-none"
                      >
                        {copiedScript === lead.id
                          ? <><CheckCircle2 size={10} /> Đã copy!</>
                          : <><MessageCircle size={10} /> Mở Zalo</>}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

// ── State 3: Running — Sales Lead (w13) ───────────────────────────────────────

function WorkflowRunningSales({ workflow, onBack }: { workflow: WorkflowData; onBack: () => void }) {
  const bottomRef = useRef<HTMLDivElement>(null);

  const [milestones, setMilestones] = useState<{ label: string; sub: string; status: MilestoneStatus }[]>([
    { label: "Nạp & Phân tích dữ liệu Lead",  sub: "6 khách hàng từ Excel / Form",      status: "running" },
    { label: "AI Chấm điểm BANT",             sub: "Ngân sách · Thẩm quyền · Nhu cầu", status: "pending" },
    { label: "Soạn kịch bản & Phân loại",     sub: "Hot · Warm · Cold",                 status: "pending" },
  ]);

  const [messages, setMessages] = useState<AgentMsg[]>([]);
  const [showTyping, setShowTyping] = useState(false);
  const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>([]);
  const [aiTyping, setAiTyping] = useState(false);
  const isCompleted = milestones.every((m) => m.status === "done");

  const handleChatSend = (text: string) => {
    setChatMsgs((p) => [...p, { id: Date.now().toString(), role: "user", content: text }]);
    setAiTyping(true);
    setTimeout(() => {
      setAiTyping(false);
      setChatMsgs((p) => [...p, { id: (Date.now() + 1).toString(), role: "ai", content: getAIResponseSales(text) }]);
    }, 1400);
  };

  const handleAllCRMPushed = () => {
    setMessages((p) => [...p, { id: "m_crm", bot: "crm", gradient: "from-violet-500 to-purple-600",
      content: "✅ Tất cả Hot lead đã được push vào CRM thành công! Ghi chú phân tích BANT và kịch bản AI đã đính kèm đầy đủ. Sales rep nhận được thông báo tự động." }]);
  };

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, showTyping, chatMsgs, aiTyping]);

  useEffect(() => {
    const ts: ReturnType<typeof setTimeout>[] = [];
    ts.push(setTimeout(() => setShowTyping(true), 700));
    ts.push(setTimeout(() => {
      setShowTyping(false);
      setMessages([{ id: "m1", bot: "intake", gradient: "from-blue-500 to-cyan-600",
        content: "Sếp ơi, em đã nạp thành công 6 leads từ file dữ liệu. Bắt đầu đọc thông tin và chấm điểm BANT cho từng khách hàng ngay nhé!" }]);
    }, 1600));
    ts.push(setTimeout(() => {
      setMilestones((p) => p.map((m, i) => ({ ...m, status: (i === 0 ? "done" : i === 1 ? "running" : "pending") as MilestoneStatus })));
    }, 2400));
    ts.push(setTimeout(() => setShowTyping(true), 3800));
    ts.push(setTimeout(() => {
      setShowTyping(false);
      setMilestones((p) => p.map((m, i) => ({ ...m, status: (i <= 1 ? "done" : "running") as MilestoneStatus })));
      setMessages((p) => [...p, { id: "m2", bot: "scorer", gradient: "from-amber-500 to-orange-500",
        content: "Chấm điểm BANT hoàn tất! Em phát hiện 2 Hot lead cần gọi ngay hôm nay, 2 Warm lead cần nurture, và 2 Cold lead cần send tài liệu trước. Kịch bản cá nhân hóa đã soạn sẵn cho từng người." ,
        showActions: true, actionState: "idle" }]);
    }, 5200));
    ts.push(setTimeout(() => {
      setMilestones((p) => p.map((m) => ({ ...m, status: "done" as MilestoneStatus })));
    }, 6000));
    return () => ts.forEach(clearTimeout);
  }, []);

  const BOT_NAMES_SALES: Record<string, string> = {
    intake: "Data Intake Bot", scorer: "BANT Scorer Bot", crm: "CRM Sync Bot", system: "Hệ thống",
  };

  return (
    <motion.div key="running-sales" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }} className="flex h-full">
      {/* Left: milestone stepper */}
      <div className="w-56 flex-none bg-[#13151f] border-r border-[#ffffff08] flex flex-col">
        <div className="px-4 py-4 border-b border-[#ffffff08]">
          <button onClick={onBack} className="flex items-center gap-1 text-[10px] text-[#6b7280] hover:text-white transition-colors mb-3">
            <ChevronLeft size={12} /> Quy trình mẫu
          </button>
          <div className="flex items-center gap-2 mb-0.5">
            <motion.div animate={{ scale: [1, 1.4, 1] }} transition={{ duration: 1.6, repeat: Infinity }}
              className="w-2 h-2 rounded-full bg-emerald-400" />
            <p className="text-[11px] font-semibold text-white">Đang chạy</p>
          </div>
          <p className="text-[10px] text-[#6b7280] leading-snug line-clamp-2">{workflow.title}</p>
        </div>
        <div className="flex-1 px-4 py-5">
          {milestones.map((m, i) => (
            <div key={i} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="flex-none mt-0.5">
                  {m.status === "done"    && <CheckCircle2 size={16} className="text-emerald-400" />}
                  {m.status === "running" && <Loader2      size={16} className="text-violet-400 animate-spin" />}
                  {m.status === "pending" && <Circle       size={16} className="text-[#2d3748]" />}
                </div>
                {i < milestones.length - 1 && (
                  <div className={`w-px my-1.5 transition-colors duration-700 ${m.status === "done" ? "bg-emerald-400/30" : "bg-[#ffffff08]"}`} style={{ minHeight: 28 }} />
                )}
              </div>
              <div className="pb-5 min-w-0">
                <p className={`text-[11px] font-medium leading-snug transition-colors ${
                  m.status === "done" ? "text-[#6b7280]" : m.status === "running" ? "text-white" : "text-[#374151]"
                }`}>{m.label}</p>
                <p className="text-[9px] text-[#374151] mt-0.5">{m.sub}</p>
                {m.status === "running" && (
                  <div className="flex gap-1 mt-1.5">
                    {[0, 1, 2].map((d) => (
                      <motion.div key={d} animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1.2, repeat: Infinity, delay: d * 0.2 }}
                        className="w-1 h-1 rounded-full bg-violet-400" />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right: agent feed */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-none flex items-center justify-between px-6 py-3.5 border-b border-[#ffffff08]">
          <div>
            <p className="text-[13px] font-semibold text-white">Live Agent Feed</p>
            <p className="text-[10px] text-[#6b7280]">Cập nhật theo thời gian thực</p>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-emerald-400 font-medium">
            <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ duration: 1.8, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            7 agent đang hoạt động
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div key={msg.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }} className="flex gap-3 items-start">
                <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${msg.gradient} flex items-center justify-center flex-none shadow-lg`}>
                  <Bot size={14} className="text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-[#6b7280] mb-1.5">
                    {BOT_NAMES_SALES[msg.bot] ?? msg.bot}
                    <span className="ml-2 text-[#2d3748]">Vừa xong</span>
                  </p>
                  <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                    <p className="text-[12px] text-[#d1d5db] leading-relaxed">{msg.content}</p>
                    {msg.showActions && msg.actionState === "idle" && (
                      <>
                        <LeadDashboard onCRMPush={handleAllCRMPushed} />
                        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[#ffffff08]">
                          <span className="text-[10px] text-[#4b5563]">Bấm vào từng khách để xem script và thực hiện hành động</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}

            {showTyping && (
              <motion.div key="typing" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="flex gap-3 items-start">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center flex-none">
                  <Bot size={14} className="text-white" />
                </div>
                <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex gap-1 items-center h-4">
                    {[0, 1, 2].map((d) => (
                      <motion.div key={d} animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 0.8, repeat: Infinity, delay: d * 0.15 }}
                        className="w-1.5 h-1.5 rounded-full bg-[#4b5563]" />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {isCompleted && (
            <>
              <CompletionDivider />
              <AIGreeting />
              {chatMsgs.map((m) => (
                <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }} className="flex gap-3 items-start">
                  {m.role === "ai" ? (
                    <>
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none shadow-lg">
                        <Sparkles size={14} className="text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] text-[#6b7280] mb-1.5">LumiAI</p>
                        <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                          <p className="text-[12px] text-[#d1d5db] leading-relaxed">{m.content}</p>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-end w-full">
                      <div className="max-w-[72%] bg-[#2a2040] border border-violet-500/10 rounded-2xl rounded-br-sm px-4 py-2.5">
                        <p className="text-[12px] text-white leading-relaxed">{m.content}</p>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
              {aiTyping && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 items-start">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none">
                    <Sparkles size={14} className="text-white" />
                  </div>
                  <div className="bg-[#1a1d2e] border border-[#ffffff08] rounded-2xl rounded-tl-sm px-4 py-3">
                    <div className="flex gap-1 items-center h-4">
                      {[0, 1, 2].map((d) => (
                        <motion.div key={d} animate={{ y: [0, -4, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: d * 0.15 }}
                          className="w-1.5 h-1.5 rounded-full bg-[#4b5563]" />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </>
          )}
          <div ref={bottomRef} />
        </div>
        {isCompleted && <ChatInputBar ctx="sales" onSend={handleChatSend} />}
      </div>
    </motion.div>
  );
}

// ── Main export ────────────────────────────────────────────────────────────────

type AppState = "discovery" | "config" | "running";

export function WorkflowPage() {
  const [appState, setAppState] = useState<AppState>("discovery");
  const [selected, setSelected] = useState<WorkflowData | null>(null);

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0f1117] overflow-hidden">
      <AnimatePresence mode="wait">
        {appState === "discovery" && (
          <WorkflowDiscovery
            key="discovery"
            onSelect={(w) => { setSelected(w); setAppState("config"); }}
          />
        )}
        {appState === "config" && selected && (
          <WorkflowConfig
            key="config"
            workflow={selected}
            onBack={() => setAppState("discovery")}
            onActivate={() => setAppState("running")}
          />
        )}
        {appState === "running" && selected && (
          selected.id === "w10"
            ? <WorkflowRunningHR       key="running-hr"    workflow={selected} onBack={() => { setAppState("discovery"); setSelected(null); }} />
            : selected.id === "w11"
            ? <WorkflowRunningCV       key="running-cv"    workflow={selected} onBack={() => { setAppState("discovery"); setSelected(null); }} />
            : selected.id === "w12"
            ? <WorkflowRunningMarketing key="running-mktg" workflow={selected} onBack={() => { setAppState("discovery"); setSelected(null); }} />
            : selected.id === "w13"
            ? <WorkflowRunningSales    key="running-sales" workflow={selected} onBack={() => { setAppState("discovery"); setSelected(null); }} />
            : <WorkflowRunning         key="running"       workflow={selected} onBack={() => { setAppState("discovery"); setSelected(null); }} />
        )}
      </AnimatePresence>
    </div>
  );
}
