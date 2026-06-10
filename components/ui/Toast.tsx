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
      className: "bg-emerald-600",
    },
    error: {
      icon: XCircle,
      className: "bg-red-600",
    },
    info: {
      icon: Info,
      className: "bg-[#1e6508]",
    },
    warning: {
      icon: AlertTriangle,
      className: "bg-amber-500 text-gray-900",
    },
  };

  const { icon: Icon, className } = config[type];

  return (
    <div className={`${className} px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 min-w-[300px] border border-black/5 animate-[slideIn_0.3s_ease-out] ${type === "warning" ? "text-gray-900" : "text-white"}`}>
      <Icon className="w-5 h-5 flex-shrink-0" />
      <p className="flex-1 text-sm font-semibold">{message}</p>
      <button
        onClick={() => onClose(id)}
        className="hover:bg-white/20 rounded-md p-1 transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
