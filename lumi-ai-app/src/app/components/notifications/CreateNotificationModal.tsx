import { useState } from "react";
import { X, Bell, Send, AlertCircle, Info, Zap } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface CreateNotificationModalProps {
  onClose: () => void;
  onSend: (notification: { title: string; message: string; type: "info" | "urgent" | "system" }) => void;
}

export function CreateNotificationModal({ onClose, onSend }: CreateNotificationModalProps) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<"info" | "urgent" | "system">("info");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !message) return;
    onSend({ title, message, type });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="w-full max-w-md bg-[#1a1d2e] border border-[#ffffff0f] rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#ffffff0f]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <Bell size={16} className="text-emerald-400" />
            </div>
            <div>
              <h3 className="text-[14px] font-semibold text-white">Tạo thông báo mới</h3>
              <p className="text-[10px] text-[#6b7280]">Gửi tới tất cả thành viên trong Department</p>
            </div>
          </div>
          <button onClick={onClose} className="text-[#4b5563] hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-2">
            <label className="text-[11px] font-medium text-[#9ca3af] ml-1">Tiêu đề thông báo</label>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Cập nhật tài liệu thiết kế Q3"
              className="w-full bg-[#0f1117] border border-[#ffffff0f] rounded-xl px-4 py-2.5 text-[13px] text-white outline-none focus:border-emerald-500/50 transition-colors"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-medium text-[#9ca3af] ml-1">Nội dung</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Nhập nội dung thông báo chi tiết..."
              rows={4}
              className="w-full bg-[#0f1117] border border-[#ffffff0f] rounded-xl px-4 py-2.5 text-[13px] text-white outline-none focus:border-emerald-500/50 transition-colors resize-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-medium text-[#9ca3af] ml-1">Loại thông báo</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "info", label: "Thông tin", icon: Info, color: "text-blue-400", bg: "bg-blue-500/10" },
                { id: "urgent", label: "Khẩn cấp", icon: AlertCircle, color: "text-amber-400", bg: "bg-amber-500/10" },
                { id: "system", label: "Hệ thống", icon: Zap, color: "text-emerald-400", bg: "bg-emerald-500/10" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setType(t.id as any)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all ${
                    type === t.id
                      ? "bg-[#252a41] border-emerald-500/50"
                      : "bg-[#0f1117] border-[#ffffff0f] hover:border-[#ffffff20]"
                  }`}
                >
                  <t.icon size={16} className={t.color} />
                  <span className={`text-[10px] font-medium ${type === t.id ? "text-white" : "text-[#6b7280]"}`}>
                    {t.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#252a41] text-[13px] font-medium text-white hover:bg-[#2d334d] transition-colors"
            >
              Huỷ bỏ
            </button>
            <button
              type="submit"
              disabled={!title || !message}
              className="flex-[2] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-[13px] font-medium text-white transition-all shadow-lg shadow-emerald-900/20"
            >
              <Send size={14} />
              Gửi thông báo
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
