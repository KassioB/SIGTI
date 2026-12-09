import { useCallback, useEffect, useRef, useState } from "react";
import { PiCheckCircleFill, PiInfoFill, PiWarningCircleFill, PiXBold } from "react-icons/pi";
import { useToast } from "../../hooks/useToast";
import { type Toast } from "../../context/toastContextInstance";

const DURATION = 4000;

const STYLES = {
  success: { icon: <PiCheckCircleFill />, color: "text-success", bar: "bg-success" },
  error: { icon: <PiWarningCircleFill />, color: "text-critical", bar: "bg-critical" },
  info: { icon: <PiInfoFill />, color: "text-primary", bar: "bg-primary" },
};

export const ToastContainer = () => {
  const { toasts, removeToast } = useToast();

  return (
    <div
      className="pointer-events-none fixed inset-x-3 bottom-3 z-[100] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:items-end"
      role="region"
      aria-label="Avisos"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
      ))}
    </div>
  );
};

const ToastCard = ({ toast, onClose }: { toast: Toast; onClose: () => void }) => {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(100);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const style = STYLES[toast.type];

  const handleClose = useCallback(() => {
    setVisible(false);
    setTimeout(onClose, 200);
  }, [onClose]);

  const startTimer = useCallback(() => {
    const startTime = Date.now();
    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      setProgress(100 - (elapsed / DURATION) * 100);
      if (elapsed >= DURATION) {
        if (timerRef.current) clearInterval(timerRef.current);
        handleClose();
      }
    }, 50);
  }, [handleClose]);

  useEffect(() => {
    const enterTimer = setTimeout(() => setVisible(true), 10);
    startTimer();
    return () => {
      clearTimeout(enterTimer);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [startTimer]);

  const pause = () => {
    if (timerRef.current) clearInterval(timerRef.current);
  };

  return (
    <div
      role={toast.type === "error" ? "alert" : "status"}
      onMouseEnter={pause}
      onMouseLeave={startTimer}
      className={`pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white py-3 pl-3.5 pr-10 text-sm shadow-lg shadow-slate-900/10 transition-all duration-200 sm:w-[360px] ${
        visible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
      }`}
    >
      <span className={`mt-px text-lg ${style.color}`} aria-hidden="true">
        {style.icon}
      </span>
      <p className="flex-1 font-medium leading-snug text-slate-800">{toast.text}</p>
      <button
        type="button"
        onClick={handleClose}
        className="absolute right-2 top-2 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        aria-label="Fechar aviso"
      >
        <PiXBold aria-hidden="true" />
      </button>
      <div className="absolute bottom-0 left-0 h-0.5 w-full bg-slate-100" aria-hidden="true">
        <div className={`h-full ${style.bar} opacity-60`} style={{ width: `${Math.max(progress, 0)}%` }} />
      </div>
    </div>
  );
};
