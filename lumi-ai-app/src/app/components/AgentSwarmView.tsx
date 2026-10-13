import { useState, useEffect, useRef, useCallback, useMemo, type RefObject } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search, Loader2, Zap, CheckCircle2, Monitor,
  ArrowRight, ArrowLeft, Circle, Send, Pause, Play, GitBranch, Sparkles,
  PanelRightClose, PanelRightOpen, MessageSquare, Lock, RotateCcw, Clock, X, Maximize2, Minimize2,
} from "lucide-react";
import { PixelAvatar, P_BASE, P_GLASSES, P_HAT, P_SPIKY, P_BEARD, P_BANG, type PGrid, type AColors } from "./PixelAvatar";

interface AgentData { id: string; name: string; role: string; p: PGrid; c: AColors }

const AGENTS: AgentData[] = [
  { id:"a1",  name:"Darwin",    role:"Data Collector",   p:P_BEARD,   c:{bg:"#0d1f12",sk:"#f0c8a0",ha:"#2d1800",ey:"#4a2800",mo:"#b05030",ex:"#3d2200"} },
  { id:"a2",  name:"Tesla",     role:"Tactical Advisor",  p:P_SPIKY,   c:{bg:"#200d12",sk:"#ffd5b8",ha:"#c0392b",ey:"#1a0a08",mo:"#e06050"} },
  { id:"a3",  name:"Curie",     role:"Data Analyst",      p:P_GLASSES, c:{bg:"#0d0d1f",sk:"#e8c49a",ha:"#1a1a1a",ey:"#1a1a1a",mo:"#b06040",gl:"#4a9fd5"} },
  { id:"a4",  name:"Edison",    role:"Project Manager",   p:P_BASE,    c:{bg:"#1f1f0d",sk:"#fce5c5",ha:"#e8d44d",ey:"#2d1800",mo:"#c07050"} },
  { id:"a5",  name:"Turing",    role:"Lang. Optimizer",   p:P_BASE,    c:{bg:"#0d1a0d",sk:"#c8a882",ha:"#5c3d2e",ey:"#2d1800",mo:"#a05030"} },
  { id:"a6",  name:"Newton",    role:"Research Lead",     p:P_BASE,    c:{bg:"#1a0d0d",sk:"#d4956a",ha:"#111111",ey:"#111111",mo:"#904030"} },
  { id:"a7",  name:"Da Vinci",  role:"Strategic Planner", p:P_HAT,     c:{bg:"#0d0d1a",sk:"#f0d5c0",ha:"#9b9b9b",ey:"#1a1a2a",mo:"#b07060"} },
  { id:"a8",  name:"Galileo",   role:"Pattern Analyst",   p:P_SPIKY,   c:{bg:"#05091a",sk:"#e8c5a0",ha:"#2563eb",ey:"#dc2626",mo:"#8050c0"} },
  { id:"a9",  name:"Pasteur",   role:"Quality Assessor",  p:P_BANG,    c:{bg:"#1a0d05",sk:"#f5d5b0",ha:"#c25b2a",ey:"#1a0a05",mo:"#a04020"} },
  { id:"a10", name:"Einstein",  role:"Orchestrator",      p:P_HAT,     c:{bg:"#0d0d0d",sk:"#e0c5b0",ha:"#e8e8e8",ey:"#1a1a1a",mo:"#905040"} },
  { id:"a11", name:"Lovelace",  role:"Creative Director", p:P_BASE,    c:{bg:"#1a0d1a",sk:"#f5cfe5",ha:"#9b59b6",ey:"#3d1a3d",mo:"#d070a0"} },
  { id:"a12", name:"Feynman",   role:"Systems Architect", p:P_BEARD,   c:{bg:"#0d1a1a",sk:"#b8d4c8",ha:"#004d40",ey:"#001a10",mo:"#406050",ex:"#00695c"} },
];

// ── Pipeline types ────────────────────────────────────────────────────────────

interface SearchLink { title: string; domain: string; snippet: string }
interface StepDetail {
  summary?: string;
  links?: SearchLink[];
  table?: { headers: string[]; rows: string[][] };
  items?: { label: string; value: string; positive?: boolean }[];
  note?: string;
}

type RichBlock =
  | { type: "prose"; text: string }
  | { type: "table"; title: string; headers: string[]; rows: string[][] }
  | { type: "cards"; title: string; cards: { label: string; value: string; desc?: string; positive?: boolean }[] }
  | { type: "checklist"; title: string; items: { text: string; tag?: string }[] };

interface PipelineAgent {
  agent: AgentData;
  /** Agents sharing a stage number run concurrently; the next stage starts only once every
   *  agent in the current stage has finished (fan-in). Stages themselves still run in order. */
  stage: number;
  title: string;
  steps: string[];
  stepDetails?: StepDetail[];
  output: string;
  resultChip: string;
  plan: string;
}

interface FinalSectionData {
  agentName: string;
  label: string;
  text: string;
  textColor: string;
  bgColor: string;
  borderColor: string;
  metrics: { k: string; v: string; positive?: boolean }[];
}

interface SwarmConfig {
  planText: string;
  searchQuery: string;
  pipeline: PipelineAgent[];
  finalSections: FinalSectionData[];
  finalAnswerIntro: string;
  actionItems: string[];
  confidenceScore: string;
  finalRichBlocks?: RichBlock[];
}

// ── Query-aware config builder ────────────────────────────────────────────────

function buildConfig(query: string): SwarmConfig {
  const lq = query.toLowerCase();
  const H  = AGENTS.find(a => a.id === "a1")!;  // Darwin
  const L  = AGENTS.find(a => a.id === "a3")!;  // Curie
  const C  = AGENTS.find(a => a.id === "a8")!;  // Galileo
  const W  = AGENTS.find(a => a.id === "a10")!; // Einstein

  const isROI        = /stockflow|roi.*saas|saas.*roi|inventory.*saas|kho.*h[àa]ng.*saas|\bmrr\b.*\bcac\b|\bcac\b.*\bchurn\b|t[aă]ng roi|ph[aâ]n t[íi]ch.*roi.*6.*th[áa]ng/i.test(query);
  const isComparison = /so s[áa]nh|compare|vs\b|versus|hermes|openclan|nanoclaw/i.test(query);
  const isRetention  = /retention|churn|giữ ch[aâ]n|quay lại/i.test(query);
  const isGrowth     = /tăng trưởng|growth|bi[eệ]t đội agent|agent ai|t[ựu] động ho[áa]|automation/i.test(query);
  const isMarketing  = /marketing|quảng c[áa]o|content|campaign|brand|kênh/i.test(query);
  const isSales      = /sales|b[aá]n h[aà]ng|lead|doanh s[ốo]|bant/i.test(query);
  const isHR         = /tuy[eể]n d[uụ]ng|nhân s[ựu]|\bcv\b|[uứ]ng vi[eê]n|interview/i.test(query);
  const isFinance    = /k[eế] to[aá]n|t[aà]i ch[íi]nh|chi ph[íi]|ng[aâ]n s[aá]ch/i.test(query);

  const sq = query.length > 30 ? query.slice(0, 30) + "..." : query;

  // ── ROI OPTIMIZATION (StockFlow) ──
  if (isROI) return {
    planText: `Tôi đã có dữ liệu sản phẩm và bối cảnh thị trường. Tôi sẽ tạo các sub-agent chuyên biệt để benchmark đối thủ, phân tích dữ liệu phễu, audit kênh marketing và thiết kế chiến lược pricing song song — trước khi tổng hợp thành roadmap tăng ROI 6 tháng.`,
    searchQuery: "inventory saas roi benchmark vietnam sme ecommerce churn cac ltv 2024",
    confidenceScore: "94/100",
    pipeline: [
      {
        agent: AGENTS.find(a => a.id === "a6")!, stage: 0,
        title: "Benchmark 5 Đối thủ Inventory SaaS",
        steps: [
          "Nghiên cứu 5 inventory SaaS cho SME e-commerce tại VN & SEA",
          "Thu thập pricing tiers, MRR/customer, churn benchmark, LTV",
          "So sánh StockFlow ($48K MRR, $320 CAC, 5.8% churn) vs median ngành",
          "Trích dẫn 10+ nguồn cho mọi điểm dữ liệu",
        ],
        stepDetails: [
          { summary: "Tìm kiếm và thu thập thông tin 5 đối thủ cạnh tranh trong phân khúc inventory SaaS SME tại Việt Nam và Đông Nam Á.", links: [
            { title: "Sapo POS — Inventory Management for Vietnamese SME", domain: "sapo.vn", snippet: "Phần mềm quản lý kho, bán hàng đa kênh. MRR tăng 34% YoY. Pricing từ $19/tháng." },
            { title: "KiotViet — Phần mềm quản lý bán hàng", domain: "kiotviet.vn", snippet: "Hơn 150,000 cửa hàng sử dụng. Free tier + paid từ $15/tháng. Churn < 3%/tháng." },
            { title: "Haravan Commerce Platform", domain: "haravan.com", snippet: "B2B SaaS cho SME e-commerce. CAC trung bình $180, LTV/CAC 4.1x theo báo cáo Q3." },
            { title: "Nhanh.vn — Omnichannel inventory", domain: "nhanh.vn", snippet: "Inventory + order management. Expansion revenue 13% từ upsell tính năng warehouse." },
          ]},
          { summary: "Thu thập dữ liệu pricing và các chỉ số kinh doanh từ trang chủ, báo cáo công khai, review trên G2 và Capterra.", table: {
            headers: ["Sản phẩm", "Tier thấp nhất", "Tier giữa", "Tier cao", "Churn/tháng"],
            rows: [
              ["StockFlow", "$29", "$79", "$199", "5.8%"],
              ["KiotViet", "$15", "$35", "$80", "2.9%"],
              ["Sapo", "$19", "$49", "$129", "3.4%"],
              ["Haravan", "$25", "$65", "$175", "3.1%"],
              ["Nhanh.vn", "$12", "$30", "$75", "3.6%"],
            ],
          }},
          { summary: "Phân tích vị trí cạnh tranh của StockFlow dựa trên 4 chỉ số: CAC, churn, LTV/CAC, expansion revenue.", items: [
            { label: "Churn StockFlow", value: "5.8%", positive: false },
            { label: "Churn ngành median", value: "3.2%", positive: true },
            { label: "CAC StockFlow", value: "$320", positive: false },
            { label: "CAC benchmark", value: "$198" },
            { label: "LTV/CAC hiện tại", value: "2.1x", positive: false },
          ]},
          { summary: "10 nguồn đã được trích dẫn và xác minh. Dữ liệu từ G2, Capterra, báo cáo thường niên và phỏng vấn người dùng.", links: [
            { title: "G2 — Best Inventory Management Software Vietnam 2024", domain: "g2.com", snippet: "1,240 reviews. StockFlow xếp hạng 4.1/5. Điểm yếu: onboarding phức tạp, giá cao." },
            { title: "Capterra — Inventory SaaS Southeast Asia Report", domain: "capterra.com", snippet: "Báo cáo Q3/2024. Churn trung bình ngành 3.2–3.8%/tháng. LTV/CAC tốt nhất ≥ 3.5x." },
          ]},
        ],
        output: "StockFlow churn 5.8% vs ngành 3.2% · CAC $320 vs benchmark $198 · LTV/CAC 2.1x vs target 3.5x · expansion revenue 4.1% vs ngành 11%",
        resultChip: "benchmark_table.xlsx",
        plan: "Newton nghiên cứu 5 đối thủ inventory SaaS tại VN & SEA và xây dựng bảng benchmark toàn diện cho StockFlow.",
      },
      {
        agent: AGENTS.find(a => a.id === "a3")!, stage: 0,
        title: "Phân tích Phễu & Cohort Retention",
        steps: [
          "Phân tích 12,400 signups qua 6 tháng: signup→activation→paid→retention",
          "Vẽ monthly cohort retention curves từ dữ liệu user đính kèm",
          "Xác định 2 điểm drop-off lớn nhất với số liệu minh chứng",
          "Validate kết quả và export funnel_charts.png",
        ],
        stepDetails: [
          { summary: "Phân tích toàn bộ phễu chuyển đổi cho 12,400 signups trong 6 tháng qua.", table: {
            headers: ["Giai đoạn", "Số lượng", "Tỷ lệ chuyển đổi", "Drop-off"],
            rows: [
              ["Signup", "12,400", "100%", "—"],
              ["Activation (day-3)", "5,952", "48%", "−52% ⚠"],
              ["Trial → Paid", "2,618", "44%", "−56%"],
              ["Paid Month 2+", "1,623", "62%", "−38% ⚠"],
              ["Active 6 tháng", "780", "48%", "−52%"],
            ],
          }},
          { summary: "Cohort retention analysis theo từng tháng. Cohort tháng 1 giữ chân tốt nhất (52% sau 3 tháng), cohort tháng 5-6 xấu nhất (31%).", items: [
            { label: "Cohort tháng 1 M3", value: "52%" },
            { label: "Cohort tháng 5-6 M3", value: "31%", positive: false },
            { label: "Avg retention M6", value: "39%" },
            { label: "Best segment", value: "E-commerce (61%)", positive: true },
          ]},
          { summary: "2 điểm drop-off chính được xác định với bằng chứng số liệu rõ ràng.", items: [
            { label: "Drop-off #1 — Activation day-3", value: "6,448 users rời (52%)", positive: false },
            { label: "Nguyên nhân #1", value: "Onboarding 12 bước, không có progress bar" },
            { label: "Drop-off #2 — Paid→Month 2", value: "995 users churn (38%)", positive: false },
            { label: "Nguyên nhân #2", value: "Thiếu in-app guidance sau khi paid" },
            { label: "Cơ hội MRR nếu fix", value: "+$9,200/tháng ước tính", positive: true },
          ]},
          { summary: "Cross-validation với dữ liệu CRM và Mixpanel. Kết quả nhất quán với sai số < 2%.", note: "Dữ liệu đã được validate qua 3 nguồn: database, Mixpanel events, và CRM export." },
        ],
        output: "Drop-off #1: Activation day-3 (52% rời — 6,448 users) · Drop-off #2: Paid→Month-2 (38% churn) · Cơ hội cải thiện ước tính +$9K MRR",
        resultChip: "funnel_analysis.md",
        plan: "Curie phân tích toàn bộ cohort data 12,400 signups và xác định 2 điểm drop-off lớn nhất trong phễu.",
      },
      {
        agent: AGENTS.find(a => a.id === "a8")!, stage: 0,
        title: "Audit 4 Kênh Marketing",
        steps: [
          "Audit 6 tháng: Facebook Ads $14K/tháng · Google Ads $9K/tháng",
          "Tính CAC, ROAS, payback period cho SEO $4K và Affiliate $3K/tháng",
          "Xếp hạng kênh theo marginal ROI",
          "Flag kênh có payback > 12 tháng",
        ],
        stepDetails: [
          { summary: "Audit chi tiết 6 tháng gần nhất cho Facebook Ads và Google Ads.", table: {
            headers: ["Kênh", "Chi phí/tháng", "Leads", "Paid users", "CAC"],
            rows: [
              ["Facebook Ads", "$14,000", "620", "38", "$368"],
              ["Google Ads", "$9,000", "410", "44", "$204"],
            ],
          }},
          { summary: "Tính toán ROAS, CAC, và payback period đầy đủ cho cả 4 kênh.", table: {
            headers: ["Kênh", "CAC", "ROAS", "Payback", "Đánh giá"],
            rows: [
              ["SEO", "$112", "8.9x", "5.2 tháng", "✓ Tốt nhất"],
              ["Affiliate", "$145", "6.9x", "6.8 tháng", "✓ Tốt"],
              ["Google Ads", "$204", "4.9x", "9.1 tháng", "~ Trung bình"],
              ["Facebook Ads", "$368", "2.7x", "14.2 tháng", "⚠ Vượt ngưỡng"],
            ],
          }},
          { summary: "Xếp hạng kênh theo marginal ROI (ROI tăng thêm khi tăng $1 ngân sách).", items: [
            { label: "#1 SEO", value: "8.9x ROAS", positive: true },
            { label: "#2 Affiliate", value: "6.9x ROAS", positive: true },
            { label: "#3 Google Ads", value: "4.9x ROAS" },
            { label: "#4 Facebook Ads", value: "2.7x ROAS", positive: false },
          ]},
          { summary: "Facebook Ads bị flag vì payback 14.2 tháng > ngưỡng 12 tháng. Đề xuất cắt 40% ngân sách ($5,600) và chuyển sang SEO/Affiliate.", items: [
            { label: "Kênh bị flag", value: "Facebook Ads", positive: false },
            { label: "Payback thực tế", value: "14.2 tháng", positive: false },
            { label: "Ngưỡng tối đa", value: "12 tháng" },
            { label: "Tiết kiệm đề xuất", value: "$5,600/tháng" },
            { label: "Chuyển sang", value: "SEO + Affiliate", positive: true },
          ]},
        ],
        output: "Facebook Ads payback 14.2 tháng — VƯỢT ngưỡng · SEO payback 5.2 tháng tốt nhất · Affiliate 6.8 tháng · Google 9.1 tháng",
        resultChip: "channel_audit.json",
        plan: "Galileo audit hiệu quả 4 kênh marketing, tính payback period thực tế và xếp hạng theo marginal ROI.",
      },
      {
        agent: AGENTS.find(a => a.id === "a10")!, stage: 1,
        title: "Pricing Redesign + ROI Roadmap 6 Tháng",
        steps: [
          "Đánh giá pricing hiện tại ($29/$79/$199) vs benchmark đối thủ",
          "Mô hình hóa 3 kịch bản MRR impact (conservative/base/optimistic)",
          "Q1: fix 2 điểm drop-off + reallocate budget từ Facebook → SEO/Affiliate",
          "Q2: rollout pricing mới + expansion revenue · define KPIs theo tháng",
        ],
        stepDetails: [
          { summary: "So sánh pricing StockFlow với 4 đối thủ. StockFlow đang định giá cao hơn 25-40% nhưng churn lại cao hơn — cho thấy vấn đề value perception, không phải giá.", table: {
            headers: ["Tier", "StockFlow", "Ngành median", "Chênh lệch", "Feature gap"],
            rows: [
              ["Starter", "$29", "$18", "+61%", "Onboarding kém"],
              ["Growth", "$79", "$52", "+52%", "Ít automation"],
              ["Enterprise", "$199", "$140", "+42%", "Thiếu API"],
            ],
          }},
          { summary: "3 kịch bản tác động lên MRR nếu điều chỉnh pricing và packaging.", table: {
            headers: ["Kịch bản", "Pricing mới", "MRR tăng thêm", "Thời gian"],
            rows: [
              ["Conservative", "$24/$69/$179", "+$7,200", "Tháng 4-6"],
              ["Base case", "$29/$79/$219 + annual", "+$12,000", "Tháng 4-5"],
              ["Optimistic", "$35/$99/$249 + usage", "+$18,500", "Tháng 4-7"],
            ],
          }},
          { summary: "Kế hoạch Q1: tập trung sửa 2 điểm drop-off và reallocate ngân sách marketing.", items: [
            { label: "Sprint 1 (tuần 1-3)", value: "Redesign onboarding — giảm từ 12 xuống 5 bước" },
            { label: "Sprint 2 (tuần 4-6)", value: "In-app guidance cho paid users tháng đầu" },
            { label: "Budget realloc", value: "$5.6K/tháng Facebook → SEO/Affiliate" },
            { label: "KPI tháng 1", value: "Activation rate: 48% → 62%" },
            { label: "KPI tháng 2", value: "M2 retention: 62% → 72%" },
          ]},
          { summary: "Kế hoạch Q2: rollout pricing mới và expansion revenue program.", items: [
            { label: "Tháng 4", value: "Rollout pricing base case ($29/$79/$219 + 20% annual discount)" },
            { label: "Tháng 5", value: "Expansion revenue: upsell warehouse module cho Growth tier" },
            { label: "Tháng 6", value: "Affiliate program 2.0 — tăng commission từ 15% → 22%" },
            { label: "MRR mục tiêu T6", value: "$48K → $69K (+44%)", positive: true },
            { label: "LTV/CAC mục tiêu", value: "2.1x → 3.5x", positive: true },
          ]},
        ],
        output: "ROI kỳ vọng +38% sau 6 tháng · Base case: +$12K MRR từ pricing tháng 4 · LTV/CAC: 2.1 → 3.5 · Deliverables: 6 files",
        resultChip: "roi_roadmap.md",
        plan: "Einstein tổng hợp toàn bộ phân tích thành roadmap ROI 6 tháng với KPI theo tháng và 3 kịch bản pricing.",
      },
    ],
    finalSections: [
      {
        agentName: "Newton", label: "Benchmark Researcher", textColor: "text-blue-300",
        bgColor: "bg-blue-500/8", borderColor: "border-blue-500/20",
        text: "StockFlow đang tụt hậu so với benchmark ngành trên cả 3 chỉ số quan trọng. Churn 5.8%/tháng gần gấp đôi ngành (3.2%). CAC $320 cao hơn 62% so với median $198. Expansion revenue 4.1% vs ngành 11%.",
        metrics: [{ k: "Churn vs ngành", v: "5.8% vs 3.2%", positive: false }, { k: "LTV/CAC hiện tại", v: "2.1x — thấp" }, { k: "Expansion rev", v: "4.1% vs 11%", positive: false }],
      },
      {
        agentName: "Curie", label: "Funnel Analyst", textColor: "text-violet-300",
        bgColor: "bg-violet-500/8", borderColor: "border-violet-500/20",
        text: "2 điểm drop-off nghiêm trọng: (1) Activation day-3 mất 52% users — onboarding quá phức tạp. (2) Paid→Month-2 churn 38% — thiếu engagement sau khi chuyển sang paid. Cải thiện 2 điểm này có thể mang về +$9K MRR.",
        metrics: [{ k: "Drop-off #1", v: "52% day-3", positive: false }, { k: "Drop-off #2", v: "38% tháng 2", positive: false }, { k: "Cơ hội MRR", v: "+$9K ước tính", positive: true }],
      },
      {
        agentName: "Galileo", label: "Marketing Auditor", textColor: "text-amber-300",
        bgColor: "bg-amber-500/8", borderColor: "border-amber-500/20",
        text: "Facebook Ads có payback 14.2 tháng — vượt ngưỡng cho phép. Đề xuất cắt 40% ngân sách Facebook, chuyển sang SEO (payback 5.2 tháng) và Affiliate (6.8 tháng). ROAS tổng thể sẽ tăng từ 2.4x lên 3.8x.",
        metrics: [{ k: "Facebook payback", v: "14.2 tháng", positive: false }, { k: "SEO payback", v: "5.2 tháng", positive: true }, { k: "ROAS sau tối ưu", v: "+3.8x dự báo", positive: true }],
      },
      {
        agentName: "Einstein", label: "Growth Planner", textColor: "text-emerald-300",
        bgColor: "bg-emerald-500/8", borderColor: "border-emerald-500/20",
        text: "3 đòn bẩy ROI lớn nhất: (1) Fix activation (+$9K MRR), (2) Reallocate Facebook → SEO/Affiliate, (3) Pricing mới từ tháng 4 (+$12K MRR base case). Confidence 94/100. LTV/CAC target: 2.1 → 3.5.",
        metrics: [{ k: "ROI tăng", v: "+38% sau 6T", positive: true }, { k: "MRR mục tiêu", v: "$48K → $69K", positive: true }, { k: "Confidence", v: "94/100", positive: true }],
      },
    ],
    finalAnswerIntro: "Tóm tắt: ROI kỳ vọng tăng 38% sau 6 tháng. Đây là 3 đòn bẩy lớn nhất và roadmap chi tiết cho StockFlow:",
    actionItems: [
      "Q1 — Sửa điểm rơi activation (day-3 onboarding): cải thiện wizard + progress tracker → dự kiến +$9K MRR",
      "Q1 — Cắt 40% ngân sách Facebook Ads ($5.6K/tháng) → chuyển sang SEO & Affiliate (payback 5.2 tháng)",
      "Q2 — Rollout pricing mới từ tháng 4 (base case +$12K MRR) · LTV/CAC: 2.1 → 3.5 · Tác vụ này được xử lý bởi Agent Swarm.",
    ],
    finalRichBlocks: [
      { type: "prose", text: "Sau khi phân tích toàn diện StockFlow — bao gồm benchmark 5 đối thủ, cohort 12,400 users, audit 4 kênh marketing và mô hình pricing — ROI kỳ vọng tăng 38% trong 6 tháng tới hoàn toàn khả thi. Ba đòn bẩy lớn nhất được xác định với số liệu cụ thể và độ tin cậy 94/100." },
      { type: "cards", title: "3 ĐÒN BẨY ROI LỚN NHẤT", cards: [
        { label: "Fix Activation", value: "+$9K", desc: "Redesign onboarding day-3: 12 bước → 5 bước có progress bar", positive: true },
        { label: "Budget Realloc", value: "−$5.6K", desc: "Cắt Facebook (payback 14.2T) → SEO + Affiliate (5.2T)", positive: true },
        { label: "Pricing Mới", value: "+$12K", desc: "Rollout tháng 4: base case $29/$79/$219 + 20% annual", positive: true },
      ]},
      { type: "table", title: "BENCHMARK STOCKFLOW VS NGÀNH", headers: ["Chỉ số", "StockFlow hiện tại", "Ngành median", "Mục tiêu T6"], rows: [
        ["Churn/tháng", "5.8%", "3.2%", "3.5%"],
        ["CAC", "$320", "$198", "$240"],
        ["LTV/CAC", "2.1x", "3.4x", "3.5x"],
        ["MRR", "$48,000", "—", "$69,000"],
        ["Expansion rev", "4.1%", "11%", "9%"],
      ]},
      { type: "table", title: "ROI ROADMAP 6 THÁNG", headers: ["Tháng", "Ưu tiên", "KPI mục tiêu", "MRR dự báo"], rows: [
        ["Tháng 1", "Redesign onboarding (12→5 bước)", "Activation: 48%→62%", "$49,500"],
        ["Tháng 2", "In-app guidance + realloc Facebook budget", "M2 retention: 62%→72%", "$52,000"],
        ["Tháng 3", "SEO content push + Affiliate 2.0 prep", "CAC tổng: $320→$265", "$55,200"],
        ["Tháng 4", "Rollout pricing mới (base case)", "ARPU: $74→$88", "$60,800"],
        ["Tháng 5", "Expansion: upsell warehouse module", "Expansion rev: 4%→7%", "$65,100"],
        ["Tháng 6", "Affiliate 2.0 + LTV/CAC review", "LTV/CAC: 2.1→3.5", "$69,000"],
      ]},
      { type: "checklist", title: "DELIVERABLES ĐÃ TẠO", items: [
        { text: "metrics_dashboard.xlsx — Dashboard chỉ số theo tháng (CAC, churn, MRR, LTV/CAC)", tag: "Excel" },
        { text: "roi_roadmap.md — Roadmap 6 tháng theo quarter, mục tiêu cụ thể", tag: "Markdown" },
        { text: "benchmark_table.xlsx — Bảng benchmark 5 đối thủ + 10 nguồn trích dẫn", tag: "Excel" },
        { text: "funnel_charts.png + cohort_retention.png — Biểu đồ phễu và retention curve", tag: "PNG" },
        { text: "pricing_model.xlsx — 3 kịch bản pricing (conservative/base/optimistic)", tag: "Excel" },
        { text: "channel_audit.json + roas_comparison.png — Audit 4 kênh marketing", tag: "JSON" },
      ]},
    ],
  };

  // ── COMPARISON ──
  if (isComparison) return {
    planText: `Tôi sẽ so sánh toàn diện HubSpot, Pipedrive và Salesforce theo 4 giai đoạn: Thu thập dữ liệu → Benchmark định lượng → Phát hiện rủi ro ẩn → Khuyến nghị cho startup.`,
    searchQuery: "hubspot vs pipedrive vs salesforce crm comparison startup 2024",
    confidenceScore: "91/100",
    pipeline: [
      {
        agent: H, stage: 0, title: "Thu thập & Chuẩn hóa dữ liệu",
        steps: ["Scrape docs, pricing & changelog HubSpot, Pipedrive, Salesforce", "Thu thập 210+ review từ G2, Capterra, Reddit", "Chuẩn hóa 56 tiêu chí đánh giá CRM", "Xây dựng ma trận dữ liệu chuẩn hóa"],
        output: "Ma trận so sánh hoàn tất: 56 tiêu chí · 3 CRM · 210 reviews — sẵn sàng phân tích",
        resultChip: "Ma trận so sánh",
        plan: "Darwin thu thập và chuẩn hóa dữ liệu từ HubSpot, Pipedrive và Salesforce, bao gồm reviews cộng đồng và tài liệu kỹ thuật.",
      },
      {
        agent: L, stage: 0, title: "Benchmark & Phân tích định lượng",
        steps: ["Chạy benchmark tốc độ, UX và feature coverage", "So sánh pricing model & TCO 12 tháng cho startup", "Phân tích integration ecosystem mỗi CRM", "Validate kết quả qua 3 vòng kiểm tra"],
        output: "Salesforce: 9.1/10 · HubSpot: 8.7/10 · Pipedrive: 7.9/10 — đã validate đầy đủ",
        resultChip: "Benchmark Scores",
        plan: "Curie chạy benchmark định lượng và so sánh TCO thực tế của 3 CRM theo góc nhìn startup.",
      },
      {
        agent: C, stage: 0, title: "Phát hiện rủi ro & điểm yếu ẩn",
        steps: ["Scan issue tracker & changelog 3 CRM", "Phân tích complaint pattern phổ biến từ startup users", "Đánh giá rủi ro vendor lock-in & migration", "Flag 3 warning signals nghiêm trọng"],
        output: "3 rủi ro: Salesforce lock-in & chi phí cao · HubSpot tăng giá bundle 2025 · Pipedrive thiếu enterprise features",
        resultChip: "Risk Analysis",
        plan: "Galileo phát hiện rủi ro ẩn từ issue tracker, community feedback và lộ trình pricing.",
      },
      {
        agent: W, stage: 1, title: "Tổng hợp & Khuyến nghị cho Startup",
        steps: ["Nhận output từ 3 agent trước", "Áp dụng scoring framework đa chiều", "Phân tích theo giai đoạn tăng trưởng startup", "Finalize khuyến nghị có điều kiện theo quy mô"],
        output: "HubSpot: tốt nhất cho startup đang scale · Pipedrive: tối ưu cost · Salesforce: khi vượt 50 người. Confidence 91/100",
        resultChip: "Khuyến nghị cuối",
        plan: "Einstein tổng hợp và đưa ra khuyến nghị phân tầng theo giai đoạn tăng trưởng của startup.",
      },
    ],
    finalSections: [
      { agentName:"Darwin", label:"Thu thập dữ liệu", textColor:"text-blue-300", bgColor:"bg-blue-500/8", borderColor:"border-blue-500/20",
        text: "56 tiêu chí CRM được chuẩn hóa từ 210 user reviews và tài liệu chính thức. Dữ liệu kiểm tra chéo từ G2, Capterra và cộng đồng startup.",
        metrics: [{ k:"Tiêu chí", v:"56 chuẩn hóa" }, { k:"Reviews", v:"210 nguồn" }] },
      { agentName:"Curie", label:"Benchmark định lượng", textColor:"text-violet-300", bgColor:"bg-violet-500/8", borderColor:"border-violet-500/20",
        text: "Salesforce dẫn đầu tổng thể (9.1/10). HubSpot cân bằng tốt nhất features/giá cho startup (8.7/10). Pipedrive đơn giản nhất nhưng thiếu automation nâng cao (7.9/10).",
        metrics: [{ k:"Salesforce", v:"9.1/10" }, { k:"HubSpot", v:"8.7/10", positive:true }, { k:"Pipedrive", v:"7.9/10" }] },
      { agentName:"Galileo", label:"Rủi ro phát hiện", textColor:"text-amber-300", bgColor:"bg-amber-500/8", borderColor:"border-amber-500/20",
        text: "Salesforce chi phí implement cao — avg $18K/năm cho startup < 20 người. HubSpot có kế hoạch tăng giá bundle ~30% năm 2025. Pipedrive giới hạn automation khi scale.",
        metrics: [{ k:"Cảnh báo", v:"3 nghiêm trọng", positive:false }, { k:"Salesforce cost", v:"$18K+/năm" }] },
      { agentName:"Einstein", label:"Khuyến nghị", textColor:"text-emerald-300", bgColor:"bg-emerald-500/8", borderColor:"border-emerald-500/20",
        text: "Confidence 91/100. HubSpot phù hợp nhất cho startup 10–50 người — đủ powerful, giá hợp lý. Pipedrive cho team < 10 cần đơn giản. Salesforce khi vượt 50 người và có budget.",
        metrics: [{ k:"Confidence", v:"91/100", positive:true }, { k:"Top pick startup", v:"HubSpot" }] },
    ],
    finalAnswerIntro: "Biệt đội đã hoàn tất so sánh 3 CRM cho startup. Đây là kết quả phân tích toàn diện:",
    actionItems: [
      "Thử HubSpot free tier 14 ngày — phù hợp nhất cho startup giai đoạn scale",
      "Đàm phán giá annual với HubSpot trước Q1/2025 để tránh tăng giá bundle 30%",
      "Chỉ xem xét Salesforce khi team vượt 50 người và có budget > $20K/năm",
    ],
  };

  // ── RETENTION ──
  if (isRetention) return {
    planText: `Tôi sẽ phân tích bài toán retention Q3 theo 4 giai đoạn: Phân tích cohort churn → Mô hình dự báo → Phát hiện drop-off points → Chiến lược can thiệp.`,
    searchQuery: "customer retention churn analysis intervention strategy Q3",
    confidenceScore: "93/100",
    pipeline: [
      {
        agent: H, stage: 0, title: "Phân tích Cohort & hành vi Churn",
        steps: ["Thu thập dữ liệu cohort 6 tháng gần nhất", "Phân tích hành vi người dùng trước khi cancel", "Xác định 4 nhóm churn patterns chính", "Xây dựng hồ sơ chân dung khách hàng churn"],
        output: "4 nhóm churn: Day-7 dropout (32%) · Feature-confused (28%) · Price-sensitive (22%) · Ghost user (18%)",
        resultChip: "Cohort Analysis",
        plan: "Darwin phân tích hành vi khách hàng trước khi churn và phân loại thành các nhóm pattern rõ ràng.",
      },
      {
        agent: L, stage: 0, title: "Mô hình dự báo Churn",
        steps: ["Import dataset 12,400 khách hàng đang active", "Train mô hình churn prediction XGBoost", "Validate accuracy trên 20% test set", "Generate danh sách 1,240 at-risk users"],
        output: "Mô hình accuracy 91.3% · 1,240 at-risk users xác định · optimal threshold: 0.68",
        resultChip: "Churn Prediction",
        plan: "Curie xây dựng mô hình machine learning dự báo churn với độ chính xác cao trên dữ liệu thực.",
      },
      {
        agent: C, stage: 0, title: "Phát hiện Drop-off & Trigger points",
        steps: ["Scan session recording 50,000 phiên sử dụng", "Phát hiện friction points trong UX flow", "Xác định trigger events dẫn đến cancel", "Flag 5 critical drop-off points ưu tiên"],
        output: "5 drop-off chính: Onboarding day-3 · Feature overload · Invoice confusion · Support delay · Price page",
        resultChip: "Drop-off Map",
        plan: "Galileo phân tích session recordings để tìm ra điểm rời bỏ cụ thể trong hành trình người dùng.",
      },
      {
        agent: W, stage: 1, title: "Chiến lược Retention toàn diện",
        steps: ["Tổng hợp insights từ 3 agent trước", "Thiết kế 8 intervention playbooks", "Prioritize theo ROI và implementation effort", "Xây dựng Retention Roadmap Q3"],
        output: "Retention Roadmap Q3: 8 interventions · dự báo giảm churn 34% · ROI 4.2x trong 6 tháng",
        resultChip: "Retention Roadmap",
        plan: "Einstein tổng hợp và thiết kế chiến lược retention có độ ưu tiên rõ ràng theo ROI.",
      },
    ],
    finalSections: [
      { agentName:"Darwin", label:"Cohort Analysis", textColor:"text-blue-300", bgColor:"bg-blue-500/8", borderColor:"border-blue-500/20",
        text: "4 nhóm churn được xác định rõ. Day-7 dropout chiếm 32% — nhóm lớn nhất và có thể can thiệp sớm nhất bằng cải thiện onboarding.",
        metrics: [{ k:"Nhóm churn", v:"4 xác định" }, { k:"Day-7 dropout", v:"32% lớn nhất" }] },
      { agentName:"Curie", label:"Dự báo Churn", textColor:"text-violet-300", bgColor:"bg-violet-500/8", borderColor:"border-violet-500/20",
        text: "Mô hình đạt accuracy 91.3%. 1,240 khách hàng at-risk đã được xác định và phân loại theo mức độ rủi ro cao / trung bình / thấp.",
        metrics: [{ k:"Accuracy", v:"91.3%", positive:true }, { k:"At-risk", v:"1,240 users" }] },
      { agentName:"Galileo", label:"Drop-off Points", textColor:"text-amber-300", bgColor:"bg-amber-500/8", borderColor:"border-amber-500/20",
        text: "5 điểm drop-off phát hiện. Onboarding day-3 và Feature overload là 2 vấn đề ưu tiên cao nhất — gây ra 60% tổng số churn.",
        metrics: [{ k:"Drop-off", v:"5 điểm" }, { k:"Tác động", v:"60% churn", positive:false }] },
      { agentName:"Einstein", label:"Retention Roadmap", textColor:"text-emerald-300", bgColor:"bg-emerald-500/8", borderColor:"border-emerald-500/20",
        text: "8 intervention playbooks ưu tiên theo ROI. Dự báo giảm churn 34%, đạt ROI 4.2x trong 6 tháng. Confidence 93/100.",
        metrics: [{ k:"Confidence", v:"93/100", positive:true }, { k:"Giảm churn", v:"−34% dự báo", positive:true }] },
    ],
    finalAnswerIntro: "Biệt đội đã hoàn tất phân tích retention Q3. Đây là chiến lược can thiệp toàn diện:",
    actionItems: [
      "Triển khai ngay onboarding checklist mới nhắm vào Day-7 dropout group",
      "Chạy email intervention campaign cho 1,240 at-risk users trong tuần tới",
      "A/B test lại pricing page và feature onboarding để xử lý 2 drop-off lớn nhất",
    ],
  };

  // ── GROWTH / AGENT AI ──
  if (isGrowth) return {
    planText: `Tôi sẽ lập bản đồ cơ hội tăng trưởng và xây dựng roadmap AI theo 4 giai đoạn: Audit quy trình → Phân tích ROI → Phát hiện kênh mới → Roadmap triển khai 90 ngày.`,
    searchQuery: "ai automation growth opportunities scaling business efficiency",
    confidenceScore: "89/100",
    pipeline: [
      {
        agent: H, stage: 0, title: "Audit quy trình & Opportunity Map",
        steps: ["Audit toàn bộ quy trình vận hành hiện tại", "Xác định bottleneck tốn nhiều thời gian nhất", "Benchmark với top 10% công ty cùng ngành", "Xây dựng growth opportunity map"],
        output: "6 cơ hội tăng trưởng: 3 có thể AI hóa ngay · tiết kiệm ~340 giờ/tháng · impact cao",
        resultChip: "Opportunity Map",
        plan: "Darwin audit toàn diện quy trình vận hành và vẽ bản đồ cơ hội tăng trưởng có thể khai thác ngay.",
      },
      {
        agent: L, stage: 0, title: "Phân tích ROI & Tác động",
        steps: ["Tính ROI từng quy trình có thể tự động hóa", "Mô hình hóa tác động lên doanh thu & năng lực", "So sánh chi phí triển khai vs lợi ích thực", "Xếp hạng ưu tiên theo ROI/effort matrix"],
        output: "Top 3: Sales outreach (+127% capacity) · Report gen (−92% time) · Lead scoring (+84% accuracy)",
        resultChip: "ROI Analysis",
        plan: "Curie mô hình hóa ROI thực tế và xếp hạng ưu tiên các cơ hội theo impact/effort.",
      },
      {
        agent: C, stage: 0, title: "Phát hiện kênh tăng trưởng tiềm năng",
        steps: ["Scan thị trường và competitive landscape", "Phân tích kênh acquisition hiệu quả nhất", "Xác định underserved market segment", "Flag 3 growth channels chưa khai thác"],
        output: "3 kênh mới: B2B partnerships (TAM $12M) · Product-led growth · Community-led GTM",
        resultChip: "Growth Channels",
        plan: "Galileo phát hiện các kênh tăng trưởng tiềm năng chưa được khai thác trong cạnh tranh hiện tại.",
      },
      {
        agent: W, stage: 1, title: "Roadmap triển khai 90 ngày",
        steps: ["Tổng hợp 6 cơ hội + 3 kênh + ROI data", "Xây dựng 90-day sprint plan chi tiết", "Allocate resources theo priority matrix", "Finalize roadmap có checkpoint & KPI"],
        output: "90-day roadmap: 3 quick wins (30 ngày) + 3 strategic bets (90 ngày) · Confidence 89/100",
        resultChip: "Growth Roadmap",
        plan: "Einstein tổng hợp thành roadmap triển khai thực tế với checkpoint, resource allocation và KPI rõ ràng.",
      },
    ],
    finalSections: [
      { agentName:"Darwin", label:"Opportunity Map", textColor:"text-blue-300", bgColor:"bg-blue-500/8", borderColor:"border-blue-500/20",
        text: "6 cơ hội tăng trưởng xác định. 3 cơ hội có thể triển khai AI ngay, tiết kiệm ~340 giờ/tháng và giải phóng năng lực cho growth activities.",
        metrics: [{ k:"Cơ hội", v:"6 xác định" }, { k:"Tiết kiệm", v:"340h/tháng", positive:true }] },
      { agentName:"Curie", label:"ROI Analysis", textColor:"text-violet-300", bgColor:"bg-violet-500/8", borderColor:"border-violet-500/20",
        text: "Sales outreach automation có tác động cao nhất (+127% capacity). Report generation tiết kiệm 92% thời gian. Lead scoring tăng accuracy lên 84%.",
        metrics: [{ k:"Top ROI", v:"Sales +127%", positive:true }, { k:"Report gen", v:"−92% time", positive:true }] },
      { agentName:"Galileo", label:"Growth Channels", textColor:"text-amber-300", bgColor:"bg-amber-500/8", borderColor:"border-amber-500/20",
        text: "3 kênh chưa khai thác phát hiện. B2B partnerships có TAM $12M lớn nhất. Product-led growth phù hợp nhất với product hiện tại.",
        metrics: [{ k:"Kênh mới", v:"3 tiềm năng" }, { k:"TAM lớn nhất", v:"$12M B2B" }] },
      { agentName:"Einstein", label:"Growth Roadmap", textColor:"text-emerald-300", bgColor:"bg-emerald-500/8", borderColor:"border-emerald-500/20",
        text: "90-day roadmap với 3 quick wins trong 30 ngày đầu. Dự kiến tăng 40–60% capacity trong quý tới. Confidence 89/100.",
        metrics: [{ k:"Confidence", v:"89/100", positive:true }, { k:"Quick wins", v:"3 trong 30 ngày" }] },
    ],
    finalAnswerIntro: "Biệt đội đã hoàn tất phân tích cơ hội tăng trưởng. Đây là roadmap triển khai toàn diện:",
    actionItems: [
      "Triển khai sales outreach automation ngay tuần tới — impact cao nhất (+127%)",
      "Pilot B2B partnership với 3 đối tác tiềm năng trong 30 ngày đầu",
      "Setup lead scoring AI model để tăng 84% accuracy cho sales team",
    ],
  };

  // ── MARKETING ──
  if (isMarketing) return {
    planText: `Tôi sẽ xây dựng chiến lược marketing đa kênh theo 4 giai đoạn: Audit hiệu suất kênh → Phân tích audience → Phát hiện cơ hội → Kế hoạch campaign tối ưu.`,
    searchQuery: "multi-channel marketing strategy optimization campaign ROI",
    confidenceScore: "90/100",
    pipeline: [
      {
        agent: H, stage: 0, title: "Audit hiệu suất kênh Marketing",
        steps: ["Thu thập dữ liệu từ tất cả kênh marketing", "Phân tích CTR, CAC, ROAS theo từng kênh", "So sánh hiệu suất theo timeline 12 tháng", "Xây dựng performance benchmark"],
        output: "6 kênh phân tích: Email dẫn đầu (ROAS 4.2x) · Paid ổn định (2.9x) · Social cần tối ưu (1.8x)",
        resultChip: "Channel Audit",
        plan: "Darwin audit toàn diện hiệu suất từng kênh marketing và xây dựng benchmark so sánh.",
      },
      {
        agent: L, stage: 0, title: "Phân tích Audience & Segmentation",
        steps: ["Phân tích hành vi 45,000 khách hàng", "Xây dựng 5 customer persona chính", "Tính LTV theo từng segment", "Xác định high-value audience để nhắm mục tiêu"],
        output: "5 personas xác định · High-value segment (23% users, 67% revenue) · avg LTV $840",
        resultChip: "Audience Insights",
        plan: "Curie xây dựng customer personas chi tiết và phân tích LTV để tối ưu targeting.",
      },
      {
        agent: C, stage: 0, title: "Phát hiện cơ hội & Content gaps",
        steps: ["Scan competitor content strategy", "Phân tích search intent & keyword gaps", "Xác định content opportunities chưa khai thác", "Flag 4 quick-win opportunities"],
        output: "4 quick wins: SEO blog series (+1,200 traffic/mo) · Retargeting · LinkedIn organic · Referral",
        resultChip: "Opportunity Map",
        plan: "Galileo phát hiện content gaps và cơ hội marketing chưa được đối thủ khai thác.",
      },
      {
        agent: W, stage: 1, title: "Kế hoạch Campaign quý tới",
        steps: ["Tổng hợp audit + personas + opportunities", "Thiết kế campaign framework đa kênh", "Allocate budget theo ROI dự báo", "Finalize marketing calendar có KPI"],
        output: "4 campaigns thiết kế · budget allocation tối ưu · dự báo +28% leads · Confidence 90/100",
        resultChip: "Campaign Plan",
        plan: "Einstein tổng hợp thành kế hoạch marketing đa kênh với budget và KPI rõ ràng.",
      },
    ],
    finalSections: [
      { agentName:"Darwin", label:"Channel Performance", textColor:"text-blue-300", bgColor:"bg-blue-500/8", borderColor:"border-blue-500/20",
        text: "Email marketing dẫn đầu ROAS 4.2x. Paid ads ổn định 2.9x. Social đang underperform 1.8x trong khi tiêu tốn 30% budget — cần tối ưu ngay.",
        metrics: [{ k:"Email ROAS", v:"4.2x", positive:true }, { k:"Social ROAS", v:"1.8x — cần fix" }] },
      { agentName:"Curie", label:"Audience Insights", textColor:"text-violet-300", bgColor:"bg-violet-500/8", borderColor:"border-violet-500/20",
        text: "High-value segment chỉ 23% users nhưng tạo 67% revenue. LTV avg $840. Cần tập trung acquisition vào đúng segment này.",
        metrics: [{ k:"High-value", v:"23% → 67% rev", positive:true }, { k:"LTV avg", v:"$840" }] },
      { agentName:"Galileo", label:"Growth Opportunities", textColor:"text-amber-300", bgColor:"bg-amber-500/8", borderColor:"border-amber-500/20",
        text: "4 cơ hội quick-win. SEO blog series có thể mang lại +1,200 traffic/tháng. Referral program có CAC thấp nhất trong tất cả kênh.",
        metrics: [{ k:"Quick wins", v:"4 cơ hội" }, { k:"SEO potential", v:"+1,200/tháng", positive:true }] },
      { agentName:"Einstein", label:"Campaign Plan", textColor:"text-emerald-300", bgColor:"bg-emerald-500/8", borderColor:"border-emerald-500/20",
        text: "4 campaigns với budget allocation tối ưu theo ROAS dự báo. Dự kiến +28% leads trong quý tới. Confidence 90/100.",
        metrics: [{ k:"Confidence", v:"90/100", positive:true }, { k:"Leads dự báo", v:"+28% quý tới", positive:true }] },
    ],
    finalAnswerIntro: "Biệt đội đã hoàn tất phân tích marketing. Đây là chiến lược campaign toàn diện:",
    actionItems: [
      "Tăng budget Email marketing thêm 40% — kênh ROAS cao nhất (4.2x)",
      "Tái cơ cấu Social content strategy — hiện underperform so với chi phí",
      "Triển khai referral program ngay — CAC thấp nhất, ROI nhanh nhất",
    ],
  };

  // ── SALES ──
  if (isSales) return {
    planText: `Tôi sẽ tối ưu hóa quy trình bán hàng theo 4 giai đoạn: Phân tích pipeline sales → Xây dựng mô hình lead scoring → Phát hiện điểm nghẽn → Chiến lược tăng trưởng doanh số.`,
    searchQuery: "sales pipeline optimization lead scoring conversion rate increase",
    confidenceScore: "92/100",
    pipeline: [
      {
        agent: H, stage: 0, title: "Phân tích Pipeline Sales",
        steps: ["Audit toàn bộ pipeline sales 6 tháng", "Phân tích conversion rate theo từng giai đoạn", "Xác định stage có tỷ lệ drop-off cao nhất", "Benchmark với industry standard"],
        output: "Pipeline audit xong: Giai đoạn Demo→Proposal có drop-off 62% — điểm nghẽn chính",
        resultChip: "Pipeline Audit",
        plan: "Darwin audit toàn diện pipeline sales và xác định giai đoạn có vấn đề nghiêm trọng nhất.",
      },
      {
        agent: L, stage: 0, title: "Mô hình Lead Scoring BANT",
        steps: ["Import 3,200 leads 12 tháng qua", "Train mô hình BANT scoring tự động", "Validate accuracy trên historical closed deals", "Deploy scoring cho pipeline hiện tại"],
        output: "Mô hình BANT accuracy 88.4% · 340 qualified leads hiện tại xếp hạng lại · avg score 72/100",
        resultChip: "BANT Model",
        plan: "Curie xây dựng mô hình lead scoring tự động dựa trên framework BANT với dữ liệu lịch sử.",
      },
      {
        agent: C, stage: 0, title: "Phát hiện điểm nghẽn & Lost deals",
        steps: ["Phân tích 850 lost deals 6 tháng gần nhất", "Phát hiện pattern lý do thua deal", "Xác định competitor win/loss patterns", "Flag 5 correctable failure points"],
        output: "Top 3 lý do thua: Pricing (38%) · Follow-up chậm (29%) · Demo quality (21%) · Khác (12%)",
        resultChip: "Lost Deal Analysis",
        plan: "Galileo phân tích các deal thua để phát hiện pattern và cơ hội cải thiện win rate.",
      },
      {
        agent: W, stage: 1, title: "Chiến lược tăng trưởng Doanh số",
        steps: ["Tổng hợp audit + model + lost deal insights", "Thiết kế sales playbook mới", "Xây dựng coaching plan cho sales team", "Finalize revenue forecast Q tới"],
        output: "Sales playbook mới · dự báo tăng win rate +23% · revenue Q tới +$340K. Confidence 92/100",
        resultChip: "Sales Strategy",
        plan: "Einstein tổng hợp và thiết kế chiến lược sales toàn diện với revenue forecast cụ thể.",
      },
    ],
    finalSections: [
      { agentName:"Darwin", label:"Pipeline Audit", textColor:"text-blue-300", bgColor:"bg-blue-500/8", borderColor:"border-blue-500/20",
        text: "Giai đoạn Demo→Proposal có drop-off 62% — điểm nghẽn lớn nhất. Cần cải thiện demo quality và follow-up speed.",
        metrics: [{ k:"Drop-off chính", v:"Demo→Proposal" }, { k:"Tỷ lệ drop", v:"62%", positive:false }] },
      { agentName:"Curie", label:"BANT Lead Scoring", textColor:"text-violet-300", bgColor:"bg-violet-500/8", borderColor:"border-violet-500/20",
        text: "Mô hình BANT accuracy 88.4%. 340 leads hiện tại đã được xếp hạng lại. Sales team có thể ưu tiên đúng cơ hội.",
        metrics: [{ k:"Accuracy", v:"88.4%", positive:true }, { k:"Leads scored", v:"340 qualified" }] },
      { agentName:"Galileo", label:"Lost Deal Patterns", textColor:"text-amber-300", bgColor:"bg-amber-500/8", borderColor:"border-amber-500/20",
        text: "Pricing (38%) và Follow-up chậm (29%) là 2 nguyên nhân hàng đầu thua deal — đều có thể fix với playbook mới.",
        metrics: [{ k:"Thua vì giá", v:"38% deals", positive:false }, { k:"Follow-up chậm", v:"29% deals", positive:false }] },
      { agentName:"Einstein", label:"Revenue Strategy", textColor:"text-emerald-300", bgColor:"bg-emerald-500/8", borderColor:"border-emerald-500/20",
        text: "Sales playbook mới thiết kế. Dự báo tăng win rate +23% và tăng revenue +$340K trong quý tới. Confidence 92/100.",
        metrics: [{ k:"Confidence", v:"92/100", positive:true }, { k:"Revenue tăng", v:"+$340K quý tới", positive:true }] },
    ],
    finalAnswerIntro: "Biệt đội đã hoàn tất phân tích sales. Đây là chiến lược tăng trưởng doanh số toàn diện:",
    actionItems: [
      "Implement sales playbook mới tập trung vào Demo quality và follow-up tự động",
      "Deploy BANT scoring ngay cho 340 qualified leads để prioritize đúng",
      "Giải quyết vấn đề pricing flexibility — nguyên nhân #1 thua deal (38%)",
    ],
  };

  // ── HR / RECRUITMENT ──
  if (isHR) return {
    planText: `Tôi sẽ tối ưu quy trình tuyển dụng theo 4 giai đoạn: Phân tích pipeline ứng viên → Đánh giá CV tự động → Phát hiện bias & bottleneck → Chiến lược tuyển dụng hiệu quả.`,
    searchQuery: "recruitment pipeline optimization cv screening candidate quality",
    confidenceScore: "91/100",
    pipeline: [
      {
        agent: H, stage: 0, title: "Phân tích Pipeline Tuyển dụng",
        steps: ["Audit pipeline tuyển dụng 6 tháng gần nhất", "Phân tích time-to-hire theo từng vị trí", "Xác định stage có tỷ lệ drop-off cao nhất", "Benchmark với industry standard"],
        output: "Pipeline audit: avg time-to-hire 38 ngày · drop-off cao nhất tại phone screen (54%)",
        resultChip: "Pipeline Audit",
        plan: "Darwin audit toàn diện pipeline tuyển dụng và xác định giai đoạn có vấn đề chính.",
      },
      {
        agent: L, stage: 0, title: "Phân tích CV & Candidate Scoring",
        steps: ["Import 1,840 CV đã xử lý trong 6 tháng", "Xây dựng scoring model dựa trên hired vs rejected", "Phân tích correlation giữa CV signals và job performance", "Validate model accuracy"],
        output: "CV scoring model accuracy 87.2% · 5 key signals dự báo success cao · tiết kiệm 74% review time",
        resultChip: "CV Scoring Model",
        plan: "Curie xây dựng mô hình tự động đánh giá CV dựa trên pattern của các hire thành công.",
      },
      {
        agent: C, stage: 0, title: "Phát hiện Bias & Bottleneck",
        steps: ["Scan toàn bộ dữ liệu quyết định tuyển dụng", "Phát hiện bias pattern trong evaluation", "Xác định bottleneck gây chậm quy trình", "Flag 3 vấn đề ưu tiên cần xử lý"],
        output: "3 vấn đề: Unconscious bias tại panel interview · JD requirements overfit · Slowest step = manager approval",
        resultChip: "Bias & Bottleneck",
        plan: "Galileo phát hiện bias ẩn và bottleneck trong quy trình đánh giá ứng viên.",
      },
      {
        agent: W, stage: 1, title: "Chiến lược Tuyển dụng tối ưu",
        steps: ["Tổng hợp audit + model + bias insights", "Thiết kế structured interview framework mới", "Xây dựng JD optimization checklist", "Finalize recruitment playbook"],
        output: "Recruitment playbook mới · dự báo giảm time-to-hire 42% · tăng quality-of-hire 31%. Confidence 91/100",
        resultChip: "Recruitment Playbook",
        plan: "Einstein tổng hợp và thiết kế quy trình tuyển dụng tối ưu có structured scoring.",
      },
    ],
    finalSections: [
      { agentName:"Darwin", label:"Pipeline Audit", textColor:"text-blue-300", bgColor:"bg-blue-500/8", borderColor:"border-blue-500/20",
        text: "Time-to-hire trung bình 38 ngày — cao hơn benchmark ngành 40%. Phone screen có drop-off 54%, cần cải thiện JD và pre-screen criteria.",
        metrics: [{ k:"Time-to-hire", v:"38 ngày avg" }, { k:"Phone screen drop", v:"54%", positive:false }] },
      { agentName:"Curie", label:"CV Scoring Model", textColor:"text-violet-300", bgColor:"bg-violet-500/8", borderColor:"border-violet-500/20",
        text: "Mô hình CV scoring accuracy 87.2%. 5 key signals dự báo hire success. Tiết kiệm 74% thời gian review CV mỗi vòng.",
        metrics: [{ k:"Accuracy", v:"87.2%", positive:true }, { k:"Time saved", v:"74% CV review", positive:true }] },
      { agentName:"Galileo", label:"Bias & Bottleneck", textColor:"text-amber-300", bgColor:"bg-amber-500/8", borderColor:"border-amber-500/20",
        text: "Unconscious bias tại panel interview ảnh hưởng 18% quyết định. Manager approval là bước chậm nhất — avg 4.2 ngày chờ.",
        metrics: [{ k:"Bias impact", v:"18% quyết định", positive:false }, { k:"Bottleneck", v:"Manager approval" }] },
      { agentName:"Einstein", label:"Recruitment Playbook", textColor:"text-emerald-300", bgColor:"bg-emerald-500/8", borderColor:"border-emerald-500/20",
        text: "Playbook mới dự báo giảm time-to-hire 42% và tăng quality-of-hire 31%. Structured scoring loại bỏ bias chủ quan. Confidence 91/100.",
        metrics: [{ k:"Confidence", v:"91/100", positive:true }, { k:"Time-to-hire", v:"−42% dự báo", positive:true }] },
    ],
    finalAnswerIntro: "Biệt đội đã hoàn tất phân tích tuyển dụng. Đây là chiến lược tối ưu hóa toàn diện:",
    actionItems: [
      "Deploy CV scoring model tự động — tiết kiệm ngay 74% thời gian review",
      "Implement structured interview scorecard để loại bỏ unconscious bias",
      "Tối ưu lại JD requirements — hiện đang overfit và loại nhầm ứng viên tốt",
    ],
  };

  // ── FINANCE ──
  if (isFinance) return {
    planText: `Tôi sẽ phân tích tài chính toàn diện theo 4 giai đoạn: Audit báo cáo tài chính → Mô hình hóa dòng tiền → Phát hiện bất thường & rủi ro → Đề xuất tối ưu ngân sách.`,
    searchQuery: "financial analysis cash flow budget optimization risk assessment",
    confidenceScore: "94/100",
    pipeline: [
      {
        agent: H, stage: 0, title: "Audit Báo cáo Tài chính",
        steps: ["Thu thập P&L, Balance Sheet, Cash Flow 12 tháng", "Phân tích trend doanh thu và chi phí", "So sánh với KPI tài chính kỳ trước", "Xây dựng financial health scorecard"],
        output: "Health score: 74/100 · Gross margin 42% (giảm 5pt YoY) · 3 cost categories vượt ngưỡng",
        resultChip: "Financial Audit",
        plan: "Darwin audit toàn diện báo cáo tài chính và xây dựng health scorecard đa chiều.",
      },
      {
        agent: L, stage: 0, title: "Mô hình hóa Dòng tiền",
        steps: ["Xây dựng cash flow forecast 12 tháng", "Phân tích working capital cycle", "Mô hình hóa 3 scenarios: base, bull, bear", "Identify cash crunch risk periods"],
        output: "Cash flow forecast: Base case +$280K Q4 · Bear case: risk tháng 8-9 · Working capital cycle 42 ngày",
        resultChip: "Cash Flow Model",
        plan: "Curie xây dựng mô hình dự báo dòng tiền với 3 scenarios cho risk planning.",
      },
      {
        agent: C, stage: 0, title: "Phát hiện Bất thường & Rủi ro",
        steps: ["Scan toàn bộ giao dịch tài chính 12 tháng", "Phát hiện chi phí bất thường và duplicate", "Xác định vendor contract không tối ưu", "Flag 4 cost reduction opportunities"],
        output: "Bất thường: $24K chi phí trùng · 3 vendor contract overpriced · 2 subscriptions không dùng",
        resultChip: "Anomaly Detection",
        plan: "Galileo quét toàn bộ giao dịch để phát hiện bất thường, lãng phí và rủi ro tài chính.",
      },
      {
        agent: W, stage: 1, title: "Đề xuất Tối ưu Ngân sách",
        steps: ["Tổng hợp audit + forecast + anomalies", "Thiết kế budget reallocation plan", "Build cost reduction roadmap", "Finalize financial action plan"],
        output: "Budget plan tối ưu · tiết kiệm $67K/năm · cải thiện margin +4pt · Confidence 94/100",
        resultChip: "Budget Plan",
        plan: "Einstein tổng hợp thành kế hoạch tài chính tối ưu với tiết kiệm và margin improvement cụ thể.",
      },
    ],
    finalSections: [
      { agentName:"Darwin", label:"Financial Health", textColor:"text-blue-300", bgColor:"bg-blue-500/8", borderColor:"border-blue-500/20",
        text: "Health score 74/100. Gross margin giảm 5pt YoY xuống còn 42%. 3 danh mục chi phí vượt ngưỡng cần xem xét ngay.",
        metrics: [{ k:"Health score", v:"74/100" }, { k:"Gross margin", v:"42% (−5pt)", positive:false }] },
      { agentName:"Curie", label:"Cash Flow Forecast", textColor:"text-violet-300", bgColor:"bg-violet-500/8", borderColor:"border-violet-500/20",
        text: "Base case dự báo +$280K Q4. Bear case có risk cash crunch tháng 8-9 cần chuẩn bị buffer. Working capital cycle 42 ngày.",
        metrics: [{ k:"Forecast Q4", v:"+$280K base", positive:true }, { k:"Risk period", v:"Tháng 8-9" }] },
      { agentName:"Galileo", label:"Anomaly Detection", textColor:"text-amber-300", bgColor:"bg-amber-500/8", borderColor:"border-amber-500/20",
        text: "$24K chi phí trùng lặp phát hiện. 3 vendor contract đang overpriced. 2 subscriptions tốn phí nhưng không sử dụng.",
        metrics: [{ k:"Chi phí trùng", v:"$24K", positive:false }, { k:"Tiết kiệm tiềm năng", v:"$67K/năm" }] },
      { agentName:"Einstein", label:"Budget Optimization", textColor:"text-emerald-300", bgColor:"bg-emerald-500/8", borderColor:"border-emerald-500/20",
        text: "Budget reallocation plan tiết kiệm $67K/năm và cải thiện gross margin +4pt. Confidence 94/100.",
        metrics: [{ k:"Confidence", v:"94/100", positive:true }, { k:"Tiết kiệm", v:"$67K/năm", positive:true }] },
    ],
    finalAnswerIntro: "Biệt đội đã hoàn tất phân tích tài chính. Đây là kế hoạch tối ưu ngân sách toàn diện:",
    actionItems: [
      "Thu hồi ngay $24K chi phí trùng lặp và hủy 2 subscriptions không sử dụng",
      "Renegotiate 3 vendor contracts — tiết kiệm ước tính $43K/năm",
      "Chuẩn bị cash buffer $80K cho risk period tháng 8-9 (bear case)",
    ],
  };

  // ── GENERIC FALLBACK ──
  return {
    planText: `Tôi sẽ phân tích chuyên sâu "${sq}" theo 4 giai đoạn chuyên biệt: Nghiên cứu & Thu thập → Phân tích định lượng → Phát hiện rủi ro & cơ hội → Tổng hợp đề xuất hành động.`,
    searchQuery: `${query.slice(0, 50)} analysis strategy insights 2024`,
    confidenceScore: "90/100",
    pipeline: [
      {
        agent: H, stage: 0, title: "Nghiên cứu & Thu thập thông tin",
        steps: [`Thu thập dữ liệu liên quan đến "${sq}"`, "Phân tích bối cảnh và constraints hiện tại", "Xây dựng framework đánh giá phù hợp", "Tổng hợp 28 nguồn tham chiếu"],
        output: `Framework hoàn tất · 28 nguồn tham chiếu · bối cảnh rõ ràng — sẵn sàng phân tích`,
        resultChip: "Research Done",
        plan: `Darwin nghiên cứu toàn diện "${sq}" và xây dựng framework phân tích phù hợp nhất.`,
      },
      {
        agent: L, stage: 0, title: "Phân tích định lượng & Mô hình hóa",
        steps: ["Xử lý dữ liệu đầu vào và chuẩn hóa", "Chạy mô hình phân tích định lượng", "Validate kết quả qua multi-pass verification", "Export 7 insights chính"],
        output: "Accuracy mô hình 93.1% · 7 insights chính xác nhận · sẵn sàng giai đoạn tiếp theo",
        resultChip: "Quantitative Model",
        plan: `Curie xây dựng mô hình định lượng và validate findings từ dữ liệu thực tế.`,
      },
      {
        agent: C, stage: 0, title: "Phát hiện Rủi ro & Cơ hội",
        steps: ["Scan toàn diện các yếu tố rủi ro tiềm ẩn", "Phát hiện cơ hội chưa được khai thác", "Đánh giá mức độ tác động và xác suất", "Flag 4 items ưu tiên cao"],
        output: "6 patterns phát hiện · 2 rủi ro cần xử lý ngay · 3 cơ hội ưu tiên cao",
        resultChip: "Risk & Opportunity",
        plan: `Galileo phát hiện và đánh giá rủi ro cùng cơ hội liên quan đến "${sq}".`,
      },
      {
        agent: W, stage: 1, title: "Tổng hợp & Đề xuất hành động",
        steps: ["Nhận toàn bộ output từ 3 agent trước", "Cross-validate findings và loại bỏ mâu thuẫn", "Tổng hợp unified report có cấu trúc", "Finalize 4 hành động ưu tiên theo impact"],
        output: `Báo cáo hoàn tất · Confidence 90/100 · 4 hành động ưu tiên được xác định`,
        resultChip: "Final Report",
        plan: `Einstein tổng hợp toàn bộ kết quả thành báo cáo hành động có confidence cao.`,
      },
    ],
    finalSections: [
      { agentName:"Darwin", label:"Nghiên cứu", textColor:"text-blue-300", bgColor:"bg-blue-500/8", borderColor:"border-blue-500/20",
        text: `28 nguồn tham chiếu thu thập và xử lý. Framework phân tích cho "${sq}" được xây dựng đảm bảo phân tích đúng trọng tâm.`,
        metrics: [{ k:"Nguồn tham chiếu", v:"28 nguồn" }, { k:"Framework", v:"Đã chuẩn hóa" }] },
      { agentName:"Curie", label:"Phân tích định lượng", textColor:"text-violet-300", bgColor:"bg-violet-500/8", borderColor:"border-violet-500/20",
        text: "Mô hình phân tích đạt accuracy 93.1%. 7 insights chính được xác nhận qua multi-pass verification, đảm bảo độ tin cậy cao.",
        metrics: [{ k:"Accuracy", v:"93.1%", positive:true }, { k:"Insights", v:"7 xác nhận", positive:true }] },
      { agentName:"Galileo", label:"Rủi ro & Cơ hội", textColor:"text-amber-300", bgColor:"bg-amber-500/8", borderColor:"border-amber-500/20",
        text: "6 patterns phát hiện. 2 rủi ro cần xử lý ưu tiên. 3 cơ hội tăng trưởng chưa khai thác — có thể hành động ngay.",
        metrics: [{ k:"Rủi ro cao", v:"2 cần xử lý", positive:false }, { k:"Cơ hội mới", v:"3 phát hiện" }] },
      { agentName:"Einstein", label:"Đề xuất hành động", textColor:"text-emerald-300", bgColor:"bg-emerald-500/8", borderColor:"border-emerald-500/20",
        text: "Báo cáo tổng hợp Confidence 90/100. 4 hành động ưu tiên xác định theo impact/effort matrix, sẵn sàng triển khai.",
        metrics: [{ k:"Confidence", v:"90/100", positive:true }, { k:"Hành động", v:"4 ưu tiên cao" }] },
    ],
    finalAnswerIntro: `Biệt đội đã hoàn tất phân tích chuyên sâu yêu cầu của bạn. Đây là kết quả và đề xuất toàn diện:`,
    actionItems: [
      "Triển khai ngay 2 hành động ưu tiên cao nhất theo impact/effort matrix",
      "Thiết lập hệ thống monitoring cho 2 rủi ro đã xác định",
      "Lên kế hoạch khai thác 3 cơ hội mới trong 30–60 ngày tới",
    ],
  };
  void lq; // suppress unused warning
}

// ── Timing ────────────────────────────────────────────────────────────────────

const STEP_DUR           = 1300; // ms between two step-completions within one agent
const FIRST_STEP_DELAY   = 900;  // ms from an agent starting to its first completed step
const HANDOFF_DUR        = 1200; // ms a handoff/fan-in takes before dependents start
const RERUN_THINK_DELAY  = 900;  // ms an agent "reads" a chat request before re-running
const FINAL_REPORT_DELAY = 2500; // ms after everything finishes before the report shows

// ── Dependencies ──────────────────────────────────────────────────────────────
// An agent depends on every agent of the closest earlier stage. Agents sharing a stage
// never depend on each other, which is what lets them run in parallel.

function dependenciesOf(pipeline: PipelineAgent[], i: number): number[] {
  const own = pipeline[i]!.stage;
  const earlier = pipeline.map(p => p.stage).filter(s => s < own);
  if (!earlier.length) return [];
  const prev = Math.max(...earlier);
  return pipeline.map((_, j) => j).filter(j => pipeline[j]!.stage === prev);
}

function dependentsOf(pipeline: PipelineAgent[], i: number): number[] {
  return pipeline.map((_, j) => j).filter(j => dependenciesOf(pipeline, j).includes(i));
}

/** Every agent whose result is (transitively) built on agent i's result. */
function downstreamOf(pipeline: PipelineAgent[], i: number): number[] {
  const seen = new Set<number>();
  const queue = dependentsOf(pipeline, i);
  while (queue.length) {
    const j = queue.shift()!;
    if (seen.has(j)) continue;
    seen.add(j);
    queue.push(...dependentsOf(pipeline, j));
  }
  return [...seen].sort((a, b) => a - b);
}

// ── Runner ────────────────────────────────────────────────────────────────────

type AgentRunStatus = "waiting" | "running" | "done" | "stale";

interface AgentRun {
  status: AgentRunStatus;
  stepsDone: number;
  runCount: number;
  /** Chat requests the user sent this agent, oldest first. */
  requests: string[];
  /** Why the current/next run happens: "user", or the name of the upstream agent that changed. */
  trigger?: string;
  /** Shown next to the output once a re-run finishes. */
  note?: string;
}

interface ChatMsg { role: "user" | "agent"; text: string }
interface Handoff { from: number[]; to: number[] }

interface SwarmRuntime {
  runs: AgentRun[];
  handoff: Handoff | null;
  /** How many times every agent has reached "done" at once — 0 until the first full pass. */
  completedRounds: number;
  chats: Record<number, ChatMsg[]>;
  rerun: (idx: number, request: string) => void;
}

function useSwarmRunner(pipeline: PipelineAgent[], started: boolean): SwarmRuntime {
  const [runs, setRuns] = useState<AgentRun[]>(() => pipeline.map(() => ({ status: "waiting", stepsDone: 0, runCount: 0, requests: [] })));
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [completedRounds, setCompletedRounds] = useState(0);
  const [chats, setChats] = useState<Record<number, ChatMsg[]>>({});

  // Timer callbacks read and write through the ref so they never act on a stale snapshot.
  const runsRef = useRef(runs);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>[]>());
  const loose = useRef<ReturnType<typeof setTimeout>[]>([]);
  const startedRef = useRef(false);

  const commit = (update: (prev: AgentRun[]) => AgentRun[]) => {
    runsRef.current = update(runsRef.current);
    setRuns(runsRef.current);
  };
  const patch = (i: number, p: Partial<AgentRun>) => commit(prev => prev.map((r, j) => j === i ? { ...r, ...p } : r));
  const say = (i: number, msg: ChatMsg) => setChats(prev => ({ ...prev, [i]: [...(prev[i] ?? []), msg] }));
  const clearAgent = (i: number) => { timers.current.get(i)?.forEach(clearTimeout); timers.current.delete(i); };

  const finishAgent = (i: number) => {
    const run = runsRef.current[i]!;
    if (run.runCount > 1 && run.trigger) {
      const fromUser = run.trigger === "user";
      patch(i, {
        trigger: undefined,
        note: fromUser ? `Điều chỉnh theo yêu cầu: "${run.requests[run.requests.length - 1]}"` : `Cập nhật theo kết quả mới của ${run.trigger}`,
      });
      say(i, { role: "agent", text: fromUser ? "Xong — đã cập nhật kết quả theo yêu cầu của bạn." : `Đã chạy lại vì ${run.trigger} vừa cập nhật kết quả đầu vào.` });
    }

    const ready = dependentsOf(pipeline, i).filter(d => {
      const s = runsRef.current[d]!.status;
      return (s === "waiting" || s === "stale") && dependenciesOf(pipeline, d).every(k => runsRef.current[k]!.status === "done");
    });
    if (ready.length) {
      setHandoff({ from: dependenciesOf(pipeline, ready[0]!), to: ready });
      ready.forEach(d => {
        clearAgent(d);
        timers.current.set(d, [setTimeout(() => { setHandoff(null); startAgent(d); }, HANDOFF_DUR)]);
      });
    }

    if (runsRef.current.every(r => r.status === "done")) setCompletedRounds(c => c + 1);
  };

  const startAgent = (i: number) => {
    clearAgent(i);
    const n = pipeline[i]!.steps.length;
    commit(prev => prev.map((r, j) => j === i ? { ...r, status: "running", stepsDone: 0, runCount: r.runCount + 1 } : r));
    timers.current.set(i, pipeline[i]!.steps.map((_, s) => setTimeout(() => {
      const last = s + 1 >= n;
      patch(i, { stepsDone: s + 1, status: last ? "done" : "running" });
      if (last) finishAgent(i);
    }, FIRST_STEP_DELAY + s * STEP_DUR)));
  };

  useEffect(() => {
    if (!started || startedRef.current) return;
    startedRef.current = true;
    pipeline.forEach((_, i) => { if (dependenciesOf(pipeline, i).length === 0) startAgent(i); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  useEffect(() => () => {
    timers.current.forEach(ts => ts.forEach(clearTimeout));
    loose.current.forEach(clearTimeout);
  }, []);

  const rerun = (i: number, request: string) => {
    if (runsRef.current[i]?.status !== "done") return;
    const down = downstreamOf(pipeline, i);
    [i, ...down].forEach(clearAgent);
    setHandoff(null);
    const name = pipeline[i]!.agent.name;
    commit(prev => prev.map((r, j) =>
      j === i ? { ...r, status: "running", stepsDone: 0, requests: [...r.requests, request], trigger: "user" } :
      down.includes(j) ? { ...r, status: "stale", trigger: name } : r));

    say(i, { role: "user", text: request });
    const downNames = down.map(j => pipeline[j]!.agent.name);
    loose.current.push(setTimeout(() => say(i, {
      role: "agent",
      text: `Đã nhận. Tôi chạy lại ${pipeline[i]!.steps.length} bước với điều chỉnh này` +
        (downNames.length ? `, sau đó chuyển kết quả mới cho ${downNames.join(", ")}.` : " — không agent nào khác phụ thuộc vào kết quả của tôi."),
    }), 500));
    timers.current.set(i, [setTimeout(() => startAgent(i), RERUN_THINK_DELAY)]);
  };

  return { runs, handoff, completedRounds, chats, rerun };
}

function stepSet(n: number): Set<number> {
  return new Set(Array.from({ length: n }, (_, i) => i));
}

/** Whether any stage has more than one agent — i.e. this pipeline has a parallel wave. */
function hasParallelStage(pipeline: PipelineAgent[]): boolean {
  const counts = new Map<number, number>();
  pipeline.forEach(p => counts.set(p.stage, (counts.get(p.stage) ?? 0) + 1));
  return [...counts.values()].some(n => n > 1);
}

function flowLabel(pipeline: PipelineAgent[]): string {
  return hasParallelStage(pipeline) ? "Luồng xử lý song song + tổng hợp" : "Luồng xử lý tuần tự";
}

function stageCount(pipeline: PipelineAgent[]): number {
  return new Set(pipeline.map(p => p.stage)).size;
}

type SwarmPhase = "carousel" | "selecting" | "executing";

function runIndices(runs: AgentRun[], status: AgentRunStatus): number[] {
  return runs.map((r, i) => r.status === status ? i : -1).filter(i => i >= 0);
}

// ── Carousel card ─────────────────────────────────────────────────────────────

function CarouselCard({ agent, isPicked }: { agent: AgentData; isPicked: boolean }) {
  return (
    <div className="relative flex-none flex flex-col items-center gap-2 p-3 rounded-xl border transition-all duration-500"
      style={{ width:112, background:`linear-gradient(145deg,${agent.c.bg}cc,${agent.c.bg}66)`,
        borderColor: isPicked ? "rgba(139,92,246,0.6)" : "rgba(255,255,255,0.06)",
        boxShadow: isPicked ? "0 0 20px rgba(139,92,246,0.3),inset 0 0 20px rgba(139,92,246,0.05)" : "none" }}>
      <AnimatePresence>
        {isPicked && (
          <motion.div initial={{ opacity:0,y:-6,scale:0.7 }} animate={{ opacity:1,y:0,scale:1 }}
            transition={{ type:"spring",stiffness:400,damping:20 }}
            className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[7px] px-2 py-0.5 rounded-full bg-violet-600 text-white font-bold tracking-wider whitespace-nowrap z-10"
            style={{ boxShadow:"0 0 8px rgba(139,92,246,0.6)" }}>✓ ĐÃ MỜI</motion.div>
        )}
      </AnimatePresence>
      <div className="w-10 h-10 rounded-xl overflow-hidden" style={{ background:agent.c.bg }}>
        <PixelAvatar p={agent.p} c={agent.c} size={40}/>
      </div>
      <p className={`text-[10px] font-semibold truncate w-full text-center transition-colors duration-500 ${isPicked?"text-violet-300":"text-white"}`}>{agent.name}</p>
      <p className="text-[8px] text-[#4b5563] truncate w-full text-center">{agent.role}</p>
      {isPicked && <motion.div animate={{ opacity:[0.4,0.8,0.4],scale:[1,1.04,1] }} transition={{ duration:1.8,repeat:Infinity }}
        className="absolute inset-0 rounded-xl border-2 border-violet-500/50 pointer-events-none"/>}
    </div>
  );
}

// ── Marquee ───────────────────────────────────────────────────────────────────

function Marquee({ pickedIds }: { pickedIds: Set<string> }) {
  const track = [...AGENTS, ...AGENTS];
  return (
    <>
      <style>{`@keyframes lumi-scroll{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}.lumi-track{animation:lumi-scroll 22s linear infinite}`}</style>
      <div className="overflow-hidden w-full relative">
        <div className="absolute left-0 top-0 bottom-0 w-14 bg-gradient-to-r from-[#0a0b10] to-transparent z-10 pointer-events-none"/>
        <div className="absolute right-0 top-0 bottom-0 w-14 bg-gradient-to-l from-[#0a0b10] to-transparent z-10 pointer-events-none"/>
        <div className="lumi-track flex gap-3 py-5" style={{ width:"max-content" }}>
          {track.map((agent,i) => <CarouselCard key={`${agent.id}-${i}`} agent={agent} isPicked={pickedIds.has(agent.id)}/>)}
        </div>
      </div>
    </>
  );
}

// ── Pipeline node + connector ─────────────────────────────────────────────────

type NodeStatus = "waiting" | "active" | "done";
type ConnState  = "idle" | "handoff" | "done" | "parallel";

function PipelineNode({ pa, status, isHandingOff, onClick, isViewing }: { pa: PipelineAgent; status: NodeStatus; isHandingOff: boolean; onClick?: () => void; isViewing?: boolean }) {
  const { agent } = pa;
  const clickable = (status === "done" || status === "active") && !!onClick;
  return (
    <div
      className={`flex flex-col items-center gap-1.5 flex-none relative ${clickable ? "cursor-pointer group" : ""}`}
      style={{ width:72 }}
      onClick={() => clickable && onClick?.()}
    >
      <div className="relative">
        <motion.div animate={status==="active"?{scale:[1,1.06,1]}:{scale:1}} transition={{ duration:1.8,repeat:Infinity }}
          className={`w-10 h-10 rounded-xl overflow-hidden transition-opacity duration-150 ${clickable ? "group-hover:opacity-80" : ""}`}
          style={{ background:agent.c.bg,
            boxShadow: isViewing?"0 0 0 2px rgba(139,92,246,0.9),0 0 14px rgba(139,92,246,0.5)":
              status==="active"?"0 0 0 2px rgba(139,92,246,0.8),0 0 12px rgba(139,92,246,0.4)":
              status==="done"?"0 0 0 2px rgba(52,211,153,0.5)":"0 0 0 1px rgba(255,255,255,0.06)" }}>
          <PixelAvatar p={agent.p} c={agent.c} size={40}/>
        </motion.div>
        <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-[#0a0b10] flex items-center justify-center"
          style={{ background:status==="done"?"#34d399":status==="active"?"#8b5cf6":"#1e2235" }}>
          {status==="done" && <CheckCircle2 size={9} className="text-[#0a0b10]" style={{ strokeWidth:3 }}/>}
          {status==="active" && <motion.div animate={{ scale:[0.7,1,0.7] }} transition={{ duration:1,repeat:Infinity }} className="w-1.5 h-1.5 rounded-full bg-white"/>}
          {status==="waiting" && <div className="w-1.5 h-1.5 rounded-full bg-[#374151]"/>}
        </div>
        {isHandingOff && <motion.div animate={{ scale:[1,1.8,2.4],opacity:[0.7,0.3,0] }} transition={{ duration:0.6,repeat:Infinity }}
          className="absolute inset-0 rounded-xl bg-violet-500 pointer-events-none"/>}
        {clickable && !isViewing && (
          <div className="absolute inset-0 rounded-xl ring-2 ring-violet-500/0 group-hover:ring-violet-500/50 transition-all duration-150 pointer-events-none"/>
        )}
      </div>
      <p className={`text-[9px] font-semibold text-center truncate w-full ${
        isViewing?"text-violet-300":status==="active"?"text-violet-300":status==="done"?"text-emerald-400":"text-[#374151]"}`}>{agent.name}</p>
      <p className="text-[8px] text-[#2d3148] text-center truncate w-full">{pa.title.split(" ")[0]}</p>
      {clickable && (
        <span className={`text-[7px] transition-colors duration-150 ${isViewing ? "text-violet-400" : "text-[#2d3148] group-hover:text-violet-400/70"}`}>
          {isViewing ? "đang xem" : "xem chi tiết"}
        </span>
      )}
    </div>
  );
}

function PipelineConnector({ state }: { state: ConnState }) {
  if (state === "parallel") {
    // Two agents in the same stage — not a handoff, just "runs alongside".
    return (
      <div className="flex-1 flex flex-col items-center justify-center self-center gap-0.5" style={{ paddingBottom:"18px", width: 20 }}>
        <div className="w-px h-3 bg-violet-500/25"/>
        <span className="text-[7px] text-violet-500/50 leading-none">∥</span>
        <div className="w-px h-3 bg-violet-500/25"/>
      </div>
    );
  }
  return (
    <>
      <style>{`@keyframes lumi-pkt{0%{left:-6px;opacity:1}85%{opacity:1}100%{left:calc(100% + 6px);opacity:0}}.lumi-pkt{animation:lumi-pkt .65s ease-in-out forwards}`}</style>
      <div className="flex-1 flex items-center self-center relative" style={{ paddingBottom:"18px" }}>
        <div className="w-full h-px relative overflow-visible">
          <div className={`w-full h-full transition-colors duration-500 ${state==="done"?"bg-emerald-500/40":"bg-[#1e2235]"}`}/>
          {state==="handoff" && <motion.div className="absolute inset-y-0 left-0 bg-gradient-to-r from-violet-600 via-violet-400 to-transparent"
            initial={{ width:"0%" }} animate={{ width:"100%" }} transition={{ duration:0.65,ease:"easeInOut" }}/>}
        </div>
        {state==="handoff" && <div className="lumi-pkt absolute w-2.5 h-2.5 rounded-full bg-violet-500 top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ marginBottom:"18px",boxShadow:"0 0 10px rgba(139,92,246,1),0 0 20px rgba(139,92,246,0.5)" }}/>}
        <div className={`absolute right-0 flex-none transition-colors duration-500 ${
          state==="done"?"text-emerald-500/60":state==="handoff"?"text-violet-500":"text-[#1e2235]"}`}>
          <svg width="6" height="8" viewBox="0 0 6 8" fill="currentColor"><path d="M0 0 L6 4 L0 8 Z"/></svg>
        </div>
      </div>
    </>
  );
}

function PipelineBar({ pipeline, activeIndices, completedSet, handoffStage, onClickAgent, viewingAgentIdx, focusedIdx }: { pipeline: PipelineAgent[]; activeIndices: number[]; completedSet: Set<number>; handoffStage: number|null; onClickAgent?: (idx: number) => void; viewingAgentIdx?: number|null; focusedIdx?: number|null }) {
  return (
    <div className="flex items-start gap-0 px-6 pt-4 pb-2">
      {pipeline.map((pa,i) => {
        const status: NodeStatus = completedSet.has(i)?"done":activeIndices.includes(i)?"active":"waiting";
        const isHandingOff = handoffStage !== null && pa.stage === handoffStage;
        const isBoundary = i<pipeline.length-1 && pa.stage !== pipeline[i+1].stage;
        const stageDone = i<pipeline.length-1 && pipeline.every((p,k) => p.stage !== pa.stage || completedSet.has(k));
        const connState: ConnState = !isBoundary
          ? "parallel"
          : (stageDone && handoffStage!==pa.stage) ? "done" : handoffStage===pa.stage ? "handoff" : "idle";
        return (
          <div key={i} className="flex items-center flex-1">
            <PipelineNode
              pa={pa} status={status} isHandingOff={isHandingOff}
              onClick={(completedSet.has(i) || activeIndices.includes(i)) ? () => onClickAgent?.(i) : undefined}
              isViewing={viewingAgentIdx === i || (focusedIdx === i && status === "active" && viewingAgentIdx == null)}
            />
            {i<pipeline.length-1 && <PipelineConnector state={connState}/>}
          </div>
        );
      })}
    </div>
  );
}

// ── Task step + stream output ─────────────────────────────────────────────────

function StepDetailView({ detail }: { detail: StepDetail }) {
  return (
    <div className="ml-5 mt-1.5 mb-2 space-y-2">
      {detail.summary && (
        <p className="text-[10px] text-[#9ca3af] leading-relaxed">{detail.summary}</p>
      )}
      {detail.links && (
        <div className="space-y-1.5">
          {detail.links.map((l, i) => (
            <div key={i} className="flex items-start gap-2 px-2.5 py-2 rounded-lg bg-[#0d0e14] border border-[#ffffff06]">
              <div className="w-4 h-4 rounded bg-violet-500/15 flex items-center justify-center flex-none mt-0.5">
                <Search size={8} className="text-violet-400"/>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-medium text-blue-400 truncate">{l.title}</p>
                <p className="text-[8px] text-[#4b5563]">{l.domain}</p>
                <p className="text-[9px] text-[#6b7280] mt-0.5 leading-relaxed line-clamp-2">{l.snippet}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      {detail.table && (
        <div className="rounded-lg overflow-hidden border border-[#ffffff08]">
          <div className="grid bg-[#0d0e14] border-b border-[#ffffff08]" style={{ gridTemplateColumns: `repeat(${detail.table.headers.length},1fr)` }}>
            {detail.table.headers.map((h, i) => (
              <div key={i} className="px-2 py-1.5 text-[8px] font-semibold text-[#6b7280] uppercase tracking-wider">{h}</div>
            ))}
          </div>
          {detail.table.rows.map((row, ri) => (
            <div key={ri} className={`grid border-b border-[#ffffff05] last:border-0 ${ri % 2 === 0 ? "bg-[#080910]" : "bg-[#0a0b12]"}`}
              style={{ gridTemplateColumns: `repeat(${detail.table!.headers.length},1fr)` }}>
              {row.map((cell, ci) => (
                <div key={ci} className="px-2 py-1.5 text-[9px] text-[#9ca3af]">{cell}</div>
              ))}
            </div>
          ))}
        </div>
      )}
      {detail.items && (
        <div className="flex flex-wrap gap-1.5">
          {detail.items.map((item, i) => (
            <div key={i} className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0d0e14] border border-[#ffffff08]">
              <span className="text-[8px] text-[#4b5563]">{item.label}</span>
              <span className={`text-[9px] font-bold font-mono ${item.positive === true ? "text-emerald-400" : item.positive === false ? "text-amber-400" : "text-[#9ca3af]"}`}>{item.value}</span>
            </div>
          ))}
        </div>
      )}
      {detail.note && (
        <p className="text-[9px] text-violet-400/70 italic">{detail.note}</p>
      )}
    </div>
  );
}

function TaskStep({ label, status, detail }: { label:string; status:"pending"|"running"|"done"; detail?: StepDetail }) {
  const [open, setOpen] = useState(false);
  const canOpen = status === "done" && !!detail;
  return (
    <div>
      <div
        className={`flex items-start gap-2 ${canOpen ? "cursor-pointer group rounded-md px-1.5 -mx-1.5 hover:bg-white/[0.03] transition-colors" : ""}`}
        onClick={() => canOpen && setOpen(o => !o)}
      >
        <div className="flex-none mt-0.5">
          {status==="done" ? <motion.div initial={{ scale:0 }} animate={{ scale:1 }} transition={{ type:"spring",stiffness:500 }}><CheckCircle2 size={11} className="text-emerald-400"/></motion.div>
            : status==="running" ? <Loader2 size={11} className="text-violet-400 animate-spin"/>
            : <Circle size={11} className="text-[#2d3148]"/>}
        </div>
        <span className={`flex-1 text-[11px] leading-tight transition-colors duration-300 ${
          status==="done"?"text-[#4b5563] line-through decoration-[#2d3148]":
          status==="running"?"text-white font-medium":"text-[#2d3148]"}`}>{label}</span>
        {canOpen && (
          <motion.div animate={{ rotate: open ? 90 : 0 }} transition={{ duration: 0.18 }}
            className="flex-none text-[#2d3148] group-hover:text-violet-400 transition-colors mt-0.5">
            <ArrowRight size={9}/>
          </motion.div>
        )}
      </div>
      <AnimatePresence>
        {open && detail && (
          <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }} exit={{ opacity:0, height:0 }}
            transition={{ duration:0.2 }}>
            <StepDetailView detail={detail}/>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StreamOutput({ text, go }: { text:string; go:boolean }) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    if (!go) return;
    let i = 0;
    const iv = setInterval(() => { i++; setShown(text.slice(0,i)); if(i>=text.length) clearInterval(iv); }, 16);
    return () => clearInterval(iv);
  }, [go, text]);
  if (!go && !shown) return null;
  return (
    <motion.div initial={{ opacity:0,y:4 }} animate={{ opacity:1,y:0 }} className="mt-3 px-3 py-2.5 rounded-lg bg-[#080910] border border-emerald-500/20">
      <div className="flex items-center gap-1.5 mb-1.5">
        <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" style={{ boxShadow:"0 0 5px #34d399" }}/>
        <span className="text-[9px] text-[#4b5563] uppercase tracking-wider">Output</span>
      </div>
      <p className="text-[11px] text-emerald-400 font-mono leading-relaxed">
        {shown}
        {shown.length < text.length && <motion.span animate={{ opacity:[1,0] }} transition={{ duration:0.5,repeat:Infinity }}>▋</motion.span>}
      </p>
    </motion.div>
  );
}

// ── Handoff banner ────────────────────────────────────────────────────────────

function AvatarCluster({ agents }: { agents: PipelineAgent[] }) {
  return (
    <div className="flex items-center flex-none" style={{ marginRight: agents.length > 1 ? 6 : 0 }}>
      {agents.map((pa, i) => (
        <div key={pa.agent.id} className="w-5 h-5 rounded-md overflow-hidden flex-none border border-[#0f1117]"
          style={{ background:pa.agent.c.bg, marginLeft: i===0?0:-8, zIndex: agents.length-i }}>
          <PixelAvatar p={pa.agent.p} c={pa.agent.c} size={20}/>
        </div>
      ))}
    </div>
  );
}

function joinNames(agents: PipelineAgent[]): string {
  const names = agents.map(a => a.agent.name);
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0,-1).join(", ")} & ${names[names.length-1]}`;
}

/** Fan-in banner: every agent in the completed stage hands its result to every agent in the next stage. */
function HandoffBanner({ from, to }: { from: PipelineAgent[]; to: PipelineAgent[] }) {
  return (
    <motion.div initial={{ opacity:0,y:-8,scale:0.95 }} animate={{ opacity:1,y:0,scale:1 }} exit={{ opacity:0,y:8,scale:0.95 }}
      transition={{ duration:0.3,ease:[0.16,1,0.3,1] }}
      className="mx-4 mb-3 px-3 py-2 rounded-lg bg-violet-500/10 border border-violet-500/25 flex items-center gap-2.5">
      <AvatarCluster agents={from}/>
      <ArrowRight size={11} className="text-violet-400 flex-none"/>
      <AvatarCluster agents={to}/>
      <p className="text-[10px] text-violet-300 font-medium flex-1 truncate">
        <span className="text-white">{joinNames(from)}</span> đang bàn giao kết quả sang <span className="text-white">{joinNames(to)}</span>...
      </p>
      <motion.span animate={{ opacity:[0.4,1,0.4] }} transition={{ duration:0.6,repeat:Infinity }} className="text-[9px] text-violet-400 font-medium flex-none">BÀN GIAO</motion.span>
    </motion.div>
  );
}

// ── Active agent panel ────────────────────────────────────────────────────────

function ActiveAgentPanel({ pa, stepsDone }: { pa: PipelineAgent; stepsDone: Set<number> }) {
  const [outputGo, setOutputGo] = useState(false);
  const allDone = stepsDone.size >= pa.steps.length;
  const runningStep = pa.steps.findIndex((_,i) => !stepsDone.has(i));

  useEffect(() => {
    setOutputGo(false);
    if (allDone) { const t = setTimeout(() => setOutputGo(true), 300); return () => clearTimeout(t); }
  }, [allDone]);

  return (
    <motion.div key={pa.agent.id} initial={{ x:30,opacity:0 }} animate={{ x:0,opacity:1 }} exit={{ x:-30,opacity:0 }}
      transition={{ duration:0.35,ease:[0.16,1,0.3,1] }} className="flex gap-4 px-5 flex-1 min-h-0">
      <div className="flex flex-col items-center gap-2 flex-none">
        <motion.div animate={!allDone?{y:[0,-3,0]}:{y:0}} transition={{ duration:2.2,repeat:Infinity,ease:"easeInOut" }}
          className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-violet-500/30"
          style={{ background:pa.agent.c.bg,boxShadow:"0 0 20px rgba(139,92,246,0.2)" }}>
          <PixelAvatar p={pa.agent.p} c={pa.agent.c} size={56}/>
        </motion.div>
        <p className="text-[10px] font-bold text-white text-center">{pa.agent.name}</p>
        <p className="text-[8px] text-[#4b5563] text-center leading-tight">{pa.agent.role}</p>
        <AnimatePresence mode="wait">
          {!allDone
            ? <motion.div key="live" initial={{ scale:0 }} animate={{ scale:1 }} exit={{ scale:0 }}
                className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/25">
                <motion.div animate={{ opacity:[0.5,1,0.5] }} transition={{ duration:1,repeat:Infinity }} className="w-1.5 h-1.5 rounded-full bg-violet-400"/>
                <span className="text-[8px] text-violet-300 font-bold">LIVE</span>
              </motion.div>
            : <motion.div key="done" initial={{ scale:0 }} animate={{ scale:1 }} exit={{ scale:0 }}
                className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25">
                <CheckCircle2 size={9} className="text-emerald-400"/>
                <span className="text-[8px] text-emerald-400 font-bold">DONE</span>
              </motion.div>
          }
        </AnimatePresence>
      </div>
      <div className="flex-1 min-w-0 flex flex-col overflow-y-auto" style={{ scrollbarWidth:"none" }}>
        <p className="text-[12px] font-semibold text-white mb-3 leading-tight">{pa.title}</p>
        <div className="space-y-2.5 mb-2">
          {pa.steps.map((step,i) => (
            <TaskStep key={i} label={step} status={stepsDone.has(i)?"done":i===runningStep?"running":"pending"} detail={pa.stepDetails?.[i]}/>
          ))}
        </div>
        <StreamOutput text={pa.output} go={outputGo}/>
      </div>
    </motion.div>
  );
}

// ── Result chip ───────────────────────────────────────────────────────────────

function ResultChip({ pa, index, onClick }: { pa: PipelineAgent; index: number; onClick?: () => void }) {
  return (
    <motion.div initial={{ opacity:0,scale:0.7,x:-8 }} animate={{ opacity:1,scale:1,x:0 }}
      transition={{ delay:index*0.08,type:"spring",stiffness:350,damping:22 }}
      onClick={onClick}
      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0d0e14] border border-emerald-500/20 flex-none transition-colors duration-150 ${onClick ? "cursor-pointer hover:bg-[#141520] hover:border-violet-500/30" : ""}`}>
      <CheckCircle2 size={9} className="text-emerald-400 flex-none"/>
      <div className="w-4 h-4 rounded-md overflow-hidden flex-none" style={{ background:pa.agent.c.bg }}>
        <PixelAvatar p={pa.agent.p} c={pa.agent.c} size={16}/>
      </div>
      <span className="text-[9px] text-[#9ca3af] max-w-[100px] truncate">{pa.resultChip}</span>
    </motion.div>
  );
}

// ── Final report canvas (right panel) ─────────────────────────────────────────

function FinalReportCanvas({ pipeline, actionItems, confidenceScore, onClickAgent }: { pipeline: PipelineAgent[]; actionItems: string[]; confidenceScore: string; onClickAgent?: (idx: number) => void }) {
  return (
    <motion.div initial={{ opacity:0,y:16,scale:0.98 }} animate={{ opacity:1,y:0,scale:1 }}
      transition={{ duration:0.5,ease:[0.16,1,0.3,1] }}
      className="h-full overflow-y-auto px-5 py-4 space-y-3" style={{ scrollbarWidth:"none" }}>
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/20 to-violet-500/20 border border-emerald-500/25 flex items-center justify-center flex-none">
          <Sparkles size={15} className="text-emerald-400"/>
        </div>
        <div className="flex-1">
          <p className="text-[13px] font-bold text-white leading-tight">Kết quả tổng hợp hoàn chỉnh</p>
          <p className="text-[9px] text-[#6b7280]">{pipeline.length}/{pipeline.length} agent · {flowLabel(pipeline)}</p>
        </div>
        <motion.div initial={{ scale:0.6,opacity:0 }} animate={{ scale:1,opacity:1 }} transition={{ delay:0.3,type:"spring",stiffness:400,damping:22 }}
          className="flex flex-col items-center px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20"
          style={{ boxShadow:"0 0 16px rgba(52,211,153,0.15)" }}>
          <span className="text-[18px] font-bold font-mono text-emerald-400 leading-tight">{confidenceScore.split("/")[0]}</span>
          <span className="text-[7px] text-emerald-400/60 uppercase tracking-wider">/{confidenceScore.split("/")[1]}</span>
        </motion.div>
      </div>

      {/* Agent results */}
      <div className="space-y-2">
        {pipeline.map((pa, i) => (
          <motion.div key={i} initial={{ opacity:0,x:10 }} animate={{ opacity:1,x:0 }}
            transition={{ delay: 0.1 + i*0.1 }}
            onClick={() => onClickAgent?.(i)}
            className={`flex items-start gap-2.5 px-3 py-2.5 rounded-xl bg-[#0d0e14] border border-emerald-500/10 transition-colors duration-150 ${onClickAgent ? "cursor-pointer hover:bg-[#141520] hover:border-violet-500/25" : ""}`}>
            <div className="w-7 h-7 rounded-xl overflow-hidden flex-none mt-0.5" style={{ background:pa.agent.c.bg }}>
              <PixelAvatar p={pa.agent.p} c={pa.agent.c} size={28}/>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="text-[10px] font-semibold text-emerald-400">{pa.agent.name}</span>
                <span className="text-[8px] text-[#374151]">·</span>
                <span className="text-[9px] text-[#4b5563] truncate">{pa.title}</span>
              </div>
              <p className="text-[10px] text-[#9ca3af] leading-relaxed">{pa.output}</p>
            </div>
            {onClickAgent
              ? <ArrowRight size={11} className="text-[#374151] flex-none mt-1 group-hover:text-violet-400"/>
              : <CheckCircle2 size={11} className="text-emerald-400 flex-none mt-1"/>
            }
          </motion.div>
        ))}
      </div>

      {/* Action items */}
      <motion.div initial={{ opacity:0,y:8 }} animate={{ opacity:1,y:0 }} transition={{ delay:0.6 }}
        className="p-3 rounded-xl bg-[#0a0b14] border border-violet-500/15">
        <div className="flex items-center gap-1.5 mb-2.5">
          <Zap size={10} className="text-violet-400"/>
          <span className="text-[10px] font-semibold text-violet-300">Hành động tiếp theo</span>
        </div>
        <div className="space-y-2">
          {actionItems.map((action, i) => (
            <div key={i} className="flex items-start gap-2">
              <div className="w-4 h-4 rounded-md bg-violet-500/15 border border-violet-500/20 flex items-center justify-center flex-none mt-0.5">
                <span className="text-[8px] text-violet-400 font-bold">{i+1}</span>
              </div>
              <p className="text-[10px] text-[#9ca3af] leading-relaxed">{action}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Agent detail panel (right panel, on agent click) ─────────────────────────

function AgentDetailPanel({ pa, onClose }: { pa: PipelineAgent; onClose: () => void }) {
  return (
    <motion.div
      key={pa.agent.id + "-detail"}
      initial={{ opacity:0, x:20 }} animate={{ opacity:1, x:0 }} exit={{ opacity:0, x:20 }}
      transition={{ duration:0.3, ease:[0.16,1,0.3,1] }}
      className="h-full overflow-y-auto px-5 py-4 space-y-3" style={{ scrollbarWidth:"none" }}>
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={onClose}
          className="w-7 h-7 rounded-lg bg-[#1a1d2e] border border-[#ffffff0a] flex items-center justify-center text-[#6b7280] hover:text-white hover:border-violet-500/30 transition-colors flex-none">
          <ArrowLeft size={12}/>
        </button>
        <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-emerald-500/30 flex-none"
          style={{ background:pa.agent.c.bg, boxShadow:"0 0 16px rgba(52,211,153,0.12)" }}>
          <PixelAvatar p={pa.agent.p} c={pa.agent.c} size={48}/>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-bold text-white leading-tight">{pa.agent.name}</p>
          <p className="text-[10px] text-[#4b5563]">{pa.agent.role}</p>
        </div>
        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/25 flex-none">
          <CheckCircle2 size={9} className="text-emerald-400"/>
          <span className="text-[8px] text-emerald-400 font-bold">HOÀN TẤT</span>
        </div>
      </div>

      {/* Task title */}
      <div className="px-3 py-2.5 rounded-xl bg-[#0d0e14] border border-[#ffffff08]">
        <p className="text-[9px] text-[#374151] uppercase tracking-wider mb-1">Nhiệm vụ</p>
        <p className="text-[12px] font-semibold text-white leading-snug">{pa.title}</p>
      </div>

      {/* Steps */}
      <div className="space-y-2">
        <p className="text-[9px] text-[#374151] uppercase tracking-wider px-0.5">Các bước thực hiện</p>
        {pa.steps.map((step, i) => (
          <motion.div key={i} initial={{ opacity:0, x:8 }} animate={{ opacity:1, x:0 }}
            transition={{ delay: 0.05 + i*0.06, duration:0.25 }}
            className="rounded-xl bg-[#0d0e14] border border-emerald-500/10 overflow-hidden">
            <div className="flex items-start gap-2.5 px-3 py-2.5">
              <motion.div initial={{ scale:0 }} animate={{ scale:1 }} transition={{ delay: 0.1+i*0.06, type:"spring", stiffness:500 }}>
                <CheckCircle2 size={11} className="text-emerald-400 flex-none mt-0.5"/>
              </motion.div>
              <p className="text-[11px] text-[#9ca3af] flex-1 leading-snug">{step}</p>
            </div>
            {pa.stepDetails?.[i] && (
              <div className="border-t border-[#ffffff05] px-3 pb-3 pt-2">
                <StepDetailView detail={pa.stepDetails[i]!}/>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Output */}
      <motion.div initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }}
        transition={{ delay:0.3, duration:0.3 }}
        className="px-3 py-2.5 rounded-xl bg-[#080910] border border-emerald-500/20">
        <div className="flex items-center gap-1.5 mb-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" style={{ boxShadow:"0 0 5px #34d399" }}/>
          <span className="text-[9px] text-[#4b5563] uppercase tracking-wider">Kết quả phân tích</span>
        </div>
        <p className="text-[11px] text-emerald-400 font-mono leading-relaxed">{pa.output}</p>
      </motion.div>
    </motion.div>
  );
}

// ── Executing section ─────────────────────────────────────────────────────────

function namesOf(pipeline: PipelineAgent[], idxs: number[]): string {
  return idxs.map(i => pipeline[i]!.agent.name).join(", ");
}

/** Names of the agents this one is still waiting on. */
function blockersOf(pipeline: PipelineAgent[], runs: AgentRun[], i: number): string {
  return namesOf(pipeline, dependenciesOf(pipeline, i).filter(k => runs[k]!.status !== "done"));
}

function WaitingAgentPanel({ pa, run, waitingOn }: { pa: PipelineAgent; run: AgentRun; waitingOn: string }) {
  const stale = run.status === "stale";
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 px-5 text-center">
      <div className="w-14 h-14 rounded-2xl overflow-hidden opacity-60" style={{ background:pa.agent.c.bg }}>
        <PixelAvatar p={pa.agent.p} c={pa.agent.c} size={56}/>
      </div>
      <div>
        <p className="text-[12px] font-semibold text-white">{pa.agent.name}</p>
        <p className="text-[10px] text-[#4b5563]">{pa.title}</p>
      </div>
      <p className={`flex items-center gap-1.5 text-[10px] ${stale ? "text-amber-400" : "text-[#6b7280]"}`}>
        {stale ? <RotateCcw size={11}/> : <Clock size={11}/>}
        {stale ? `Cần chạy lại — đang chờ ${waitingOn} cập nhật` : `Đang chờ ${waitingOn} hoàn tất`}
      </p>
      {stale && (
        <p className="max-w-sm text-[10px] text-[#4b5563] leading-relaxed">Kết quả hiện tại (sắp được thay): {pa.output}</p>
      )}
    </div>
  );
}

function AgentChatBox({ pa, run, messages, downstreamNames, waitingOn, onSend }: {
  pa: PipelineAgent; run: AgentRun; messages: ChatMsg[]; downstreamNames: string[]; waitingOn: string; onSend: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages.length]);

  const locked = run.status !== "done";
  const lockReason =
    run.status === "running" ? `${pa.agent.name} đang chạy — chờ hoàn tất để chat` :
    run.status === "stale"   ? `Đang chờ ${waitingOn} chạy lại xong` :
                               `Đang chờ ${waitingOn} hoàn tất`;

  const send = () => {
    const t = text.trim();
    if (!t || locked) return;
    onSend(t);
    setText("");
  };

  return (
    <div className="flex-none mx-5 mb-3 rounded-xl border border-[#ffffff0a] bg-[#0d0e14] overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-[#ffffff06]">
        <MessageSquare size={11} className="text-violet-400 flex-none"/>
        <span className="text-[10px] font-semibold text-white flex-none">Chat với {pa.agent.name}</span>
        <span className="text-[9px] text-[#4b5563] truncate flex-1 text-right">
          {downstreamNames.length
            ? `Gửi yêu cầu sẽ chạy lại ${pa.agent.name} → ${downstreamNames.join(", ")}`
            : `Chỉ ${pa.agent.name} chạy lại — không ảnh hưởng agent khác`}
        </span>
      </div>
      {messages.length > 0 && (
        <div ref={listRef} className="max-h-32 overflow-y-auto px-3 py-2 space-y-1.5" style={{ scrollbarWidth:"none" }}>
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <p className={`max-w-[85%] px-2.5 py-1.5 rounded-lg text-[10px] leading-snug ${
                m.role === "user" ? "bg-violet-600/80 text-white" : "bg-[#1a1d2e] text-[#d1d5db] border border-[#ffffff08]"}`}>{m.text}</p>
            </div>
          ))}
        </div>
      )}
      <div className="flex items-center gap-2 px-3 py-2 border-t border-[#ffffff06]">
        {locked && <Lock size={10} className="text-[#4b5563] flex-none"/>}
        <input
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === "Enter" && send()}
          disabled={locked}
          placeholder={locked ? lockReason : `Yêu cầu ${pa.agent.name} điều chỉnh kết quả...`}
          className="flex-1 min-w-0 bg-transparent text-[11px] text-white placeholder:text-[#4b5563] outline-none disabled:cursor-not-allowed"
        />
        <button onClick={send} disabled={locked || !text.trim()} title="Gửi"
          className="w-6 h-6 rounded-md bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center flex-none">
          <Send size={10} className="text-white"/>
        </button>
      </div>
    </div>
  );
}

interface ExecProps {
  pipeline: PipelineAgent[];
  actionItems: string[];
  confidenceScore: string;
  runs: AgentRun[];
  handoff: Handoff | null;
  chats: Record<number, ChatMsg[]>;
  onChat: (idx: number, text: string) => void;
  /** Set by an outside click (e.g. an agent row in the chat card) to force this panel to show that agent. */
  focusRequest?: { idx:number; nonce:number } | null;
}

function ExecutingSection({ pipeline, actionItems, confidenceScore, runs, handoff, chats, onChat, focusRequest }: ExecProps) {
  const [selectedIdx, setSelectedIdx] = useState<number|null>(null);
  const [showFinalReport, setShowFinalReport] = useState(false);
  const reportShownOnce = useRef(false);
  const lastLive = useRef<number|null>(null);

  const activeIndices = runIndices(runs, "running");
  const completedSet = new Set(runIndices(runs, "done"));
  const allDone = completedSet.size === pipeline.length;
  if (activeIndices[0] !== undefined) lastLive.current = activeIndices[0];

  useEffect(() => {
    if (!allDone) { setShowFinalReport(false); return; }
    const t = setTimeout(() => { setShowFinalReport(true); reportShownOnce.current = true; },
      reportShownOnce.current ? 600 : FINAL_REPORT_DELAY);
    return () => clearTimeout(t);
  }, [allDone]);

  useEffect(() => {
    if (focusRequest) setSelectedIdx(focusRequest.idx);
  }, [focusRequest]);

  const handleAgentClick = (idx: number) => setSelectedIdx(prev => prev === idx ? null : idx);

  // With nothing selected the panel follows the swarm: the live agent, then the final report.
  const shownIdx = selectedIdx ?? (showFinalReport ? null : (activeIndices[0] ?? lastLive.current));
  const shownRun = shownIdx !== null ? runs[shownIdx] : undefined;
  const handoffStage = handoff ? pipeline[handoff.from[0]!]!.stage : null;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <PipelineBar
        pipeline={pipeline} activeIndices={activeIndices} completedSet={completedSet} handoffStage={handoffStage}
        onClickAgent={handleAgentClick} viewingAgentIdx={selectedIdx} focusedIdx={shownIdx}
      />
      <div className="mx-5 border-t border-[#ffffff06] mb-3"/>
      <AnimatePresence>
        {handoff && selectedIdx === null && (
          <HandoffBanner from={handoff.from.map(i => pipeline[i]!)} to={handoff.to.map(i => pipeline[i]!)}/>
        )}
      </AnimatePresence>
      <div className="flex-1 min-h-0 overflow-hidden">
        <AnimatePresence mode="wait">
          {shownIdx !== null && shownRun ? (
            <motion.div key={`agent-${shownIdx}`} initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
              transition={{ duration:0.25 }} className="h-full flex flex-col">
              <div className="flex-1 min-h-0 flex overflow-hidden">
                {shownRun.status === "done" ? (
                  <div className="flex-1 min-w-0 h-full">
                    <AgentDetailPanel pa={pipeline[shownIdx]!} onClose={() => setSelectedIdx(null)}/>
                  </div>
                ) : shownRun.status === "running" ? (
                  <ActiveAgentPanel key={`${shownIdx}-${shownRun.runCount}`} pa={pipeline[shownIdx]!} stepsDone={stepSet(shownRun.stepsDone)}/>
                ) : (
                  <WaitingAgentPanel pa={pipeline[shownIdx]!} run={shownRun} waitingOn={blockersOf(pipeline, runs, shownIdx)}/>
                )}
              </div>
              <div className="pt-3">
                <AgentChatBox
                  pa={pipeline[shownIdx]!}
                  run={shownRun}
                  messages={chats[shownIdx] ?? []}
                  downstreamNames={downstreamOf(pipeline, shownIdx).map(j => pipeline[j]!.agent.name)}
                  waitingOn={blockersOf(pipeline, runs, shownIdx)}
                  onSend={text => onChat(shownIdx, text)}
                />
              </div>
            </motion.div>
          ) : showFinalReport ? (
            <motion.div key="final-report" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
              transition={{ duration:0.4 }} className="h-full">
              <FinalReportCanvas pipeline={pipeline} actionItems={actionItems} confidenceScore={confidenceScore} onClickAgent={handleAgentClick}/>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
      {!showFinalReport && (completedSet.size > 0 || activeIndices.length > 1) && (
        <div className="flex-none px-5 pb-3 flex items-center gap-2 min-h-[40px] overflow-x-auto">
          <span className="text-[9px] text-[#2d3148] uppercase tracking-wider flex-none">Hoàn tất</span>
          {[...completedSet].sort((a,b)=>a-b).map(i => <ResultChip key={i} pa={pipeline[i]!} index={i} onClick={() => handleAgentClick(i)}/>)}
          {activeIndices.length > 1 && (
            <span className="text-[9px] text-violet-400/70 flex-none ml-1">
              {activeIndices.length} agent đang chạy song song — bấm avatar để xem
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// ── Right panel ───────────────────────────────────────────────────────────────

interface RightPanelProps {
  pipeline: PipelineAgent[];
  actionItems: string[];
  confidenceScore: string;
  phase: SwarmPhase;
  pickedIds: Set<string>;
  runtime: SwarmRuntime;
  isPaused: boolean;
  focusRequest?: { idx:number; nonce:number } | null;
  onClose: () => void;
}

function RightPanel({ pipeline, actionItems, confidenceScore, phase, pickedIds, runtime, isPaused, focusRequest, onClose }: RightPanelProps) {
  const { runs } = runtime;
  const activeIndices = runIndices(runs, "running");
  const completedSet = new Set(runIndices(runs, "done"));
  const doneCount = completedSet.size;

  const activeNames = activeIndices.map(i => pipeline[i]!.agent.name);
  const statusLabel = phase==="carousel" ? "Khởi tạo biệt đội agent..." :
    phase==="selecting" ? "Đang phân tích & chọn agent..." :
    doneCount >= pipeline.length ? "Hoàn tất — tất cả tác vụ" :
    activeNames.length > 1 ? `${activeNames.join(", ")} đang xử lý song song` :
    activeNames.length === 1 ? `${activeNames[0]} đang xử lý` : "Đang bàn giao...";

  return (
    <div className="flex flex-col h-full w-full min-w-0 bg-[#0a0b10]">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#ffffff0a] flex-none">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-[#1a1d2e] border border-[#ffffff0a] flex items-center justify-center">
            <Monitor size={12} className="text-[#6b7280]"/>
          </div>
          <span className="text-[13px] font-semibold text-white">{"Lumi's Computer"}</span>
          <span className="text-[9px] text-[#4b5563]">· Xem chi tiết</span>
        </div>
        <button onClick={onClose} title="Thu gọn về card"
          className="w-7 h-7 rounded-lg bg-[#1a1d2e] border border-[#ffffff0a] flex items-center justify-center text-[#6b7280] hover:text-white hover:border-violet-500/30 transition-colors">
          <X size={13}/>
        </button>
      </div>
      {/* Status bar */}
      <div className="flex items-center gap-2.5 px-5 py-2 border-b border-[#ffffff08] bg-[#0d0e14] flex-none">
        <div className="relative flex-none">
          <div className="w-2 h-2 rounded-full bg-emerald-400" style={{ boxShadow:"0 0 6px #34d399" }}/>
          <motion.div animate={{ scale:[1,2.5,1],opacity:[0.7,0,0.7] }} transition={{ duration:2,repeat:Infinity }} className="absolute inset-0 rounded-full bg-emerald-400"/>
        </div>
        <span className="text-[10px] text-[#6b7280]">Progress</span>
        <span className="text-[10px] font-bold text-white font-mono">
          {phase==="executing" ? `${doneCount}/${pipeline.length}` : "—"}
        </span>
        {phase==="executing" && (
          <div className="flex items-center gap-1 flex-1">
            {runs.map((r,i) => (
              <div key={i} className={`flex-1 h-1 rounded-full transition-all duration-500 ${
                r.status==="done"?"bg-emerald-500/60":r.status==="running"?"bg-violet-500/60":r.status==="stale"?"bg-amber-500/50":"bg-[#1e2235]"}`}/>
            ))}
          </div>
        )}
        {isPaused && <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/25 text-amber-400 font-medium flex-none">PAUSED</span>}
        <motion.p key={statusLabel} initial={{ opacity:0,x:4 }} animate={{ opacity:1,x:0 }}
          className="text-[10px] text-[#4b5563] truncate max-w-[160px] flex-none">{statusLabel}</motion.p>
      </div>
      {/* Canvas */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <AnimatePresence mode="wait">
          {phase !== "executing" ? (
            <motion.div key="car" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0,y:-16,scale:0.98 }}
              transition={{ duration:0.35 }} className="flex flex-col items-center justify-center h-full gap-4 px-5">
              <div className="flex flex-col items-center gap-2">
                {phase==="carousel"
                  ? <div className="flex items-center gap-2"><Loader2 size={12} className="text-[#6b7280] animate-spin"/><p className="text-[11px] text-[#6b7280]">Đang tìm kiếm các Chuyên gia đến hỗ trợ...</p></div>
                  : <div className="flex flex-col items-center gap-1.5">
                      <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-violet-500/10 border border-violet-500/25">
                        <Zap size={11} className="text-violet-400"/>
                        <p className="text-[11px] text-violet-300 font-medium">Đang liên hệ Chuyên gia...</p>
                      </div>
                      <p className="text-[9px] text-[#4b5563]">{pickedIds.size} / {pipeline.length} Chuyên gia đã phản hồi</p>
                    </div>
                }
              </div>
              <div className="w-full"><Marquee pickedIds={pickedIds}/></div>
              <AnimatePresence>
                {pickedIds.size > 0 && (
                  <motion.div initial={{ opacity:0,y:8 }} animate={{ opacity:1,y:0 }} exit={{ opacity:0 }} className="flex items-center gap-3">
                    <span className="text-[9px] text-[#4b5563] uppercase tracking-wider">Đã mời</span>
                    <div className="flex items-center gap-2">
                      {[...pickedIds].map(id => {
                        const agent = AGENTS.find(a=>a.id===id)!;
                        return (
                          <motion.div key={id} initial={{ opacity:0,scale:0.6,x:-8 }} animate={{ opacity:1,scale:1,x:0 }}
                            transition={{ type:"spring",stiffness:400,damping:22 }}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-violet-500/10 border border-violet-500/25">
                            <div className="w-5 h-5 rounded-md overflow-hidden flex-none" style={{ background:agent.c.bg }}>
                              <PixelAvatar p={agent.p} c={agent.c} size={20}/>
                            </div>
                            <span className="text-[10px] text-violet-300 font-medium">{agent.name}</span>
                          </motion.div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div key="exec" initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ duration:0.3 }} className="h-full">
              <ExecutingSection
                pipeline={pipeline}
                actionItems={actionItems}
                confidenceScore={confidenceScore}
                runs={runs}
                handoff={runtime.handoff}
                chats={runtime.chats}
                onChat={runtime.rerun}
                focusRequest={focusRequest}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {/* Footer */}
      <div className="px-5 py-2 border-t border-[#ffffff08] flex items-center gap-5 flex-none">
        <div className="flex items-center gap-1.5"><span className="text-[12px] font-bold font-mono text-[#9ca3af]">{AGENTS.length}</span><span className="text-[9px] text-[#374151]">Chuyên gia</span></div>
        <div className="flex items-center gap-1.5"><span className="text-[12px] font-bold font-mono text-violet-400">{pipeline.length}</span><span className="text-[9px] text-[#374151]">Đã mời</span></div>
        <div className="flex items-center gap-1.5"><span className="text-[12px] font-bold font-mono text-emerald-400">{doneCount}</span><span className="text-[9px] text-[#374151]">Hoàn tất</span></div>
        <div className="flex-1"/>
        <motion.p animate={{ opacity:[0.4,1,0.4] }} transition={{ duration:2.2,repeat:Infinity }} className="text-[9px] text-[#2d3148]">Lumi Biệt Đội Agent v2 · {flowLabel(pipeline)}</motion.p>
      </div>
    </div>
  );
}

// ── Left panel helpers ────────────────────────────────────────────────────────

function TypedLine({ text, delay = 0 }: { text: string; delay?: number }) {
  const [shown, setShown] = useState("");
  const [started, setStarted] = useState(false);
  useEffect(() => {
    const t0 = setTimeout(() => {
      setStarted(true);
      let i = 0;
      const iv = setInterval(() => { i++; setShown(text.slice(0,i)); if(i>=text.length) clearInterval(iv); }, 20);
      return () => clearInterval(iv);
    }, delay);
    return () => clearTimeout(t0);
  }, [text, delay]);
  if (!started && !shown) return null;
  return (
    <span>
      {shown}
      {shown.length < text.length && <motion.span animate={{ opacity:[1,0] }} transition={{ duration:0.5,repeat:Infinity }}>▋</motion.span>}
    </span>
  );
}

// ── Rich block renderer ───────────────────────────────────────────────────────

function RichBlockView({ block, delay }: { block: RichBlock; delay: number }) {
  return (
    <motion.div initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }} transition={{ delay, duration:0.35, ease:[0.16,1,0.3,1] }}>
      {block.type === "prose" && (
        <p className="text-[11px] text-[#c9cdd4] leading-relaxed">{block.text}</p>
      )}
      {block.type === "table" && (
        <div className="mt-2">
          {block.title && <p className="text-[9px] font-semibold text-[#6b7280] uppercase tracking-wider mb-1.5">{block.title}</p>}
          <div className="rounded-lg overflow-hidden border border-[#ffffff0a]">
            <div className="grid bg-[#0d0f1a]" style={{ gridTemplateColumns:`repeat(${block.headers.length},1fr)` }}>
              {block.headers.map((h,i) => (
                <div key={i} className="px-2.5 py-1.5 text-[8px] font-bold text-[#6b7280] uppercase tracking-wider border-b border-[#ffffff08]">{h}</div>
              ))}
            </div>
            {block.rows.map((row,ri) => (
              <div key={ri} className={`grid border-b border-[#ffffff05] last:border-0 ${ri%2===0?"bg-[#080910]":"bg-[#0a0b12]"}`}
                style={{ gridTemplateColumns:`repeat(${block.headers.length},1fr)` }}>
                {row.map((cell,ci) => (
                  <div key={ci} className={`px-2.5 py-1.5 text-[9px] ${ci===0?"text-white font-medium":"text-[#9ca3af]"}`}>{cell}</div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
      {block.type === "cards" && (
        <div className="mt-2">
          {block.title && <p className="text-[9px] font-semibold text-[#6b7280] uppercase tracking-wider mb-1.5">{block.title}</p>}
          <div className="grid grid-cols-3 gap-2">
            {block.cards.map((card,i) => (
              <div key={i} className={`rounded-xl px-2.5 py-2 border ${card.positive === true ? "bg-emerald-500/6 border-emerald-500/20" : card.positive === false ? "bg-amber-500/6 border-amber-500/20" : "bg-violet-500/6 border-violet-500/20"}`}>
                <p className={`text-[13px] font-bold font-mono leading-tight ${card.positive===true?"text-emerald-400":card.positive===false?"text-amber-400":"text-violet-300"}`}>{card.value}</p>
                <p className="text-[9px] font-semibold text-white mt-0.5">{card.label}</p>
                {card.desc && <p className="text-[8px] text-[#6b7280] mt-0.5 leading-tight">{card.desc}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
      {block.type === "checklist" && (
        <div className="mt-2">
          {block.title && <p className="text-[9px] font-semibold text-[#6b7280] uppercase tracking-wider mb-1.5">{block.title}</p>}
          <div className="space-y-1">
            {block.items.map((item,i) => (
              <div key={i} className="flex items-start gap-2 px-2.5 py-1.5 rounded-lg bg-[#0d0e14] border border-[#ffffff06]">
                <CheckCircle2 size={10} className="text-emerald-400 flex-none mt-0.5"/>
                <span className="text-[10px] text-[#9ca3af] flex-1 leading-snug">{item.text}</span>
                {item.tag && <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/20 text-violet-400 flex-none">{item.tag}</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

// ── Final answer card ─────────────────────────────────────────────────────────

function FinalAnswerCardRich({ finalSections, finalRichBlocks, confidenceScore }: {
  finalSections: FinalSectionData[];
  finalRichBlocks: RichBlock[];
  confidenceScore: string;
}) {
  const confidenceNum = confidenceScore.split("/")[0];
  return (
    <motion.div initial={{ opacity:0,y:8 }} animate={{ opacity:1,y:0 }} transition={{ delay:0.2 }}
      className="flex gap-2 px-4 py-3">
      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-violet-600 to-emerald-500 flex items-center justify-center flex-none mt-0.5"
        style={{ boxShadow:"0 0 14px rgba(139,92,246,0.5)" }}>
        <Sparkles size={10} className="text-white"/>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] text-[#6b7280] mb-1.5">Lumi — Câu trả lời hoàn chỉnh</p>
        <div className="rounded-xl rounded-tl-sm bg-[#0a0c12] border border-violet-500/25 px-4 py-3 space-y-3"
          style={{ boxShadow:"0 0 20px rgba(139,92,246,0.08)" }}>
          {finalRichBlocks.map((block, i) => (
            <RichBlockView key={i} block={block} delay={0.3 + i * 0.22}/>
          ))}
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay: 0.3 + finalRichBlocks.length * 0.22 }}
            className="flex items-center justify-between pt-2 border-t border-emerald-500/10">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={10} className="text-emerald-400"/>
              <span className="text-[10px] text-emerald-400 font-medium">Hoàn tất — {finalSections.length} chuyên gia</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] text-[#4b5563]">Confidence</span>
              <span className="text-[12px] font-bold font-mono text-emerald-400">{confidenceNum}/100</span>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

function FinalAnswerCard({ finalSections, finalAnswerIntro, finalRichBlocks, confidenceScore }: {
  finalSections: FinalSectionData[];
  finalAnswerIntro: string;
  finalRichBlocks?: RichBlock[];
  confidenceScore: string;
}) {
  if (finalRichBlocks && finalRichBlocks.length > 0) {
    return <FinalAnswerCardRich finalSections={finalSections} finalRichBlocks={finalRichBlocks} confidenceScore={confidenceScore}/>;
  }
  return <FinalAnswerCardDefault finalSections={finalSections} finalAnswerIntro={finalAnswerIntro} confidenceScore={confidenceScore}/>;
}

function FinalAnswerCardDefault({ finalSections, finalAnswerIntro, confidenceScore }: {
  finalSections: FinalSectionData[];
  finalAnswerIntro: string;
  confidenceScore: string;
}) {
  const confidenceNum = confidenceScore.split("/")[0];
  const [introVisible, setIntroVisible]       = useState(false);
  const [visibleSections, setVisibleSections] = useState<boolean[]>(Array(finalSections.length).fill(false));
  const [footerVisible, setFooterVisible]     = useState(false);

  useEffect(() => {
    const T: ReturnType<typeof setTimeout>[] = [];
    T.push(setTimeout(() => setIntroVisible(true), 400));
    finalSections.forEach((_, i) => {
      T.push(setTimeout(() => {
        setVisibleSections(prev => { const n = [...prev]; n[i] = true; return n; });
      }, 1100 + i * 900));
    });
    T.push(setTimeout(() => setFooterVisible(true), 1100 + finalSections.length * 900 + 500));
    return () => T.forEach(clearTimeout);
  }, [finalSections.length]);

  return (
    <motion.div initial={{ opacity:0,y:8 }} animate={{ opacity:1,y:0 }} transition={{ delay:0.2 }}
      className="flex gap-2 px-4 py-3">
      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-violet-600 to-emerald-500 flex items-center justify-center flex-none mt-0.5"
        style={{ boxShadow:"0 0 14px rgba(139,92,246,0.5)" }}>
        <Sparkles size={10} className="text-white"/>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] text-[#6b7280] mb-1.5">Lumi — Câu trả lời hoàn chỉnh</p>
        <div className="rounded-xl rounded-tl-sm bg-[#0a0c12] border border-violet-500/25 overflow-hidden"
          style={{ boxShadow:"0 0 20px rgba(139,92,246,0.08)" }}>
          <AnimatePresence>
            {introVisible && (
              <motion.div initial={{ opacity:0,y:4 }} animate={{ opacity:1,y:0 }}
                className="px-3 py-2.5 border-b border-[#ffffff06]">
                <p className="text-[11px] text-white font-medium leading-relaxed">
                  <TypedLine text={finalAnswerIntro} delay={0}/>
                </p>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="divide-y divide-[#ffffff04]">
            {finalSections.map((section, i) => (
              <AnimatePresence key={i}>
                {visibleSections[i] && (
                  <motion.div initial={{ opacity:0,x:-10 }} animate={{ opacity:1,x:0 }}
                    transition={{ duration:0.35,ease:[0.16,1,0.3,1] }}
                    className={`px-3 py-2.5 ${section.bgColor}`}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className={`text-[9px] font-bold uppercase tracking-wider ${section.textColor}`}>{section.label}</span>
                      <span className="text-[8px] text-[#2d3148]">·</span>
                      <span className="text-[8px] text-[#4b5563]">{section.agentName}</span>
                    </div>
                    <p className="text-[10px] text-[#9ca3af] leading-relaxed mb-2">
                      <TypedLine text={section.text} delay={0}/>
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      {section.metrics.map((m, j) => (
                        <div key={j} className={`flex items-center gap-1 px-2 py-0.5 rounded-md ${section.bgColor} border ${section.borderColor}`}>
                          <span className="text-[8px] text-[#4b5563]">{m.k}</span>
                          <span className={`text-[9px] font-bold font-mono ${m.positive===true?"text-emerald-400":m.positive===false?"text-amber-400":section.textColor}`}>{m.v}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            ))}
          </div>
          <AnimatePresence>
            {footerVisible && (
              <motion.div initial={{ opacity:0,y:4 }} animate={{ opacity:1,y:0 }}
                className="px-3 py-2.5 bg-[#080910] border-t border-emerald-500/15 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 size={10} className="text-emerald-400"/>
                  <span className="text-[10px] text-emerald-400 font-medium">Hoàn tất — {finalSections.length} chuyên gia</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] text-[#4b5563]">Confidence</span>
                  <span className="text-[12px] font-bold font-mono text-emerald-400">{confidenceNum}/100</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

// ── Swarm progress card (the chat column's compact view of the swarm) ─────────

function agentLine(pipeline: PipelineAgent[], runs: AgentRun[], i: number): string {
  const pa = pipeline[i]!;
  const run = runs[i]!;
  switch (run.status) {
    case "running": return pa.steps[Math.min(run.stepsDone, pa.steps.length - 1)] ?? pa.title;
    case "done":    return pa.output;
    case "stale":   return `Cần chạy lại — chờ ${blockersOf(pipeline, runs, i)} cập nhật`;
    default:        return `Chờ ${blockersOf(pipeline, runs, i)} hoàn tất`;
  }
}

function SwarmProgressCard({ pipeline, phase, pickedIds, runs, handoff, completedRounds, rightPanelOpen, onToggleDetail, onAgentClick }: {
  pipeline: PipelineAgent[];
  phase: SwarmPhase;
  pickedIds: Set<string>;
  runs: AgentRun[];
  handoff: Handoff | null;
  completedRounds: number;
  rightPanelOpen: boolean;
  onToggleDetail: () => void;
  onAgentClick: (idx: number) => void;
}) {
  const totalSteps = pipeline.reduce((n, pa) => n + pa.steps.length, 0);
  const stepsDoneNow = runs.reduce((n, r, i) => n + (r.status === "done" ? pipeline[i]!.steps.length : r.status === "running" ? r.stepsDone : 0), 0);
  const pct = phase === "executing" ? Math.round((stepsDoneNow / totalSteps) * 100) : 0;
  const allDone = runs.every(r => r.status === "done");
  const stages = [...new Set(pipeline.map(p => p.stage))].sort((a, b) => a - b);

  const pill =
    phase !== "executing" ? { text: "Đang mời", cls: "bg-violet-500/15 border-violet-500/25 text-violet-300" } :
    allDone               ? { text: "Hoàn tất", cls: "bg-emerald-500/15 border-emerald-500/25 text-emerald-400" } :
    completedRounds > 0   ? { text: "Đang cập nhật", cls: "bg-amber-500/15 border-amber-500/25 text-amber-400" } :
                            { text: "Đang chạy", cls: "bg-violet-500/15 border-violet-500/25 text-violet-300" };

  return (
    <motion.div initial={{ opacity:0,y:8 }} animate={{ opacity:1,y:0 }} transition={{ delay:1.1 }} className="px-4 py-2">
      <div className="rounded-xl border border-violet-500/20 bg-[#0d0e14] overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-2.5 px-3 py-2.5 border-b border-[#ffffff06]">
          <div className="w-6 h-6 rounded-md bg-violet-500/15 border border-violet-500/20 flex items-center justify-center flex-none">
            <GitBranch size={11} className="text-violet-400"/>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold text-white">Biệt đội agent</p>
            <p className="text-[9px] text-[#4b5563] truncate">{flowLabel(pipeline)} · {pipeline.length} chuyên gia · {stageCount(pipeline)} giai đoạn</p>
          </div>
          <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full border flex-none ${pill.cls}`}>{pill.text}</span>
        </div>

        {/* Overall progress */}
        <div className="px-3 pt-2.5">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] text-[#4b5563]">Tiến độ tổng</span>
            <span className="text-[9px] font-mono text-[#9ca3af]">{pct}%</span>
          </div>
          <div className="h-1 rounded-full bg-[#1e2235] overflow-hidden">
            <motion.div className={`h-full rounded-full ${allDone ? "bg-emerald-500/70" : "bg-violet-500/70"}`}
              animate={{ width:`${pct}%` }} transition={{ duration:0.5, ease:"easeOut" }}/>
          </div>
        </div>

        {/* Body */}
        <div className="px-3 py-2.5">
          {phase === "carousel" && (
            <p className="flex items-center gap-2 text-[10px] text-[#6b7280]"><Loader2 size={11} className="animate-spin"/> Đang tìm chuyên gia phù hợp...</p>
          )}
          {phase === "selecting" && (
            <div>
              <p className="text-[10px] text-violet-300 mb-2">Đang mời chuyên gia ({pickedIds.size}/{pipeline.length})...</p>
              <div className="flex flex-wrap gap-1.5">
                {pipeline.filter(pa => pickedIds.has(pa.agent.id)).map(pa => (
                  <motion.div key={pa.agent.id} initial={{ scale:0,opacity:0 }} animate={{ scale:1,opacity:1 }}
                    transition={{ type:"spring",stiffness:350,damping:22 }}
                    className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-violet-500/10 border border-violet-500/20">
                    <div className="w-3.5 h-3.5 rounded overflow-hidden flex-none" style={{ background:pa.agent.c.bg }}>
                      <PixelAvatar p={pa.agent.p} c={pa.agent.c} size={14}/>
                    </div>
                    <span className="text-[9px] text-violet-300">{pa.agent.name}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
          {phase === "executing" && (
            <div className="space-y-2.5">
              {stages.map((stage, si) => {
                const idxs = pipeline.map((_, i) => i).filter(i => pipeline[i]!.stage === stage);
                const label = idxs.length > 1 ? `${idxs.length} agent song song` : si > 0 ? "tổng hợp" : "";
                return (
                  <div key={stage}>
                    <p className="text-[8px] text-[#374151] uppercase tracking-wider mb-1">Giai đoạn {si + 1}{label && ` · ${label}`}</p>
                    <div className="space-y-1">
                      {idxs.map(i => {
                        const pa = pipeline[i]!;
                        const run = runs[i]!;
                        const agentPct = run.status === "done" ? 100 : run.status === "running" ? Math.round((run.stepsDone / pa.steps.length) * 100) : 0;
                        return (
                          <button key={i} onClick={() => onAgentClick(i)} title="Xem chi tiết ở panel bên phải"
                            className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-left hover:bg-white/[0.03] transition-colors">
                            <div className={`w-6 h-6 rounded-md overflow-hidden flex-none ring-1 ${
                              run.status==="running" ? "ring-violet-500/60" : run.status==="done" ? "ring-emerald-500/40" : run.status==="stale" ? "ring-amber-500/50" : "ring-white/5 opacity-50"}`}
                              style={{ background:pa.agent.c.bg }}>
                              <PixelAvatar p={pa.agent.p} c={pa.agent.c} size={24}/>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className={`text-[10px] font-semibold flex-none ${
                                  run.status==="running" ? "text-violet-300" : run.status==="done" ? "text-emerald-400" : run.status==="stale" ? "text-amber-400" : "text-[#4b5563]"}`}>{pa.agent.name}</span>
                                <span className="text-[9px] text-[#4b5563] truncate">{agentLine(pipeline, runs, i)}</span>
                              </div>
                              <div className="mt-1 h-0.5 rounded-full bg-[#1e2235] overflow-hidden">
                                <motion.div className={`h-full ${run.status==="done" ? "bg-emerald-500/60" : "bg-violet-500/70"}`}
                                  animate={{ width:`${agentPct}%` }} transition={{ duration:0.4 }}/>
                              </div>
                            </div>
                            <div className="flex-none w-4 flex justify-center">
                              {run.status === "running" && <Loader2 size={11} className="text-violet-400 animate-spin"/>}
                              {run.status === "done"    && <CheckCircle2 size={11} className="text-emerald-400"/>}
                              {run.status === "stale"   && <RotateCcw size={11} className="text-amber-400"/>}
                              {run.status === "waiting" && <Clock size={11} className="text-[#374151]"/>}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              <AnimatePresence>
                {handoff && (
                  <motion.p initial={{ opacity:0,height:0 }} animate={{ opacity:1,height:"auto" }} exit={{ opacity:0,height:0 }}
                    className="text-[9px] text-violet-400 flex items-center gap-1.5">
                    <ArrowRight size={9}/> {namesOf(pipeline, handoff.from)} đang bàn giao kết quả sang {namesOf(pipeline, handoff.to)}...
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Footer */}
        <button onClick={onToggleDetail}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 border-t border-[#ffffff06] text-[10px] font-medium text-violet-300 hover:text-white hover:bg-violet-500/10 transition-colors">
          {rightPanelOpen ? <><Minimize2 size={11}/> Thu gọn chi tiết</> : <><Maximize2 size={11}/> Mở rộng — xem chi tiết & chat với agent</>}
        </button>
      </div>
    </motion.div>
  );
}

// ── Left panel ────────────────────────────────────────────────────────────────

interface LeftPanelProps {
  query: string;
  config: SwarmConfig;
  pipeline: PipelineAgent[];
  phase: SwarmPhase;
  pickedIds: Set<string>;
  runtime: SwarmRuntime;
  isPaused: boolean;
  onPauseToggle: () => void;
  onNewMessage: (msg: string) => void;
  /** Opens (and un-collapses) the right panel focused on this pipeline agent. */
  onAgentClick: (idx: number) => void;
  rightPanelOpen: boolean;
  onToggleRightPanel: () => void;
}

function LeftPanel({ query, config, pipeline, phase, pickedIds, runtime, isPaused, onPauseToggle, onNewMessage, onAgentClick, rightPanelOpen, onToggleRightPanel }: LeftPanelProps) {
  const { planText, finalSections, finalAnswerIntro, confidenceScore } = config;
  const { runs, handoff, completedRounds } = runtime;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [chatInput, setChatInput] = useState("");

  const doneCount = runIndices(runs, "done").length;
  const isAllDone = phase === "executing" && doneCount === pipeline.length;
  const isProcessing = !isAllDone;
  const rerunning = runs.map((r, i) => r.status === "running" || r.status === "stale" ? i : -1).filter(i => i >= 0);
  const revisions = runs.map((r, i) => r.note ? { name: pipeline[i]!.agent.name, note: r.note } : null).filter(Boolean) as { name: string; note: string }[];

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [phase, pickedIds.size, completedRounds]);

  const handleSend = () => {
    const msg = chatInput.trim();
    if (!msg) return;
    onNewMessage(msg);
    setChatInput("");
  };

  return (
    <div className="flex flex-col h-full w-full min-w-0 bg-[#0f1117]">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#ffffff0a] flex-none">
        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none">
          <Zap size={11} className="text-white"/>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-semibold text-white truncate">Lumi — Phân tích chiến lược</p>
          <p className="text-[9px] text-[#4b5563]">{flowLabel(pipeline)} · {pipeline.length} chuyên gia</p>
        </div>
        {isProcessing && (
          <motion.div animate={{ opacity:[0.5,1,0.5] }} transition={{ duration:1.5,repeat:Infinity }}
            className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/20">
            <div className="w-1 h-1 rounded-full bg-violet-400"/>
            <span className="text-[8px] text-violet-400 font-medium">PROCESSING</span>
          </motion.div>
        )}
        {isAllDone && (
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/20">
            <CheckCircle2 size={9} className="text-emerald-400"/>
            <span className="text-[8px] text-emerald-400 font-medium">DONE</span>
          </div>
        )}
        <button onClick={onToggleRightPanel} title={rightPanelOpen ? "Ẩn panel chi tiết" : "Mở panel chi tiết"}
          className="w-7 h-7 rounded-lg bg-[#1a1d2e] border border-[#ffffff0a] flex items-center justify-center text-[#6b7280] hover:text-white hover:border-violet-500/30 transition-colors flex-none">
          {rightPanelOpen ? <PanelRightClose size={13}/> : <PanelRightOpen size={13}/>}
        </button>
      </div>

      {/* Conversation */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto scroll-smooth" style={{ scrollbarWidth:"none" }}>
        <div className={rightPanelOpen ? "" : "max-w-[760px] mx-auto"}>
          {/* User query */}
          <motion.div initial={{ opacity:0,y:8 }} animate={{ opacity:1,y:0 }} transition={{ delay:0.1 }}
            className="flex gap-2 px-4 pt-4 pb-2">
            <div className="w-6 h-6 rounded-full bg-[#1e2235] border border-[#ffffff10] flex items-center justify-center flex-none mt-0.5">
              <span className="text-[9px] text-white font-bold">U</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] text-[#6b7280] mb-1">Bạn</p>
              <div className="px-3 py-2 rounded-xl rounded-tl-sm bg-[#1a1d2e] border border-[#ffffff0a]">
                <p className="text-[12px] text-white leading-relaxed">{query}</p>
              </div>
            </div>
          </motion.div>

          {/* Lumi plan */}
          <motion.div initial={{ opacity:0,y:6 }} animate={{ opacity:1,y:0 }} transition={{ delay:0.5 }}
            className="flex gap-2 px-4 py-2">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-none mt-0.5">
              <Zap size={9} className="text-white"/>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] text-[#6b7280] mb-1">Lumi</p>
              <div className="px-3 py-2 rounded-xl rounded-tl-sm bg-[#13151f] border border-[#ffffff0a]">
                <p className="text-[11px] text-[#d1d5db] leading-relaxed">
                  <TypedLine text={planText} delay={600}/>
                </p>
              </div>
            </div>
          </motion.div>

          <SwarmProgressCard
            pipeline={pipeline} phase={phase} pickedIds={pickedIds} runs={runs} handoff={handoff}
            completedRounds={completedRounds} rightPanelOpen={rightPanelOpen}
            onToggleDetail={onToggleRightPanel} onAgentClick={onAgentClick}
          />

          {/* Final answer — stays visible (dimmed) while a chat-triggered re-run is updating it */}
          {completedRounds > 0 && (
            <>
              {!isAllDone && (
                <div className="mx-4 mt-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/8 border border-amber-500/20">
                  <Loader2 size={11} className="text-amber-400 animate-spin flex-none"/>
                  <p className="text-[10px] text-amber-300">Lumi đang cập nhật câu trả lời — {namesOf(pipeline, rerunning)} đang chạy lại</p>
                </div>
              )}
              <div className={isAllDone ? "" : "opacity-40 pointer-events-none transition-opacity"}>
                <FinalAnswerCard key={completedRounds} finalSections={finalSections} finalAnswerIntro={finalAnswerIntro}
                  finalRichBlocks={config.finalRichBlocks} confidenceScore={confidenceScore}/>
              </div>
              {revisions.length > 0 && (
                <div className="mx-4 mb-2 px-3 py-2 rounded-lg bg-[#0d0e14] border border-[#ffffff08]">
                  <p className="text-[9px] text-[#4b5563] uppercase tracking-wider mb-1">
                    {isAllDone ? `Đã cập nhật (lần ${completedRounds - 1}) sau khi chat với agent` : "Thay đổi đang áp dụng"}
                  </p>
                  {revisions.map((r, i) => (
                    <p key={i} className="text-[10px] text-[#9ca3af] leading-snug"><span className="text-violet-300">{r.name}</span> — {r.note}</p>
                  ))}
                </div>
              )}
            </>
          )}

          <div className="h-4"/>
        </div>
      </div>

      {/* Chat input */}
      <div className="flex-none border-t border-[#ffffff0a] px-3 py-3 bg-[#0d0e14]">
        <div className={`flex items-center gap-2 px-3 py-2 rounded-xl bg-[#16171f] border border-[#ffffff10] focus-within:border-violet-500/30 transition-colors ${rightPanelOpen ? "" : "max-w-[760px] mx-auto"}`}>
          <input
            value={chatInput}
            onChange={e => setChatInput(e.target.value)}
            onKeyDown={e => e.key==="Enter" && !isProcessing && handleSend()}
            placeholder={isProcessing ? "Đang xử lý..." : "Nhắn với Lumi..."}
            disabled={isProcessing}
            className="flex-1 bg-transparent text-[12px] text-white placeholder:text-[#374151] outline-none disabled:cursor-not-allowed"
          />
          {isProcessing ? (
            <button onClick={onPauseToggle}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors flex-none ${
                isPaused ? "bg-violet-600 hover:bg-violet-500 text-white" : "bg-amber-500/20 hover:bg-amber-500/30 text-amber-400"}`}>
              {isPaused ? <Play size={12}/> : <Pause size={12}/>}
            </button>
          ) : (
            <button onClick={handleSend} disabled={!chatInput.trim()}
              className="w-7 h-7 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center flex-none">
              <Send size={12} className="text-white"/>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Panel resizer ─────────────────────────────────────────────────────────────

// Hard pixel floors — the chat column (middle) must stay usable, and "Lumi's Computer"
// shouldn't be draggable down to a sliver either. RESIZER_PX must match the handle's own
// width (w-3 = 12px) since it also eats into the container besides the two panels.
const CHAT_MIN_PX     = 320;
const COMPUTER_MIN_PX = 340;
const RESIZER_PX      = 12;

function PanelResizer({ containerRef, onResize }: { containerRef: RefObject<HTMLDivElement | null>; onResize: (rightPx: number) => void }) {
  const dragging = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const rawRightPx = rect.right - e.clientX;
      const maxRightPx = Math.max(COMPUTER_MIN_PX, rect.width - RESIZER_PX - CHAT_MIN_PX);
      onResize(Math.min(maxRightPx, Math.max(COMPUTER_MIN_PX, rawRightPx)));
    };
    const onUp = () => {
      dragging.current = false;
      setIsDragging(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
  }, [containerRef, onResize]);

  return (
    <div
      onMouseDown={(e) => {
        e.preventDefault();
        dragging.current = true;
        setIsDragging(true);
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";
      }}
      title="Kéo để đổi kích thước panel"
      className="flex-none w-3 h-full relative group cursor-col-resize z-10 select-none"
    >
      <div className={`absolute inset-y-0 left-1/2 -translate-x-1/2 w-px transition-colors ${isDragging ? "bg-violet-500/70" : "bg-[#ffffff14] group-hover:bg-violet-500/50"}`}/>
      <div className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col gap-1 py-1.5 px-0.5 rounded-full border transition-colors ${
        isDragging ? "border-violet-500/60 bg-violet-500/15" : "border-[#ffffff14] bg-[#1a1d2e] group-hover:border-violet-500/40"}`}>
        <span className="w-0.5 h-0.5 rounded-full bg-[#6b7280]"/>
        <span className="w-0.5 h-0.5 rounded-full bg-[#6b7280]"/>
        <span className="w-0.5 h-0.5 rounded-full bg-[#6b7280]"/>
      </div>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export function AgentSwarmView({ query }: { query: string }) {
  const config = useMemo(() => buildConfig(query), [query]);
  const containerRef = useRef<HTMLDivElement>(null);
  // The chat card is the main view; "Lumi's Computer" is an opt-in detail view.
  const [rightPanelOpen, setRightPanelOpen]       = useState(false);
  const [rightPanelWidthPx, setRightPanelWidthPx] = useState(620);
  const [focusRequest, setFocusRequest]           = useState<{ idx:number; nonce:number } | null>(null);
  const [phase, setPhase]                         = useState<SwarmPhase>("carousel");
  const [pickedIds, setPickedIds]                 = useState<Set<string>>(new Set());
  const [isPaused, setIsPaused]                   = useState(false);

  const runtime = useSwarmRunner(config.pipeline, phase === "executing");

  // Agents that re-ran show what changed next to their original output.
  const pipeline = useMemo(() => config.pipeline.map((pa, i) => {
    const note = runtime.runs[i]?.note;
    return note ? { ...pa, output: `${pa.output} — ${note}` } : pa;
  }), [config.pipeline, runtime.runs]);

  useEffect(() => {
    const T: ReturnType<typeof setTimeout>[] = [];
    T.push(setTimeout(() => setPhase("selecting"), 2000));
    config.pipeline.forEach((pa, i) => T.push(setTimeout(() => setPickedIds(prev => new Set([...prev, pa.agent.id])), 2000 + i * 1300)));
    T.push(setTimeout(() => setPhase("executing"), 8500));
    return () => T.forEach(clearTimeout);
  }, [config.pipeline]);

  const handleAgentRowClick = useCallback((idx: number) => {
    setRightPanelOpen(true);
    setFocusRequest({ idx, nonce: Date.now() });
  }, []);

  return (
    <motion.div ref={containerRef} initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ duration:0.3 }}
      className="flex w-full h-full overflow-hidden relative">
      <div className="h-full min-w-0" style={{
        width: rightPanelOpen ? `calc(100% - ${rightPanelWidthPx}px - ${RESIZER_PX}px)` : "100%",
        minWidth: rightPanelOpen ? CHAT_MIN_PX : undefined,
      }}>
        <LeftPanel
          query={query}
          config={config}
          pipeline={pipeline}
          phase={phase}
          pickedIds={pickedIds}
          runtime={runtime}
          isPaused={isPaused}
          onPauseToggle={() => setIsPaused(p => !p)}
          onNewMessage={msg => console.log("New message:", msg)}
          onAgentClick={handleAgentRowClick}
          rightPanelOpen={rightPanelOpen}
          onToggleRightPanel={() => setRightPanelOpen(o => !o)}
        />
      </div>

      {rightPanelOpen && <PanelResizer containerRef={containerRef} onResize={setRightPanelWidthPx}/>}

      {/* Always mounted — collapsing only hides it, so the panel's own view state survives the toggle. */}
      <div className="h-full overflow-hidden flex-none" style={{ width: rightPanelOpen ? rightPanelWidthPx : 0 }}>
        <RightPanel
          pipeline={pipeline}
          actionItems={config.actionItems}
          confidenceScore={config.confidenceScore}
          phase={phase}
          pickedIds={pickedIds}
          runtime={runtime}
          isPaused={isPaused}
          focusRequest={focusRequest}
          onClose={() => setRightPanelOpen(false)}
        />
      </div>
    </motion.div>
  );
}
