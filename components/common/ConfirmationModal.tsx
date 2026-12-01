
import type { ReactNode } from "react";

interface ConfirmationModalProps {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  icon?: ReactNode;
  isLoading?: boolean;
  confirmLoadingLabel?: string;
  confirmVariant?: "primary" | "danger";
  closeOnBackdrop?: boolean;
}

export default function ConfirmationModal({
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
  icon,
  isLoading = false,
  confirmLoadingLabel = "Please wait...",
  confirmVariant = "primary",
  closeOnBackdrop = false,
}: ConfirmationModalProps) {
  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-[#123d4a]/40 p-4 backdrop-blur-sm"
      onClick={() => {
        if (closeOnBackdrop && !isLoading) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirmation-modal-title"
        className="w-full max-w-md rounded-2xl border border-[#E7EDF1] bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {icon && (
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#E4F7F3]">
            {icon}
          </div>
        )}

        <h2
          id="confirmation-modal-title"
          className="text-xl font-bold text-[#142D46]"
        >
          {title}
        </h2>

        <div className="mt-3 text-sm leading-6 text-[#7B8798]">
          {description}
        </div>

        <div className="mt-7 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="rounded-xl border border-[#E7EDF1] px-5 py-2.5 text-sm font-semibold text-[#536b72] transition hover:bg-[#F5F8FA] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`rounded-xl px-5 py-2.5 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
              confirmVariant === "danger"
                ? "bg-red-500 hover:bg-red-600"
                : "bg-[#00A98F] hover:bg-[#008F75]"
            }`}
          >
            {isLoading ? confirmLoadingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
