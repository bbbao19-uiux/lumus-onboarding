import { useState } from "react";
import { Check, X, ArrowLeft, Sparkles, Zap } from "lucide-react";
import type { Account, AccountType } from "./DeptModals";

// ── Plan definitions ──────────────────────────────────────────────────────────

interface Plan {
  id: string;
  name: string;
  price: number;
  annualPrice: number;
  tagline: string;
  features: string[];
  notIncluded: string[];
  highlight?: boolean;
  accentClass: string;
}

const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    annualPrice: 0,
    tagline: "Khởi đầu không mất gì, không cần thẻ",
    accentClass: "border-[#ffffff0a]",
    features: [
      "Chat cơ bản với LumiAI",
      "10 cuộc hội thoại / ngày",
      "Lưu trữ 5MB",
    ],
    notIncluded: [
      "Upload & tóm tắt tài liệu",
      "Department & DepartmentAI",
      "Cộng tác nhóm",
    ],
  },
  {
    id: "solo",
    name: "Solo",
    price: 5,
    annualPrice: 4,
    tagline: "Dành cho cá nhân làm việc nghiêm túc",
    accentClass: "border-blue-500/20",
    features: [
      "Chat nâng cao với LumiAI",
      "Không giới hạn hội thoại",
      "Lưu trữ 50MB",
      "Upload & tóm tắt tài liệu (PDF, DOCX, MD)",
      "Hỗ trợ email",
    ],
    notIncluded: [
      "Department & DepartmentAI",
      "Cộng tác nhóm",
    ],
  },
  {
    id: "team",
    name: "Team",
    price: 20,
    annualPrice: 16,
    tagline: "Khi cả team muốn làm việc thông minh hơn",
    accentClass: "border-violet-500/50",
    highlight: true,
    features: [
      "Tất cả tính năng Solo",
      "1 Department + DepartmentAI",
      "Phân quyền tài liệu theo thành viên",
      "Tối đa 10 thành viên",
      "Lưu trữ 500MB",
      "Lịch sử phiên bản tài liệu",
      "Hỗ trợ ưu tiên",
    ],
    notIncluded: [],
  },
  {
    id: "business",
    name: "Business",
    price: 100,
    annualPrice: 80,
    tagline: "Cho tổ chức không muốn bị giới hạn bởi bất cứ thứ gì",
    accentClass: "border-amber-500/20",
    features: [
      "Không giới hạn Department",
      "Không giới hạn thành viên",
      "Lưu trữ 10GB",
      "SSO / SAML",
      "API access đầy đủ",
      "Custom AI training từ tài liệu nội bộ",
      "Hỗ trợ ưu tiên 24/7",
      "Dedicated account manager",
    ],
    notIncluded: [],
  },
];

const PLAN_ORDER = ["free", "solo", "team", "business"];

function getActivePlanId(type: AccountType): string {
  if (type === "free") return "free";
  if (type === "solo") return "solo";
  if (type === "team-no-dept" || type === "team-with-dept" || type === "sava-meta") return "team";
  return "free";
}

// ── Component ─────────────────────────────────────────────────────────────────

export function PricingPage({ currentAccount, onBack }: { currentAccount: Account; onBack: () => void }) {
  const [annual, setAnnual] = useState(false);
  const activePlanId = getActivePlanId(currentAccount.type);
  const activeLevel = PLAN_ORDER.indexOf(activePlanId);

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-[#0a0b10] overflow-y-auto">

      {/* Back */}
      <div className="px-8 pt-6">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-[12px] text-[#6b7280] hover:text-white transition-colors"
        >
          <ArrowLeft size={13} /> Quay lại
        </button>
      </div>

      {/* Header */}
      <div className="flex flex-col items-center pt-10 pb-8 px-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
            <Sparkles size={12} className="text-white" />
          </div>
          <p className="text-[11px] text-violet-400 font-semibold uppercase tracking-widest">Lumi AI · Bảng giá</p>
        </div>
        <h1 className="text-[32px] font-bold text-white text-center mb-2 leading-tight">
          Chọn gói phù hợp<br />với bạn
        </h1>
        <p className="text-[13px] text-[#6b7280] text-center mb-6">
          Nâng cấp bất cứ lúc nào. Huỷ trong 30 giây, không hỏi lý do.
        </p>

        {/* Billing toggle */}
        <div className="flex items-center gap-3 bg-[#13151f] border border-[#ffffff0f] rounded-xl px-4 py-2.5">
          <button
            onClick={() => setAnnual(false)}
            className={`text-[12px] font-medium transition-colors ${!annual ? "text-white" : "text-[#4b5563]"}`}
          >
            Theo tháng
          </button>
          <div
            onClick={() => setAnnual(!annual)}
            className={`w-10 h-5 rounded-full cursor-pointer flex items-center px-0.5 transition-colors ${annual ? "bg-violet-600" : "bg-[#374151]"}`}
          >
            <div className={`w-4 h-4 rounded-full bg-white transition-transform duration-200 ${annual ? "translate-x-5" : "translate-x-0"}`} />
          </div>
          <button
            onClick={() => setAnnual(true)}
            className={`text-[12px] font-medium transition-colors ${annual ? "text-white" : "text-[#4b5563]"}`}
          >
            Theo năm
          </button>
          {annual && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 font-semibold">
              Tiết kiệm 20%
            </span>
          )}
        </div>
      </div>

      {/* Plan cards */}
      <div className="px-6 pb-16 flex-1">
        <div className="grid grid-cols-4 gap-4 max-w-5xl mx-auto">
          {PLANS.map((plan) => {
            const planLevel = PLAN_ORDER.indexOf(plan.id);
            const isCurrent = plan.id === activePlanId;
            const isUpgrade = planLevel > activeLevel;
            const displayPrice = annual ? plan.annualPrice : plan.price;

            return (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-2xl border p-5 transition-all ${plan.accentClass} ${
                  plan.highlight ? "bg-[#0f1018] shadow-2xl shadow-violet-900/25" : "bg-[#13151f]"
                }`}
              >
                {/* "Most popular" badge */}
                {plan.highlight && !isCurrent && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 text-[10px] font-bold text-white whitespace-nowrap shadow-md">
                    <Zap size={9} /> Phổ biến nhất
                  </div>
                )}
                {/* "Current plan" badge */}
                {isCurrent && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#1a1d2e] border border-violet-500/30 text-[10px] font-semibold text-violet-400 whitespace-nowrap">
                    Đang dùng
                  </div>
                )}

                {/* Plan name & tagline */}
                <p className="text-[14px] font-bold text-white mb-1">{plan.name}</p>
                <p className="text-[10px] text-[#6b7280] leading-relaxed mb-4">{plan.tagline}</p>

                {/* Price */}
                <div className="mb-5">
                  {displayPrice === 0 ? (
                    <div className="flex items-end gap-1">
                      <span className="text-[32px] font-bold text-white leading-none">0</span>
                      <span className="text-[13px] text-[#6b7280] mb-1">đ / tháng</span>
                    </div>
                  ) : (
                    <div className="flex items-end gap-1">
                      <span className="text-[32px] font-bold text-white leading-none">${displayPrice}</span>
                      <span className="text-[13px] text-[#6b7280] mb-1">/ tháng</span>
                    </div>
                  )}
                  {annual && displayPrice > 0 && (
                    <p className="text-[10px] text-[#4b5563] mt-1">Thanh toán ${displayPrice * 12}/năm</p>
                  )}
                  {!annual && displayPrice > 0 && (
                    <p className="text-[10px] text-[#4b5563] mt-1">hoặc ${plan.annualPrice}/tháng khi trả năm</p>
                  )}
                </div>

                {/* CTA button */}
                {isUpgrade ? (
                  <button
                    className={`w-full py-2.5 rounded-xl text-[12px] font-semibold transition-all mb-5 ${
                      plan.highlight
                        ? "bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white shadow-lg shadow-violet-900/30"
                        : "bg-[#1e2235] hover:bg-[#252840] text-white border border-[#ffffff0a] hover:border-[#ffffff14]"
                    }`}
                  >
                    Nâng cấp ngay
                  </button>
                ) : (
                  <div
                    className={`w-full py-2.5 rounded-xl text-[12px] font-medium mb-5 text-center select-none ${
                      isCurrent
                        ? "bg-violet-500/10 border border-violet-500/20 text-violet-400"
                        : "bg-[#1a1d2e] border border-[#ffffff05] text-[#374151]"
                    }`}
                  >
                    {isCurrent ? "Gói hiện tại" : "Gói thấp hơn"}
                  </div>
                )}

                {/* Feature list */}
                <div className="space-y-2 flex-1">
                  {plan.features.map((f) => (
                    <div key={f} className="flex items-start gap-2">
                      <Check size={11} className="text-emerald-400 flex-none mt-0.5" />
                      <span className="text-[11px] text-[#9ca3af] leading-relaxed">{f}</span>
                    </div>
                  ))}
                  {plan.notIncluded.map((f) => (
                    <div key={f} className="flex items-start gap-2 opacity-35">
                      <X size={11} className="text-[#6b7280] flex-none mt-0.5" />
                      <span className="text-[11px] text-[#6b7280] leading-relaxed">{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer note */}
        <p className="text-center text-[11px] text-[#374151] mt-8">
          Tất cả giá chưa bao gồm VAT · Thanh toán bảo mật qua Stripe · Huỷ bất cứ lúc nào
        </p>
      </div>
    </div>
  );
}
