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
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={() => {
        if (closeOnBackdrop && !isLoading) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirmation-modal-title"
        className="w-full max-w-md rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {icon && (
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-(--surface-secondary)">
            {icon}
          </div>
        )}

        <h2
          id="confirmation-modal-title"
          className="text-xl font-bold text-(--text-primary)"
        >
          {title}
        </h2>

        <div className="mt-3 text-sm leading-6 text-(--text-secondary)">
          {description}
        </div>

        <div className="mt-7 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="rounded-xl border border-(--border) px-5 py-2.5 text-sm font-semibold text-(--text-secondary) transition hover:bg-(--surface-secondary) disabled:cursor-not-allowed disabled:opacity-50"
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
                : "bg-(--primary) hover:bg-(--primary-hover)"
            }`}
          >
            {isLoading ? confirmLoadingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
