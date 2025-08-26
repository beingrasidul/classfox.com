import { useToast } from "@/hooks/use-toast";
import { Check, X, AlertCircle, Info } from "lucide-react";

export default function ToastNotification() {
  const { toasts, dismiss } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {toasts.map((toast) => {
        const isSuccess = !toast.variant || toast.variant === "default";
        const isError = toast.variant === "destructive";
        
        return (
          <div
            key={toast.id}
            className={`bg-white border rounded-lg shadow-lg p-4 flex items-center space-x-3 min-w-[300px] ${
              isSuccess
                ? "border-secondary/20"
                : isError
                ? "border-destructive/20"
                : "border-slate-200"
            }`}
            data-testid={`toast-${toast.id}`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                isSuccess
                  ? "bg-secondary"
                  : isError
                  ? "bg-destructive"
                  : "bg-primary"
              }`}
            >
              {isSuccess ? (
                <Check className="text-white" size={16} />
              ) : isError ? (
                <AlertCircle className="text-white" size={16} />
              ) : (
                <Info className="text-white" size={16} />
              )}
            </div>
            <div className="flex-1">
              {toast.title && (
                <p
                  className={`font-medium ${
                    isSuccess
                      ? "text-secondary"
                      : isError
                      ? "text-destructive"
                      : "text-primary"
                  }`}
                >
                  {toast.title}
                </p>
              )}
              {toast.description && (
                <p className="text-sm text-slate-700">{toast.description}</p>
              )}
            </div>
            <button
              className="text-slate-400 hover:text-slate-600"
              onClick={() => dismiss(toast.id)}
              data-testid={`toast-close-${toast.id}`}
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
