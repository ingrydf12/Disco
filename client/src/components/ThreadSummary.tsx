import { useMemo } from "react";
import type { PaperAnalysis } from "../types/PaperAnalysis.types";
import {
  REVIEW_TYPES,
  type ReviewType,
} from "../types/LiteratureReviewType.types";
import type { ThreadDetail } from "../types/ChatHistory.types";

interface ThreadSummaryCardProps {
  thread: ThreadDetail | null;
  loading: boolean;
  selectedPaperId?: string | null;
  onSelectPaperAnalysis: (analysis: PaperAnalysis) => void;
}

export function ThreadSummaryCard({
  thread,
  loading,
  selectedPaperId,
  onSelectPaperAnalysis,
}: ThreadSummaryCardProps) {
  const papers = useMemo(
    () => (Array.isArray(thread?.papers) ? thread.papers : []),
    [thread?.papers],
  );

  const aggregatedTags = useMemo(() => {
    const datasets = new Set<string>();
    const concepts = new Set<string>();

    for (const item of papers) {
      item.analysis?.datasets_used?.forEach((d) => d && datasets.add(d));
      item.analysis?.concepts_and_keywords?.forEach(
        (c) => c && concepts.add(c),
      );
    }

    return {
      datasets: Array.from(datasets).slice(0, 6),
      concepts: Array.from(concepts).slice(0, 8),
    };
  }, [papers]);

  if (loading) {
    return (
      <div
        role="status"
        className="w-full rounded-xl border border-platinum/30 bg-slate-900/60 p-4 text-xs text-slate-600"
      >
        Carregando resumo do grupo...
      </div>
    );
  }

  if (!thread) return null;

  return (
    <section
      aria-label="Resumo do grupo selecionado"
      className="flex flex-col w-full gap-5 rounded-md bg-surface/95 backdrop-blur-sm p-4 text-ink-primary"
    >
      <div className="flex flex-wrap items-center justify-between gap-5 border-b border-border pb-2">
        <div>
          <h2 className="text-lg font-semibold text-ink-primary">
            Grupo: <b>{thread.title || `Grupo #${thread.id}`}</b>
          </h2>
          <p className="text-xs text-ink-muted">
            {papers.length}{" "}
            {papers.length === 1
              ? "artigo analisado neste grupo"
              : "artigos analisados neste grupo"}
          </p>
        </div>
      </div>

      {papers.length === 0 ? (
        <p className="text-sm text-ink-muted">
          Este grupo ainda está vazio. Envie um PDF abaixo para começar a
          revisão ou espere finalizar a análise atual para ver o resumo aqui.
        </p>
      ) : (
        <>
          {(aggregatedTags.datasets.length > 0 ||
            aggregatedTags.concepts.length > 0) && (
            <div className="flex flex-wrap gap-1.5">
              {aggregatedTags.datasets.map((ds) => (
                <span
                  key={`ds-${ds}`}
                  className="rounded-full border border-accent-blue/45 bg-accent-blue/20 px-2.5 py-0.5 text-xs text-accent-blue-soft"
                >
                  Dataset: {ds}
                </span>
              ))}
              {aggregatedTags.concepts.map((concept) => (
                <span
                  key={`c-${concept}`}
                  className="rounded-full border border-accent-pink/45 bg-accent-pink/20 px-2.5 py-0.5 text-xs text-accent-pink-soft"
                >
                  {concept}
                </span>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Artigos analisados (clique para rever o resumo)
            </p>
            <ul className="space-y-2">
              {papers.map((item) => {
                const isSelected = selectedPaperId === item.paper_id;
                const modeTag =
                  REVIEW_TYPES[item.review_type as ReviewType]?.label ??
                  item.review_type;

                return (
                  <li key={item.paper_id}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        onSelectPaperAnalysis({
                          ...item.analysis,
                          paper_id: item.paper_id,
                          review_type:
                            item.analysis?.review_type ?? item.review_type,
                          title: item.analysis?.title || item.title,
                          year: item.analysis?.year ?? item.year,
                          authors: item.analysis?.authors?.length
                            ? item.analysis.authors
                            : item.authors,
                        })
                      }
                      className={`flex w-full items-center justify-between hover:cursor-pointer gap-2 rounded-lg px-4 py-4 text-left text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        isSelected
                          ? "bg-slate-800 ring-2 ring-interactive-idle"
                          : "bg-slate-950/60 hover:bg-slate-800"
                      }`}
                    >
                      <span className="truncate font-medium text-cool-white">
                        {item.title}
                      </span>
                      <span className="flex shrink-0 items-center gap-2 text-cool-white">
                        <span className="rounded bg-chinese-black/90 px-1.5 py-0.5 text-xs">
                          {modeTag}
                        </span>
                        <span>
                          <b>Ano:</b> {item.year ?? "não identificado"}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}
