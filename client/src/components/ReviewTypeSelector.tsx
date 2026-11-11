import { type ReviewType } from "../services/integration";
import { useState } from "react";
import { AiFillCaretDown, AiFillCheckSquare } from "react-icons/ai";

interface SelectReviewTypeProps {
  value: ReviewType;
  onChange: (value: ReviewType) => void;
  disabled?: boolean;
}

export function SelectReviewType({
  value,
  onChange,
  disabled,
}: SelectReviewTypeProps) {
  const [open, setOpen] = useState(false);
  const options: ReviewType[] = ["narrative", "investigative", "systematic"];

  const handleSelect = (option: ReviewType) => {
    onChange(option);
    setOpen(false);
  };

  return (
    <div className="flex flex-col w-full max-w-xl space-y-2">
      <h2 className="text-sm font-medium text-slate-500">Tipo de revisão</h2>

      <div className="relative inline-block w-full">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
          className="flex items-center justify-between w-full
            rounded-xl border border-slate-200
            bg-white dark:bg-[#303030] dark:border-[#444]
            px-4 py-3 text-sm font-medium
            text-slate-800 dark:text-white
            hover:bg-slate-50 dark:hover:bg-[#383838]
            disabled:opacity-50 disabled:cursor-not-allowed
            transition-colors"
        >
          <span className="capitalize">{value}</span>

          <AiFillCaretDown
            size={18}
            className={`transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {open && !disabled && (
          <div className="absolute z-50 mt-2 w-full rounded-xl border border-slate-200 dark:border-[#444] bg-white dark:bg-[#303030] shadow-lg p-1.5 animate-in fade-in slide-in-from-top-1">
            {options.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => handleSelect(type)}
                className="flex items-center justify-between w-full rounded-lg px-3 py-2.5 text-sm capitalize text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#404040] transition-colors"
              >
                {type}
                {value === type && (
                  <AiFillCheckSquare size={20} className="text-green-300" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
