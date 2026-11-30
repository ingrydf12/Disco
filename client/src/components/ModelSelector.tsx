import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";

type ModelSelectProps = {
  models: string[];
  value: string;
  activeValue?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-active-user";

export function ModelSelector({
  models,
  value,
  activeValue,
  onChange,
  disabled,
}: ModelSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const labelId = useId();
  const valueId = useId();
  const listId = useId();
  const hintId = useId();

  const hasModels = models.length > 0;
  const isOpen = open && hasModels;

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const handleSelect = (model: string) => {
    onChange(model);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const handleToggle = () => {
    if (!hasModels) return;
    setOpen((prev) => !prev);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-lg bg-chinese-black/40 p-2 text-sm text-cool-white"
    >
      <span id={labelId} className="sr-only">
        Modelo local do Ollama
      </span>

      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-disabled={!hasModels || undefined}
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-labelledby={`${labelId} ${valueId}`}
        aria-describedby={!hasModels ? hintId : undefined}
        onClick={handleToggle}
        className={`flex w-full items-center justify-between gap-2 rounded-md bg-mirai/20 px-1.5 py-1.5 text-sm font-medium text-active-user shadow-lg hover:cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed ${focusRing}`}
      >
        <span id={valueId} className="truncate">
          {hasModels ? value : "Nenhum modelo disponível"}
        </span>
        {isOpen ? (
          <ChevronUp size={14} aria-hidden="true" />
        ) : (
          <ChevronDown size={14} aria-hidden="true" />
        )}
      </button>

      {!hasModels && (
        <p
          id={hintId}
          className="mt-2 px-1.5 text-xs leading-relaxed text-soft-white"
        >
          Abra o Ollama e baixe um modelo para poder selecioná-lo aqui.
        </p>
      )}

      {isOpen && (
        <ul
          id={listId}
          aria-labelledby={labelId}
          className="absolute left-2 right-2 top-full z-20 max-h-60 overflow-auto rounded-lg border border-white/10 bg-chinese-black p-1 shadow-xl animate-in fade-in slide-in-from-top-1 motion-reduce:animate-none"
        >
          {models.map((m) => {
            const isSelected = m === value;
            const isActive = m === activeValue;

            return (
              <li key={m}>
                <button
                  type="button"
                  aria-current={isSelected ? "true" : undefined}
                  onClick={() => handleSelect(m)}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:cursor-pointer hover:bg-mirai/20 focus-visible:bg-mirai/20 focus-visible:outline-2 focus-visible:outline-active-user ${
                    isActive ? "font-bold text-active-user" : "text-soft-white"
                  } ${isSelected ? "bg-mirai/10" : ""}`}
                >
                  <span
                    className={`truncate ${isSelected ? "text-active-user" : ""}`}
                  >
                    {m}
                    {isActive && <span className="sr-only"> (em uso)</span>}
                  </span>
                  {isSelected && (
                    <Check
                      size={20}
                      className="shrink-0 text-active-user"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
