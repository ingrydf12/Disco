import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { IoCheckmark, IoCopyOutline } from "react-icons/io5";
import {
  REVIEW_TYPES,
  type ReviewType,
} from "../types/LiteratureReviewType.types";
import {
  formatAsMarkdown,
  PRETTYFORMAT,
  verifyEmpty,
  type ResultFieldMap,
} from "../utils/copyMarkdownResult";
import { DiscoIcon } from "../assets/disco-icon";

interface ResultCardProps {
  result: Record<string, unknown> | null;
  labels?: ResultFieldMap;
  hidden?: string[];
  longForm?: string[];
  titleKey?: string;
  showEmpty?: boolean;
}

function unwrap(result: Record<string, unknown>): Record<string, unknown> {
  if (result.data && typeof result.data === "object") {
    const d = result.data as Record<string, unknown>;
    if (d.paper && typeof d.paper === "object") {
      return d.paper as Record<string, unknown>;
    }
    return d;
  }
  if (result.paper && typeof result.paper === "object") {
    return result.paper as Record<string, unknown>;
  }
  return result;
}

const PILL_STYLES: Record<string, string> = {
  datasets_used: "border-blue-500/30 bg-blue-500/15 text-blue-300",
  concepts_and_keywords: "border-pink-500/30 bg-pink-500/15 text-pink-300",
  authors: "border-cyan-500/30 bg-cyan-500/15 text-cyan-300",
};

const renderValue = (v: unknown, fieldKey = "", depth = 0): React.ReactNode => {
  if (Array.isArray(v)) {
    if (v.length === 0) return <span className="text-slate-500 italic">—</span>;

    if (v.every((x) => typeof x !== "object" || x === null)) {
      const pillClass = PILL_STYLES[fieldKey];
      if (pillClass) {
        return (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {v.map((item, i) => (
              <span
                key={`${fieldKey}-${i}`}
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${pillClass}`}
              >
                {String(item)}
              </span>
            ))}
          </div>
        );
      }

      return (
        <ul className="space-y-1.5 text-slate-200">
          {v.map((item, i) => (
            <li key={i} className="flex items-start gap-2 leading-relaxed">
              <span
                aria-hidden="true"
                className="mt-2 size-1.5 shrink-0 rounded-full bg-interactive-idle"
              />
              <span>{String(item)}</span>
            </li>
          ))}
        </ul>
      );
    }

    return (
      <div className="space-y-2">
        {v.map((item, i) => (
          <div key={i} className="border-l border-slate-700 pl-3">
            {renderValue(item, fieldKey, depth + 1)}
          </div>
        ))}
      </div>
    );
  }

  if (typeof v === "object" && v !== null) {
    const entries = Object.entries(v as Record<string, unknown>);
    if (entries.length === 0)
      return <span className="text-slate-500 italic">—</span>;
    return (
      <div className="space-y-1">
        {entries.map(([k, val]) => (
          <div key={k} className="text-sm">
            <strong className="text-cool-white">{PRETTYFORMAT(k)}:</strong>{" "}
            {renderValue(val, k, depth + 1)}
          </div>
        ))}
      </div>
    );
  }

  return <span className="leading-relaxed text-slate-200">{String(v)}</span>;
};

export function AnalysisResult({
  result,
  labels = {},
  hidden = [],
  longForm = [],
  titleKey = "title",
  showEmpty = false,
}: ResultCardProps) {
  const [copied, setCopied] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  if (!result) return null;

  const flat = unwrap(result);
  const entries = Object.entries(flat).filter(
    ([k, v]) =>
      k !== titleKey && !hidden.includes(k) && (showEmpty || !verifyEmpty(v)),
  );

  const title = !verifyEmpty(flat[titleKey])
    ? String(flat[titleKey])
    : "Resultados extraídos";

  if (entries.length === 0 && verifyEmpty(flat[titleKey])) return null;

  const paperId = String(flat.paper_id ?? title);
  const reviewTypeKey = String(flat.review_type ?? "") as ReviewType;
  const reviewLabel = REVIEW_TYPES[reviewTypeKey]?.label;

  const short: [string, unknown][] = [];
  const long: [string, unknown][] = [];
  for (const [k, v] of entries) {
    (longForm.includes(k) ? long : short).push([k, v]);
  }

  const handleCopyMarkdown = async () => {
    try {
      const md = formatAsMarkdown(title, entries, labels);
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.log(`Falha ao copiar o resultado: ${error}`);
    }
  };

  return (
    <AnimatePresence mode="wait">
      <motion.article
        key={paperId}
        aria-label={`Ficha de análise: ${title}`}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={prefersReducedMotion ? undefined : { opacity: 0, y: 12 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="w-full space-y-4 rounded-md bg-chinese-black p-4 text-soft-white shadow-lg sm:p-5"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 pb-3">
          <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:gap-4">
            <div className="shrink-0 pt-0.5">
              <DiscoIcon aria-hidden="true" size={64} variant="nice" />
            </div>

            <div className="flex min-w-0 flex-1 flex-col items-start space-y-1.5 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold uppercase tracking-wide text-interactive-idle sm:text-base">
                  Extração completa
                </span>
                {reviewLabel && (
                  <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-300">
                    Tipo: {reviewLabel}
                  </span>
                )}
              </div>

              <h3 className="text-lg font-bold leading-snug text-white sm:text-xl">
                {title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            aria-label="Copiar ficha em Markdown"
            title="Copiar ficha em Markdown"
            className="flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs font-medium text-slate-300 transition hover:cursor-pointer hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {copied ? (
              <>
                <IoCheckmark className="size-4 text-emerald-400" />
                <span className="hidden sm:inline">Copiado</span>
              </>
            ) : (
              <>
                <IoCopyOutline className="size-4" />
                <span className="hidden sm:inline">Copiar</span>
              </>
            )}
          </button>
        </header>

        {short.length > 0 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {short.map(([k, v]) => (
              <div
                key={k}
                className="rounded-lg border border-slate-800/80 bg-slate-950/40 p-3 text-sm"
              >
                <strong className="mb-1 block text-xs font-semibold tracking-wider text-slate-400 uppercase">
                  {labels[k] ?? PRETTYFORMAT(k)}
                </strong>
                <div className={verifyEmpty(v) ? "text-slate-500 italic" : ""}>
                  {verifyEmpty(v) ? "—" : renderValue(v, k)}
                </div>
              </div>
            ))}
          </div>
        )}

        {long.length > 0 && (
          <div className="space-y-3 border-t border-slate-800 pt-3">
            {long.map(([k, v], idx) => (
              <motion.section
                key={k}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.2,
                  delay: prefersReducedMotion ? 0 : Math.min(idx * 0.05, 0.2),
                }}
                className="rounded-lg border border-slate-800/80 bg-slate-950/40 p-3.5 text-sm"
              >
                <strong className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-400 uppercase">
                  {labels[k] ?? PRETTYFORMAT(k)}
                </strong>
                <div
                  className={`whitespace-pre-wrap ${verifyEmpty(v) ? "text-slate-500 italic" : ""}`}
                >
                  {verifyEmpty(v)
                    ? "Não identificado. Idealmente, verifique as referências ao identificador no artigo enviado."
                    : renderValue(v, k)}
                </div>
              </motion.section>
            ))}
          </div>
        )}
      </motion.article>
    </AnimatePresence>
  );
}
