import {
  REVIEW_TYPE_OPTIONS,
  type ReviewType,
} from "../types/LiteratureReviewType.types";
import { useEffect, useId, useRef, useState } from "react";
import { AiFillCaretDown, AiFillCheckSquare } from "react-icons/ai";

interface SelectReviewTypeProps {
  value: ReviewType;
  onChange: (v: ReviewType) => void;
  disabled?: boolean;
}

export function SelectReviewType({
  value,
  onChange,
  disabled,
}: SelectReviewTypeProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(
      0,
      REVIEW_TYPE_OPTIONS.findIndex((o) => o.value === value),
    ),
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();

  const current = REVIEW_TYPE_OPTIONS.find((o) => o.value === value);

  //sync
  useEffect(() => {
    if (open) {
      setActiveIndex(
        Math.max(
          0,
          REVIEW_TYPE_OPTIONS.findIndex((o) => o.value === value),
        ),
      );
    }
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const commit = (next: ReviewType) => {
    onChange(next);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) setOpen(true);
        else setActiveIndex((i) => (i + 1) % REVIEW_TYPE_OPTIONS.length);
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!open) setOpen(true);
        else
          setActiveIndex(
            (i) =>
              (i - 1 + REVIEW_TYPE_OPTIONS.length) % REVIEW_TYPE_OPTIONS.length,
          );
        break;
      case "Home":
        if (open) {
          e.preventDefault();
          setActiveIndex(0);
        }
        break;
      case "End":
        if (open) {
          e.preventDefault();
          setActiveIndex(REVIEW_TYPE_OPTIONS.length - 1);
        }
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (open) commit(REVIEW_TYPE_OPTIONS[activeIndex].value);
        else setOpen(true);
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          setOpen(false);
        }
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };

  return (
    <div className="flex flex-col w-full space-y-2 py-5">
      <h2 className="text-sm font-medium text-cool-white">Tipo de revisão</h2>

      <div ref={rootRef} className="relative inline-block w-full">
        <button
          ref={buttonRef}
          type="button"
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
          onKeyDown={handleKeyDown}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          className="flex items-center justify-between w-full
            rounded-xl
            bg-chinese-black
            text-white 
            px-4 py-3 text-sm font-medium
            hover:bg-chinese-black/60
            disabled:opacity-50 disabled:cursor-not-allowed
            transition-colors hover:cursor-pointer"
        >
          <span>{current?.label ?? value}</span>

          <AiFillCaretDown
            size={18}
            aria-hidden
            className={`transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {open && !disabled && (
          <ul
            id={listboxId}
            role="listbox"
            aria-label="Tipo de revisão"
            aria-activedescendant={`${listboxId}-${REVIEW_TYPE_OPTIONS[activeIndex].value}`}
            className="absolute z-50 mt-1 w-full rounded-xl bg-chinese-black shadow-lg p-1.5 animate-in fade-in slide-in-from-top-1"
          >
            {REVIEW_TYPE_OPTIONS.map((opt, index) => {
              const selected = opt.value === value;
              const active = index === activeIndex;
              return (
                <li
                  key={opt.value}
                  id={`${listboxId}-${opt.value}`}
                  role="option"
                  aria-selected={selected}
                  title={opt.description}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => commit(opt.value)}
                  className={`flex items-center justify-between w-full rounded-lg px-3 py-2.5 text-sm text-left cursor-pointer transition-colors ${
                    active ? "bg-chinese-black" : ""
                  } text-slate-700 dark:text-slate-200`}
                >
                  <div className="flex flex-col">
                    <span className="text-white text-sm font-semibold">
                      {opt.label}
                    </span>
                    {opt.description && (
                      <span className="text-xs text-slate-400">
                        {opt.description}
                      </span>
                    )}
                  </div>
                  {selected && (
                    <AiFillCheckSquare
                      size={20}
                      aria-hidden
                      className="text-green-300 shrink-0"
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
