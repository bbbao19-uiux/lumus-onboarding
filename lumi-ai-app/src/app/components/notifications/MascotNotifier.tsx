import { useState, useEffect, useRef } from "react";
import { X, AlertCircle, Info, Zap, Move, ShieldCheck, ShieldX } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import mascotImg from "../../../imports/image-3.png";

export interface MascotAnnouncement {
  id: string;
  type: "info" | "urgent" | "system" | "permission_granted" | "permission_denied";
  title: string;
  message: string;
  time: string;
  greeting?: string;
}

interface Props {
  announcement: MascotAnnouncement | null;
  onDismiss: () => void;
}

const RANDOM_GREETINGS = [
  "Này, bạn có thông báo mới nè! 👋",
  "Psst~ có tin nhắn cho bạn đây!",
  "Ding ding! Check cái này nào~ 🔔",
  "Hé bạn ơi, mình gửi thứ này nè!",
  "Tin mới toanh luôn, đọc nhanh lên! ✨",
];

const TYPE_CONFIG = {
  info:               { icon: Info,        color: "text-blue-400",    label: "Thông tin"  },
  urgent:             { icon: AlertCircle, color: "text-amber-400",   label: "Khẩn cấp"  },
  system:             { icon: Zap,         color: "text-emerald-400", label: "Hệ thống"   },
  permission_granted: { icon: ShieldCheck, color: "text-emerald-400", label: "Đã cấp quyền" },
  permission_denied:  { icon: ShieldX,     color: "text-red-400",     label: "Từ chối"    },
};

export function MascotNotifier({ announcement, onDismiss }: Props) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [mascotHovered, setMascotHovered] = useState(false);
  const [randomGreeting] = useState(
    () => RANDOM_GREETINGS[Math.floor(Math.random() * RANDOM_GREETINGS.length)]
  );

  useEffect(() => { setShowDetail(false); }, [announcement?.id]);

  if (!announcement) return null;

  const c = TYPE_CONFIG[announcement.type];
  const greeting = announcement.greeting ?? randomGreeting;

  return (
    <>
      {/* Full-screen drag area */}
      <div ref={overlayRef} className="fixed inset-0 z-[200] pointer-events-none overflow-hidden">
        <AnimatePresence>
          {announcement && (
            <motion.div
              key={announcement.id}
              drag
              dragConstraints={overlayRef}
              dragMomentum={false}
              dragElastic={0.05}
              onDragStart={() => setIsDragging(true)}
              onDragEnd={() => setIsDragging(false)}
              whileDrag={{ scale: 1.03 }}
              initial={{ y: 120, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 120, opacity: 0 }}
              transition={{ type: "spring", stiffness: 280, damping: 22 }}
              style={{ position: "absolute", bottom: 24, right: 24 }}
              className="pointer-events-auto flex flex-col items-end gap-2 select-none"
            >
              {/* Speech bubble */}
              <motion.div
                initial={{ opacity: 0, scale: 0.88, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ delay: 0.28, duration: 0.2, ease: "easeOut" }}
                className="relative w-[230px]"
              >
                <div className="bg-[#1a1d2e] border border-[#ffffff10] rounded-2xl rounded-br-none shadow-2xl overflow-hidden">
                  {/* Greeting */}
                  <div className="px-4 pt-3 pb-2 pr-8">
                    <p className="text-[11px] text-white/50 leading-snug">{greeting}</p>
                  </div>

                  {/* Notification content — click for detail */}
                  <button
                    onClick={() => !isDragging && setShowDetail(true)}
                    className="w-full text-left px-4 pb-3 group"
                  >
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className={`text-[9px] font-semibold uppercase tracking-widest ${c.color}`}>
                        {c.label}
                      </span>
                      <span className="text-[9px] text-white/20">{announcement.time}</span>
                    </div>
                    <p className="text-[12px] font-semibold text-white leading-snug mb-1">
                      {announcement.title}
                    </p>
                    <p className="text-[11px] text-white/50 leading-relaxed line-clamp-3">
                      {announcement.message}
                    </p>
                    <p className="text-[9px] text-white/25 mt-2 group-hover:text-white/45 transition-colors">
                      Xem chi tiết →
                    </p>
                  </button>
                </div>

                {/* Dismiss */}
                <button
                  onClick={onDismiss}
                  className="absolute top-2.5 right-2.5 text-white/20 hover:text-white/60 transition-colors"
                >
                  <X size={12} />
                </button>

                {/* Bubble tail */}
                <div className="absolute -bottom-px right-0 w-0 h-0"
                  style={{ borderLeft: "10px solid transparent", borderTop: "10px solid rgba(255,255,255,0.063)" }} />
                <div className="absolute -bottom-[7px] right-0 w-0 h-0"
                  style={{ borderLeft: "8px solid transparent", borderTop: "8px solid #1a1d2e" }} />
              </motion.div>

              {/* Mascot image — drag from anywhere */}
              <div
                className="relative"
                onMouseEnter={() => setMascotHovered(true)}
                onMouseLeave={() => setMascotHovered(false)}
              >
                {/* Hover tooltip */}
                <AnimatePresence>
                  {(mascotHovered || isDragging) && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.9 }}
                      transition={{ duration: 0.12 }}
                      className="absolute -top-8 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#1a1d2e] border border-white/10 shadow-lg whitespace-nowrap"
                    >
                      <Move size={10} className={isDragging ? "text-white/70" : "text-white/40"} />
                      <span className="text-[9px] text-white/40">
                        {isDragging ? "Đang di chuyển..." : "Giữ để di chuyển"}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Float animation, cursor reflects drag intent */}
                <motion.div
                  animate={isDragging ? { y: 0 } : { y: [0, -5, 0] }}
                  transition={
                    isDragging
                      ? { duration: 0 }
                      : { duration: 2.8, repeat: Infinity, ease: "easeInOut" }
                  }
                  onClick={() => !isDragging && setShowDetail(true)}
                  className={isDragging ? "cursor-grabbing" : "cursor-grab active:cursor-grabbing"}
                >
                  <div className="w-[68px] h-[68px] rounded-2xl overflow-hidden shadow-xl">
                    <img src={mascotImg} alt="mascot" className="w-full h-full object-cover object-top" />
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Detail popup */}
      <AnimatePresence>
        {showDetail && announcement && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-black/55 backdrop-blur-sm"
            onClick={(e) => { if (e.target === e.currentTarget) setShowDetail(false); }}
          >
            <motion.div
              initial={{ scale: 0.93, opacity: 0, y: 14 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 6 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="w-full max-w-sm bg-[#1a1d2e] border border-[#ffffff0f] rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="flex items-center gap-3 px-5 py-4 border-b border-[#ffffff08]">
                <div className="w-9 h-9 rounded-xl overflow-hidden flex-none">
                  <img src={mascotImg} alt="mascot" className="w-full h-full object-cover object-top" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-white/35">Thông báo từ Owner</p>
                  <span className={`text-[9px] font-semibold uppercase tracking-widest ${c.color}`}>{c.label}</span>
                </div>
                <span className="text-[9px] text-white/20 flex-none">{announcement.time}</span>
                <button
                  onClick={() => { setShowDetail(false); onDismiss(); }}
                  className="flex-none text-white/20 hover:text-white/60 transition-colors ml-1"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="px-5 py-4">
                <p className="text-[14px] font-semibold text-white mb-2.5 leading-snug">{announcement.title}</p>
                <p className="text-[12px] text-[#9ca3af] leading-relaxed whitespace-pre-wrap">{announcement.message}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
