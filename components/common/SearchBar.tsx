import { Search, X } from "lucide-react";

interface SearchBarProps {
  onClear?: () => void;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  iconSize?: number;
  inputType?: "text" | "search";
  iconPosition?: "left" | "inline";
}

export default function SearchBar({
  onClear,
  value,
  onChange,
  placeholder = "Search...",
  className = "",
  inputClassName = "",
  iconSize = 18,
  inputType = "search",
  iconPosition = "left",
}: SearchBarProps) {
  const isInline = iconPosition === "inline";

  return (
    <div
      className={`${isInline ? "relative flex items-center" : "relative"} ${className}`}
    >
      <Search
        size={iconSize}
        className={
          isInline
            ? "shrink-0 text-[#7B8798]"
            : "absolute left-3.5 top-1/2 -translate-y-1/2 text-[#829397]"
        }
      />

            <input
        type={inputType}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={`${
          isInline
            ? "min-w-0 flex-1 bg-transparent outline-none transition placeholder:text-[#9AA6B2]"
            : "w-full rounded-xl border border-[#E7EDF1] bg-white py-3 pl-10 pr-4 text-sm text-[#142D46] outline-none transition placeholder:text-[#9AA6B2] focus:border-[#00BFA5] focus:ring-2 focus:ring-[#00BFA5]/10"
        } ${onClear ? "pr-10" : ""} ${inputClassName}`}
      />

      {onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search and filters"
          className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#7B8798] transition hover:bg-[#E4F7F3] hover:text-[#00A995]"
        >
          <X size={17} />
        </button>
      )}
    </div>
  );
}
