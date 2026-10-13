import { X, AlertCircle, Info, Zap, ChevronUp, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useRef, useEffect, useState } from "react";

export interface Announcement {
  id: string;
  type: "info" | "urgent" | "system";
  title: string;
  message: string;
  time: string;
}

const TYPE_CONFIG = {
  info: {
    gradient: "from-blue-500 to-indigo-500",
    bg: "bg-blue-950/50",
    border: "border-blue-500/30",
    titleColor: "text-blue-50",
    badge: "text-blue-400",
    marqueeText: "text-blue-200/70",
    popoverBorder: "border-blue-500/25",
    popoverText: "text-blue-100/80",
    navColor: "text-blue-300",
    label: "Thông tin",
  },
  urgent: {
    gradient: "from-amber-500 to-orange-500",
    bg: "bg-amber-950/50",
    border: "border-amber-500/40",
    titleColor: "text-amber-50",
    badge: "text-amber-400",
    marqueeText: "text-amber-200/70",
    popoverBorder: "border-amber-500/25",
    popoverText: "text-amber-100/80",
    navColor: "text-amber-300",
    label: "Khẩn cấp",
  },
  system: {
    gradient: "from-emerald-500 to-teal-500",
    bg: "bg-emerald-950/50",
    border: "border-emerald-500/30",
    titleColor: "text-emerald-50",
    badge: "text-emerald-400",
    marqueeText: "text-emerald-200/70",
    popoverBorder: "border-emerald-500/25",
    popoverText: "text-emerald-100/80",
    navColor: "text-emerald-300",
    label: "Hệ thống",
  },
};

function MarqueeText({ text, className }: { text: string; className: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [shouldScroll, setShouldScroll] = useState(false);
  const [duration, setDuration] = useState(12);

  useEffect(() => {
    const container = containerRef.current;
    const textEl = textRef.current;
    if (!container || !textEl) return;
    setShouldScroll(textEl.scrollWidth > container.clientWidth);
    setDuration(Math.max(8, textEl.scrollWidth / 60));
  }, [text]);

  return (
    <div ref={containerRef} className="overflow-hidden w-full">
      {shouldScroll ? (
        <motion.span
          ref={textRef}
          className={`inline-block whitespace-nowrap ${className}`}
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration, ease: "linear", repeat: Infinity }}
        >
          {text}&nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp;{text}&nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp;
        </motion.span>
      ) : (
        <span ref={textRef} className={`${className} whitespace-nowrap`}>{text}</span>
      )}
    </div>
  );
}

function MessagePopover({
  announcement,
  onClose,
}: {
  announcement: Announcement;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const c = TYPE_CONFIG[announcement.type];

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [onClose]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 3 }}
      transition={{ duration: 0.13, ease: "easeOut" }}
      className={`absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl border ${c.popoverBorder} bg-[#0f1117] shadow-2xl overflow-hidden`}
    >
      <div className={`flex items-center justify-between px-4 py-2.5 border-b ${c.popoverBorder}`}>
        <p className={`text-[11px] font-semibold ${c.titleColor}`}>{announcement.title}</p>
        <div className="flex items-center gap-2">
          <span className="text-[9px] text-white/25">{announcement.time}</span>
          <button onClick={onClose} className="text-white/20 hover:text-white/60 transition-colors">
            <X size={11} />
          </button>
        </div>
      </div>
      <p className={`px-4 py-3 text-[11px] leading-relaxed ${c.popoverText} whitespace-pre-wrap`}>
        {announcement.message}
      </p>
    </motion.div>
  );
}

export function AnnouncementBanner({
  announcements,
  onDismiss,
}: {
  announcements: Announcement[];
  onDismiss: (id: string) => void;
}) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [showPopover, setShowPopover] = useState(false);

  const safeIndex = Math.min(index, announcements.length - 1);
  const current = announcements[safeIndex];

  useEffect(() => {
    if (index >= announcements.length && announcements.length > 0) {
      setIndex(announcements.length - 1);
    }
    setShowPopover(false);
  }, [announcements.length, index]);

  if (!announcements.length) return null;

  const total = announcements.length;
  const c = TYPE_CONFIG[current.type];

  const go = (dir: 1 | -1) => {
    setDirection(dir);
    setIndex((prev) => (prev + dir + total) % total);
  };

  return (
    <div className="relative mb-3">
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={current.id}
          custom={direction}
          variants={{
            enter: (d: number) => ({ opacity: 0, x: d * 20 }),
            center: { opacity: 1, x: 0 },
            exit: (d: number) => ({ opacity: 0, x: d * -20 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.16, ease: "easeOut" }}
          className={`flex items-stretch ${c.bg} border ${c.border} rounded-xl overflow-hidden`}
        >
          {/* Left accent */}
          <div className={`w-0.5 flex-none bg-gradient-to-b ${c.gradient}`} />

          {/* Content */}
          <div className="flex-1 min-w-0 px-3 py-2.5 flex flex-col justify-center gap-1">
            {/* Title row */}
            <div className="flex items-center gap-2">
              <span className={`text-[9px] font-semibold uppercase tracking-widest flex-none ${c.badge}`}>
                {c.label}
              </span>
              <p className={`text-[11px] font-semibold truncate flex-1 min-w-0 ${c.titleColor}`}>
                {current.title}
              </p>
              <span className="text-[9px] text-white/20 flex-none">{current.time}</span>
              <button
                onClick={() => onDismiss(current.id)}
                className="flex-none text-white/15 hover:text-white/60 transition-colors"
              >
                <X size={11} />
              </button>
            </div>

            {/* Message — click for full text */}
            <button
              onClick={() => setShowPopover((v) => !v)}
              className="w-full text-left overflow-hidden hover:opacity-80 transition-opacity"
            >
              <MarqueeText text={current.message} className={`text-[10px] ${c.marqueeText}`} />
            </button>
          </div>

          {/* Nav — only when multiple */}
          {total > 1 && (
            <div className="flex flex-col items-center justify-between py-2 px-2.5 border-l border-white/5">
              <button
                onClick={() => go(-1)}
                className="w-5 h-5 flex items-center justify-center rounded text-white/25 hover:text-white/70 hover:bg-white/5 transition-all"
              >
                <ChevronUp size={12} />
              </button>
              <div className="flex flex-col items-center leading-none">
                <span className={`text-[10px] font-semibold ${c.navColor}`}>{safeIndex + 1}</span>
                <span className="text-[8px] text-white/15">/</span>
                <span className="text-[8px] text-white/25">{total}</span>
              </div>
              <button
                onClick={() => go(1)}
                className="w-5 h-5 flex items-center justify-center rounded text-white/25 hover:text-white/70 hover:bg-white/5 transition-all"
              >
                <ChevronDown size={12} />
              </button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {showPopover && (
          <MessagePopover announcement={current} onClose={() => setShowPopover(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
