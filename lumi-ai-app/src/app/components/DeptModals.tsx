import { useState, useRef, useEffect } from "react";
import {
  X, ChevronRight, ArrowRight, CreditCard, Building2,
  Code2, Megaphone, Users, Palette, LayoutGrid,
  Check, Zap,
  User, Settings, RefreshCw, LogOut,
} from "lucide-react";

// ────────────────────────────────────────────────────────────────────────────
// Shared overlay wrapper
// ────────────────────────────────────────────────────────────────────────────

function Overlay({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="relative w-full" style={{ maxWidth: 520 }}>
        <button onClick={onClose} className="absolute -top-2 -right-2 w-8 h-8 flex items-center justify-center rounded-full bg-[#1e2235] border border-[#ffffff0f] text-[#6b7280] hover:text-white z-10 transition-colors">
          <X size={14} />
        </button>
        {children}
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// 1. DepartmentBenefitsModal — Free & Solo users
// ────────────────────────────────────────────────────────────────────────────

const SLIDES = [
  {
    img: "https://images.unsplash.com/photo-1633114128814-11fac33f707b?w=800&q=80",
    tag: "Vấn đề bạn đang gặp mỗi ngày",
    tagColor: "text-amber-400",
    title: "Tài liệu team đang nằm ở 5 chỗ — AI chỉ thấy được 1",
    body: "Drive, Notion, email, chat nhóm, máy tính cá nhân... Mỗi lần cần thứ gì lại mất 15 phút đi tìm. Department gom tất cả về một chỗ — để AI đọc, hiểu và trả lời thay bạn trong vài giây.",
  },
  {
    img: "https://images.unsplash.com/photo-1758873269276-9518d0cb4a0b?w=800&q=80",
    tag: "AI biết team bạn — không phải AI chung chung",
    tagColor: "text-violet-400",
    title: "Như có thêm một đồng đội đã được onboard từ ngày đầu",
    body: "LumiAI trong Department không trả lời dựa trên internet — nó hiểu workflow, sản phẩm và cách team bạn vận hành, từ chính tài liệu bạn upload. Càng dùng, AI càng hiểu bạn hơn.",
  },
  {
    img: "https://images.unsplash.com/photo-1758873268998-2f77c2d38862?w=800&q=80",
    tag: "Bắt đầu ngay hôm nay",
    tagColor: "text-emerald-400",
    title: "Mỗi tuần không có Department là một tuần team chậm hơn cần thiết",
    body: "14 ngày dùng thử hoàn toàn miễn phí, không cần thẻ. Nếu sau 2 tuần bạn không thấy khác biệt, huỷ trong 30 giây — chúng tôi không hỏi lý do.",
  },
];

export function DepartmentBenefitsModal({ planName, onClose, onPricing }: { planName: string; onClose: () => void; onPricing: () => void }) {
  const [slide, setSlide] = useState(0);
  const s = SLIDES[slide];

  return (
    <Overlay onClose={onClose}>
      <div className="bg-[#0f1117] border border-[#ffffff0f] rounded-2xl overflow-hidden shadow-2xl">

        {/* Image area with fade */}
        <div className="relative h-44 overflow-hidden">
          <img
            src={s.img}
            alt=""
            className="w-full h-full object-cover transition-all duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f1117] via-[#0f1117]/30 to-transparent" />
          {/* Plan-can't-create notice — clear amber chip */}
          <div className="absolute top-3 left-4 flex items-center gap-1.5 bg-amber-500/20 border border-amber-500/30 backdrop-blur-sm rounded-full px-3 py-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-none" />
            <span className="text-[10px] font-semibold text-amber-300">
              Gói <span className="font-bold">{planName}</span> chưa hỗ trợ tạo phòng ban
            </span>
          </div>
        </div>

        {/* Slide content */}
        <div className="px-6 pt-3 pb-4">
          <p className={`text-[10px] font-semibold uppercase tracking-wider mb-2 ${s.tagColor}`}>{s.tag}</p>
          <h2 className="text-[17px] font-bold text-white leading-snug mb-2.5">{s.title}</h2>
          <p className="text-[12px] text-[#9ca3af] leading-relaxed">{s.body}</p>
        </div>

        {/* Dots + next */}
        <div className="flex items-center justify-between px-6 pb-4">
          <div className="flex items-center gap-1.5">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                onClick={() => setSlide(i)}
                className={`rounded-full transition-all duration-300 ${i === slide ? "w-5 h-2 bg-violet-500" : "w-2 h-2 bg-[#374151] hover:bg-[#4b5563]"}`}
              />
            ))}
          </div>
          {slide < SLIDES.length - 1 && (
            <button
              onClick={() => setSlide(slide + 1)}
              className="flex items-center gap-1.5 text-[11px] text-[#6b7280] hover:text-white transition-colors"
            >
              Tiếp theo <ChevronRight size={13} />
            </button>
          )}
        </div>

        {/* CTA */}
        <div className="px-6 pb-6 space-y-2">
          <button
            onClick={() => { onClose(); onPricing(); }}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-[13px] font-semibold transition-all shadow-lg shadow-violet-900/30"
          >
            <Zap size={14} /> Nhận ưu đãi ngay
          </button>
          <p className="text-center text-[10px] text-[#4b5563]">
            Nâng cấp lên Team · Dùng thử 14 ngày miễn phí · Huỷ bất cứ lúc nào
          </p>
          <button onClick={onClose} className="w-full text-center text-[11px] text-[#374151] hover:text-[#6b7280] transition-colors py-0.5">
            Để sau, mình vẫn muốn tìm file thủ công
          </button>
        </div>
      </div>
    </Overlay>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// 2. DepartmentLimitModal — Team users who already have 1 dept
// ────────────────────────────────────────────────────────────────────────────

export function DepartmentLimitModal({ onClose }: { onClose: () => void }) {
  return (
    <Overlay onClose={onClose}>
      <div className="bg-[#13151f] border border-[#ffffff0f] rounded-2xl overflow-hidden shadow-2xl">
        <div className="px-6 pt-6 pb-5">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-4">
            <Building2 size={22} className="text-amber-400" />
          </div>
          <h2 className="text-[18px] font-bold text-white mb-1">Bạn đã dùng hết slot phòng ban</h2>
          <p className="text-[12px] text-[#6b7280] mb-4">Gói Team hiện tại cho phép tối đa <span className="text-white font-medium">1 phòng ban</span>.</p>

          {/* Value prop */}
          <div className="bg-[#1a1d2e] rounded-xl p-4 mb-4 border border-[#ffffff08]">
            <p className="text-[12px] text-[#9ca3af] leading-relaxed">
              Nếu công việc đang mở rộng — nhiều team hơn, nhiều luồng tài liệu hơn — thêm Department là cách tách bạch nhanh nhất mà không cần tạo workspace mới.
            </p>
            <div className="mt-3 space-y-2">
              {[
                "AI riêng biệt, context riêng biệt cho mỗi team",
                "Phân quyền tài liệu độc lập giữa các phòng ban",
                "Quản lý thành viên tách bạch, không chồng chéo",
              ].map((item) => (
                <div key={item} className="flex items-start gap-2">
                  <Check size={11} className="text-emerald-400 flex-none mt-0.5" />
                  <p className="text-[11px] text-[#9ca3af]">{item}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing hint */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-violet-500/8 border border-violet-500/15 mb-5">
            <CreditCard size={12} className="text-violet-400 flex-none" />
            <p className="text-[11px] text-[#9ca3af]">Thêm phòng ban chỉ từ <span className="text-white font-semibold">$50/tháng</span> — mỗi Department đi kèm AI riêng và kho tài liệu tách biệt.</p>
          </div>

          <button className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-[13px] font-semibold transition-all shadow-lg shadow-violet-900/30">
            Mua thêm Department <ArrowRight size={14} />
          </button>
          <button onClick={onClose} className="w-full text-center text-[11px] text-[#4b5563] hover:text-[#6b7280] transition-colors py-2 mt-1">
            Để sau
          </button>
        </div>
      </div>
    </Overlay>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// 3. CreateDepartmentModal — Team users without a department (3-step form)
// ────────────────────────────────────────────────────────────────────────────

const DEPT_TYPES = [
  { id: "tech", icon: <Code2 size={16} />, label: "Kỹ thuật", sub: "Tài liệu kỹ thuật, code review, gỡ lỗi" },
  { id: "mkt", icon: <Megaphone size={16} />, label: "Marketing", sub: "Nội dung, chiến dịch, phân tích thị trường" },
  { id: "hr", icon: <Users size={16} />, label: "Nhân sự", sub: "Tuyển dụng, hội nhập, chính sách nhân sự" },
  { id: "design", icon: <Palette size={16} />, label: "Thiết kế", sub: "Brief, moodboard, hệ thống thiết kế" },
  { id: "other", icon: <LayoutGrid size={16} />, label: "Khác", sub: "Tuỳ biến cho mục đích riêng" },
];

function slugify(s: string) {
  return s.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") || "ten-phong-ban-xxxx";
}

export function CreateDepartmentModal({ onClose, onCreated }: { onClose: () => void; onCreated?: () => void }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [type, setType] = useState("");
  const [members, setMembers] = useState<string[]>([]);
  const [memberInput, setMemberInput] = useState("");

  const canNext1 = name.trim().length >= 3 && type !== "";

  const handleCreate = () => {
    onCreated?.();
    onClose();
  };

  // Step progress bar
  const Progress = () => (
    <div className="flex items-center gap-1 mb-4">
      {[1, 2, 3].map((s) => (
        <div key={s} className={`h-1 flex-1 rounded-full transition-colors ${s <= step ? "bg-violet-500" : "bg-[#1e2235]"}`} />
      ))}
    </div>
  );

  return (
    <Overlay onClose={onClose}>
      <div className="bg-[#0f1117] border border-[#ffffff0f] rounded-2xl overflow-hidden shadow-2xl">
        <div className="px-6 pt-6 pb-5">
          <Progress />
          <p className="text-[10px] text-[#6b7280] mb-3">Bước {step} trên 3 · {["Tên & loại", "Thêm thành viên", "Xác nhận"][step - 1]}</p>

          {/* ── Step 1 ── */}
          {step === 1 && (
            <>
              <h2 className="text-[20px] font-bold text-white mb-1">Đặt tên & chọn loại phòng ban</h2>
              <p className="text-[12px] text-[#6b7280] mb-5">Lumi sẽ dựa vào tên và loại để gợi ý cách trò chuyện phù hợp.</p>

              {/* Name input */}
              <div className="mb-4">
                <label className="block text-[12px] font-medium text-white mb-2">Tên phòng ban</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, 50))}
                  placeholder="Ví dụ: Marketing, Sản phẩm, Chăm sóc khách hàng"
                  className="w-full bg-[#13151f] border border-violet-500/40 focus:border-violet-500 rounded-xl px-4 py-2.5 text-[13px] text-white placeholder:text-[#374151] outline-none transition-colors"
                />
                <p className="text-[10px] text-[#4b5563] mt-1.5">Từ 3 đến 50 ký tự. Có thể đổi sau khi tạo. ({name.length}/50)</p>
              </div>

              {/* Type grid */}
              <div className="mb-4">
                <label className="block text-[12px] font-medium text-white mb-2">Loại phòng ban</label>
                <div className="grid grid-cols-2 gap-2">
                  {DEPT_TYPES.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setType(t.id)}
                      className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all ${
                        type === t.id
                          ? "border-violet-500 bg-violet-500/10"
                          : "border-[#ffffff0a] bg-[#13151f] hover:border-[#ffffff14] hover:bg-[#1a1d2e]"
                      } ${t.id === "other" ? "col-span-2" : ""}`}
                    >
                      <span className={`flex-none mt-0.5 ${type === t.id ? "text-violet-400" : "text-[#6b7280]"}`}>{t.icon}</span>
                      <div>
                        <p className={`text-[12px] font-semibold ${type === t.id ? "text-white" : "text-[#d1d5db]"}`}>{t.label}</p>
                        <p className="text-[10px] text-[#6b7280] mt-0.5">{t.sub}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* URL preview */}
              <div className="mb-5">
                <label className="block text-[12px] font-medium text-white mb-1">Đường dẫn phòng ban</label>
                <p className="text-[10px] text-[#4b5563] mb-2">Tự tạo từ tên. Đổi được trong Cài đặt sau khi tạo.</p>
                <div className="w-full bg-[#0a0b10] border border-[#ffffff08] rounded-xl px-4 py-2.5 text-[12px] text-[#4b5563] font-mono">
                  {slugify(name) || "ten-phong-ban-xxxx"}
                </div>
              </div>

              <button
                disabled={!canNext1}
                onClick={() => setStep(2)}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:cursor-not-allowed text-white text-[13px] font-semibold transition-colors"
              >
                Tiếp tục <ChevronRight size={14} />
              </button>
            </>
          )}

          {/* ── Step 2 ── */}
          {step === 2 && (
            <>
              <h2 className="text-[20px] font-bold text-white mb-1">Thêm thành viên</h2>
              <p className="text-[12px] text-[#6b7280] mb-5">Mời đồng nghiệp vào phòng ban. Có thể thêm sau trong Settings.</p>
              <div className="mb-4">
                <div className="flex gap-2">
                  <input
                    value={memberInput}
                    onChange={(e) => setMemberInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && memberInput.trim()) {
                        setMembers((prev) => [...prev, memberInput.trim()]);
                        setMemberInput("");
                      }
                    }}
                    placeholder="Email hoặc tên thành viên, Enter để thêm"
                    className="flex-1 bg-[#13151f] border border-[#ffffff0f] focus:border-violet-500/40 rounded-xl px-4 py-2.5 text-[13px] text-white placeholder:text-[#374151] outline-none transition-colors"
                  />
                </div>
                {members.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {members.map((m) => (
                      <span key={m} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/15 border border-violet-500/20 text-[11px] text-violet-300">
                        {m}
                        <button onClick={() => setMembers((prev) => prev.filter((x) => x !== m))} className="text-violet-400 hover:text-white">
                          <X size={10} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button onClick={() => setStep(1)} className="flex-1 py-3 rounded-xl bg-[#1e2235] text-[13px] text-[#9ca3af] hover:text-white transition-colors">Quay lại</button>
                <button onClick={() => setStep(3)} className="flex-1 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-[13px] font-semibold transition-colors flex items-center justify-center gap-2">
                  Tiếp tục <ChevronRight size={14} />
                </button>
              </div>
            </>
          )}

          {/* ── Step 3 ── */}
          {step === 3 && (
            <>
              <h2 className="text-[20px] font-bold text-white mb-1">Xác nhận & tạo</h2>
              <p className="text-[12px] text-[#6b7280] mb-5">Kiểm tra lại thông tin trước khi tạo phòng ban.</p>
              <div className="bg-[#13151f] border border-[#ffffff08] rounded-xl p-4 mb-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#6b7280]">Tên phòng ban</span>
                  <span className="text-[12px] font-medium text-white">{name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#6b7280]">Loại</span>
                  <span className="text-[12px] font-medium text-white">{DEPT_TYPES.find((t) => t.id === type)?.label}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#6b7280]">Thành viên</span>
                  <span className="text-[12px] font-medium text-white">{members.length > 0 ? `${members.length} người` : "Chỉ bạn"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#6b7280]">Đường dẫn</span>
                  <span className="text-[11px] font-mono text-[#9ca3af]">{slugify(name)}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setStep(2)} className="flex-1 py-3 rounded-xl bg-[#1e2235] text-[13px] text-[#9ca3af] hover:text-white transition-colors">Quay lại</button>
                <button onClick={handleCreate} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-[13px] font-semibold transition-all flex items-center justify-center gap-2 shadow-lg shadow-violet-900/30">
                  <Check size={14} /> Tạo phòng ban
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </Overlay>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// 4. SwitchAccountModal
// ────────────────────────────────────────────────────────────────────────────

export type AccountType = "free" | "solo" | "team-no-dept" | "team-with-dept" | "sava-meta";

export interface Account {
  id: string;
  type: AccountType;
  name: string;
  email: string;
  plan: string;
  planColor: string;
}

export const ACCOUNTS: Account[] = [
  { id: "a1", type: "free", name: "Quang (Free)", email: "quang.free@gmail.com", plan: "Free", planColor: "bg-[#374151] text-[#9ca3af]" },
  { id: "a2", type: "solo", name: "Quang (Solo)", email: "quang.solo@gmail.com", plan: "Solo", planColor: "bg-blue-500/20 text-blue-400" },
  { id: "a3", type: "team-no-dept", name: "Quang (Team+)", email: "quang.team@company.vn", plan: "Team", planColor: "bg-violet-500/20 text-violet-400" },
  { id: "a4", type: "team-with-dept", name: "Quang (Team)", email: "quang@lumi.vn", plan: "Team", planColor: "bg-violet-500/20 text-violet-400" },
  { id: "a5", type: "sava-meta", name: "Quang · Sava Meta", email: "quang@savameta.vn", plan: "Team via Sava Meta", planColor: "bg-teal-500/20 text-teal-400" },
];

const PLAN_FEATURES: Record<AccountType, string[]> = {
  free: ["Chat AI cơ bản", "5MB lưu trữ", "Không có Department"],
  solo: ["Chat AI nâng cao", "50MB lưu trữ", "Không có Department"],
  "team-no-dept": ["AI + Department AI", "500MB lưu trữ", "Chưa tạo Department"],
  "team-with-dept": ["AI + Department AI", "500MB lưu trữ", "1 Department (Design hub)"],
  "sava-meta": ["Gói Team qua Sava Meta", "Department + DepartmentAI", "500MB lưu trữ"],
};

export function SwitchAccountModal({ currentAccount, onSwitch, onClose }: { currentAccount: Account; onSwitch: (a: Account) => void; onClose: () => void }) {
  return (
    <Overlay onClose={onClose}>
      <div className="bg-[#13151f] border border-[#ffffff0f] rounded-2xl overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-[#ffffff08]">
          <h2 className="text-[15px] font-bold text-white">Đổi tài khoản</h2>
          <p className="text-[11px] text-[#6b7280] mt-0.5">Chọn tài khoản bạn muốn chuyển sang</p>
        </div>
        <div className="p-3 grid grid-cols-2 gap-2.5">
          {ACCOUNTS.map((a) => {
            const active = a.id === currentAccount.id;
            const features = PLAN_FEATURES[a.type];
            return (
              <button
                key={a.id}
                onClick={() => { onSwitch(a); onClose(); }}
                className={`relative flex flex-col items-start p-3.5 rounded-xl border text-left transition-all ${
                  active ? "border-violet-500 bg-violet-500/8" : "border-[#ffffff0a] bg-[#1a1d2e] hover:border-[#ffffff14] hover:bg-[#1e2235]"
                }`}
              >
                {active && (
                  <span className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-violet-500 flex items-center justify-center">
                    <Check size={9} className="text-white" />
                  </span>
                )}
                {/* Avatar */}
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-500 to-orange-400 flex items-center justify-center text-[11px] font-bold text-white mb-2">Q</div>
                <p className="text-[12px] font-semibold text-white truncate w-full pr-4">{a.name}</p>
                <p className="text-[10px] text-[#6b7280] truncate w-full mb-2">{a.email}</p>
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${a.planColor} mb-2`}>{a.plan}</span>
                <ul className="space-y-1">
                  {features.map((f) => (
                    <li key={f} className="flex items-start gap-1.5">
                      <Check size={9} className="text-emerald-400 flex-none mt-0.5" />
                      <span className="text-[10px] text-[#9ca3af]">{f}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>
        <div className="px-5 py-3 border-t border-[#ffffff08]">
          <button onClick={onClose} className="w-full text-center text-[11px] text-[#4b5563] hover:text-[#6b7280] transition-colors py-1">Đóng</button>
        </div>
      </div>
    </Overlay>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// 5. SavaMetaWelcomeModal — shown once when user activates a Sava Meta account
// ────────────────────────────────────────────────────────────────────────────

export function SavaMetaWelcomeModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="relative w-full bg-[#0f1117] border border-[#ffffff0f] rounded-2xl overflow-hidden shadow-2xl" style={{ maxWidth: 480 }}>
        <button onClick={onClose} className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center rounded-full bg-[#1e2235] border border-[#ffffff0f] text-[#6b7280] hover:text-white z-10 transition-colors">
          <X size={13} />
        </button>

        {/* Hero image */}
        <div className="relative h-48 overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1758520144658-c87be518b87e?w=800&q=80"
            alt="Sava Meta team celebration"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f1117] via-[#0f1117]/20 to-transparent" />
          {/* Org badge */}
          <div className="absolute bottom-4 left-5 flex items-center gap-2 bg-[#0f1117]/80 backdrop-blur-sm border border-teal-500/30 rounded-full px-3 py-1.5">
            <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse flex-none" />
            <span className="text-[11px] font-semibold text-teal-300">Sava Meta · Tài khoản tổ chức</span>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 pt-4 pb-6">
          <p className="text-[10px] font-semibold text-teal-400 uppercase tracking-widest mb-2">Tin vui cho bạn!</p>
          <h2 className="text-[20px] font-bold text-white leading-snug mb-3">
            Xịn rồi — tài khoản của bạn<br />đã được kích hoạt gói Team
          </h2>
          <p className="text-[12px] text-[#9ca3af] leading-relaxed mb-5">
            Vì bạn là thành viên của <span className="text-white font-medium">Sava Meta</span>, tổ chức của bạn đã đăng ký Lumi cho toàn bộ nhân viên. Bạn được dùng đầy đủ tính năng — Department riêng, DepartmentAI, phân quyền tài liệu và nhiều hơn nữa. Không mất thêm đồng nào từ phía bạn.
          </p>

          {/* Perks */}
          <div className="space-y-2.5 mb-6">
            {[
              { icon: "🏢", text: "Department riêng — AI được train từ tài liệu nội bộ của team bạn" },
              { icon: "🔐", text: "Phân quyền tài liệu — bạn quyết định ai xem gì, ai sửa gì" },
              { icon: "⚡", text: "DepartmentAI tự động xử lý yêu cầu cấp quyền, không cần can thiệp thủ công" },
            ].map((p) => (
              <div key={p.text} className="flex items-start gap-3 px-3 py-2.5 rounded-xl bg-[#13151f] border border-[#ffffff08]">
                <span className="text-[16px] flex-none">{p.icon}</span>
                <p className="text-[11px] text-[#9ca3af] leading-relaxed">{p.text}</p>
              </div>
            ))}
          </div>

          <button
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-[13px] font-semibold transition-all shadow-lg shadow-teal-900/30"
          >
            Trải nghiệm ngay →
          </button>
        </div>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// AccountMenu dropdown — shared between Department sidebar and AIChat sidebar
// ────────────────────────────────────────────────────────────────────────────

export function AccountMenu({ account, onSwitch, onClose }: { account: Account; onSwitch: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [onClose]);

  const items = [
    { icon: <User size={13} />, label: "Tài khoản", action: () => {} },
    { icon: <CreditCard size={13} />, label: "Thanh toán", action: () => {} },
    { icon: <Settings size={13} />, label: "Cài đặt", action: () => {} },
    { icon: <RefreshCw size={13} />, label: "Đổi tài khoản", action: () => { onSwitch(); onClose(); }, highlight: true },
    { icon: <LogOut size={13} />, label: "Đăng xuất", action: () => {}, danger: true },
  ] as const;

  return (
    <div ref={ref} className="absolute bottom-full left-0 mb-2 w-52 bg-[#1a1d2e] border border-[#ffffff0f] rounded-xl shadow-2xl z-50 overflow-hidden">
      <div className="px-3 py-3 border-b border-[#ffffff08]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-500 to-orange-400 flex items-center justify-center text-[11px] font-bold text-white flex-none">Q</div>
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-white truncate">{account.name}</p>
            <p className="text-[10px] text-[#6b7280] truncate">{account.email}</p>
          </div>
        </div>
        <span className={`mt-2 inline-block text-[9px] font-bold px-2 py-0.5 rounded-full ${account.planColor}`}>{account.plan}</span>
      </div>
      <div className="py-1">
        {items.map((item) => (
          <button
            key={item.label}
            onClick={item.action}
            className={`w-full flex items-center gap-2.5 px-3 py-2 text-[12px] transition-colors text-left ${
              "danger" in item && item.danger ? "text-red-400 hover:bg-red-500/10" :
              "highlight" in item && item.highlight ? "text-violet-400 hover:bg-violet-500/10" :
              "text-[#9ca3af] hover:text-white hover:bg-white/5"
            }`}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
