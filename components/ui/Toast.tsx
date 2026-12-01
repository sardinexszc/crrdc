"use client";

import { useEffect } from "react";
import { CheckCircle, XCircle, Info, AlertTriangle, X } from "lucide-react";

interface ToastProps {
  id: string;
  message: string;
  type: "success" | "error" | "info" | "warning";
  onClose: (id: string) => void;
}

export function Toast({ id, message, type, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(id);
    }, 3000);

    return () => clearTimeout(timer);
  }, [id, onClose]);

  const config = {
    success: {
      icon: CheckCircle,
      className: "bg-brand-800/95",
    },
    error: {
      icon: XCircle,
      className: "bg-red-600/95",
    },
    info: {
      icon: Info,
      className: "bg-brand-950/95",
    },
    warning: {
      icon: AlertTriangle,
      className: "bg-gold-400/95 text-gray-900",
    },
  };

  const { icon: Icon, className } = config[type];

  return (
    <div className={`${className} flex min-w-[300px] items-center gap-3 rounded-full border border-white/20 px-5 py-3 shadow-[0_18px_40px_-16px_rgb(11_42_18/0.55)] backdrop-blur-xl animate-[slideIn_0.3s_ease-out] ${type === "warning" ? "text-gray-900" : "text-white"}`}>
      <Icon className="w-5 h-5 flex-shrink-0" />
      <p className="flex-1 text-sm font-semibold">{message}</p>
      <button
        onClick={() => onClose(id)}
        className="rounded-full p-1 transition-colors hover:bg-white/20"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
