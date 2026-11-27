import { useCallback, useEffect, useRef, useState } from "react";
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemDelete,
  FileUploadItemMetadata,
  FileUploadItemPreview,
  FileUploadList,
  FileUploadTrigger,
} from "../components/FileUpload";
import { SelectReviewType } from "../components/ReviewTypeSelector";
import { Button } from "../components/ui/button";
import { AiOutlineUpload, AiFillCloseSquare } from "react-icons/ai";
import { useExtractPaper } from "../hooks/useExtractPaper";
import { type ReviewType } from "../types/LiteratureReviewType.types";
import { AnalysisResult } from "../components/AnalysisResult";
import { apiFetch } from "../services/api";
import { ThreadSummaryCard } from "../components/ThreadSummary";
import type { ThreadDetail } from "../types/ChatHistory.types";
import type { PaperAnalysis } from "../types/PaperAnalysis.types";
import { OllamaStatusUser } from "../components/OllamaStatusUser";
import { useOllamaStatusContext } from "../contexts/OllamaRunningContext";
import { DiscoIcon } from "../assets/disco-icon";
import { Spinner } from "../components/ui/spinner";

const DEFAULT_REVIEW_TYPE: ReviewType = "narrative";
const MAX_FILE_SIZE_MB = 8;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

interface UploadRejection {
  title: string;
  description: string;
}

export interface InteractiveChatProps {
  threadId?: number;
  refreshKey?: number;
  onEnsureThread?: (
    suggestedTitle: string,
    reviewType: ReviewType,
  ) => Promise<number | undefined>;
  onAnalysisComplete?: (paperId: string, usedThreadId?: number) => void;
}

export const InteractiveChat = ({
  threadId,
  onEnsureThread,
  onAnalysisComplete,
}: InteractiveChatProps) => {
  const [files, setFiles] = useState<File[]>([]);
  const [reviewType, setReviewType] = useState<ReviewType>(DEFAULT_REVIEW_TYPE);
  const [rejection, setRejection] = useState<UploadRejection | null>(null);
  const [threadDetail, setThreadDetail] = useState<ThreadDetail | null>(null);
  const [loadingThread, setLoadingThread] = useState(false);
  const [selectedHistoryResult, setSelectedHistoryResult] =
    useState<PaperAnalysis | null>(null);
  const { modelRunning, isOllamaReady, selectedModel, recheck } =
    useOllamaStatusContext();

  const fetchThreadDetail = useCallback(
    async (id: number, signal?: AbortSignal) => {
      setLoadingThread(true);
      try {
        const res = await apiFetch(`/history/${id}`, { signal });
        if (!res.ok) throw new Error(`Erro ${res.status}`);
        const detail = (await res.json()) as ThreadDetail;
        if (!signal?.aborted) {
          setThreadDetail(detail);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
      } finally {
        if (!signal?.aborted) {
          setLoadingThread(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (threadId === undefined) {
      setThreadDetail(null);
      return;
    }
    void fetchThreadDetail(threadId);
  }, [threadId, fetchThreadDetail]);

  useEffect(() => {
    setSelectedHistoryResult(null);

    if (threadId === undefined) {
      setThreadDetail(null);
      setLoadingThread(false);
      return;
    }

    const controller = new AbortController();
    void fetchThreadDetail(threadId, controller.signal);

    return () => {
      controller.abort();
    };
  }, [threadId, fetchThreadDetail]);

  const { loading, status, result, error, run, cancel, reset } =
    useExtractPaper();
  const skipNextThreadResetRef = useRef(false);

  useEffect(() => {
    if (skipNextThreadResetRef.current) {
      skipNextThreadResetRef.current = false;
      return;
    }
    setFiles([]);
    setRejection(null);
    reset();
  }, [threadId, reset]);

  const onFileReject = useCallback((file: File, message: string) => {
    const truncatedName =
      file.name.length > 24 ? `${file.name.slice(0, 24)}...` : file.name;
    setRejection({
      title: message,
      description: `${truncatedName} foi rejeitado`,
    });
  }, []);

  const handleFilesChange = useCallback(
    (next: File[]) => {
      setFiles(next);
      setRejection(null);
      reset();
    },
    [reset],
  );

  const handleRunExtraction = async () => {
    const file = files[0];
    if (!file) return;

    let targetThreadId = threadId;

    // cria um grupo de analises automaticamente quando o usuário inicia o upload sem criar o grupo
    if (targetThreadId === undefined && onEnsureThread) {
      const cleanName = file.name.replace(/\.pdf$/i, "");
      targetThreadId = await onEnsureThread(cleanName, reviewType);
      if (targetThreadId !== undefined) {
        skipNextThreadResetRef.current = true;
      }
    }

    const extracted = await run(
      file,
      reviewType,
      targetThreadId,
      selectedModel,
    );
    if (extracted?.paper_id) {
      setFiles([]);
      setRejection(null);

      if (targetThreadId !== undefined) {
        await fetchThreadDetail(targetThreadId);
      }

      onAnalysisComplete?.(extracted.paper_id, targetThreadId);
    }
  };

  const canSubmit = files.length > 0 && !loading;
  const displayedResult = result ?? selectedHistoryResult;

  return (
    <div className="my-auto flex w-full max-w-3xl flex-col items-center gap-5 py-2">
      <OllamaStatusUser modelRunning={modelRunning} onRetry={recheck} />
      <ThreadSummaryCard
        loading={loadingThread}
        selectedPaperId={displayedResult?.paper_id ?? null}
        onSelectPaperAnalysis={(analysis) => {
          reset();
          setSelectedHistoryResult(analysis);
        }}
        thread={threadDetail}
      />
      <div
        className={
          !isOllamaReady
            ? "pointer-events-none w-full opacity-50 cursor-not-allowed"
            : "size-full"
        }
      >
        <FileUpload
          maxFiles={1}
          maxSize={MAX_FILE_SIZE_BYTES}
          disabled={loading}
          className="w-full gap-5 text-cool-white transition-colors hover:cursor-pointer"
          value={files}
          onValueChange={handleFilesChange}
          onFileReject={onFileReject}
          accept=".pdf,application/pdf"
        >
          <FileUploadDropzone>
            <div className="flex flex-col items-center gap-1 text-center">
              <div className="flex items-center justify-center rounded-full border p-2.5">
                <AiOutlineUpload className="size-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium">
                Arraste e solte os artigos aqui
              </p>
              <p className="text-xs text-muted-foreground">
                Ou clique para procurar{" "}
                <strong>
                  (1 arquivo por vez, máx. de {MAX_FILE_SIZE_MB}MB)
                </strong>
              </p>
            </div>
            <FileUploadTrigger
              render={(props) => (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2 w-fit"
                  disabled={loading}
                  {...props}
                >
                  Selecionar arquivo
                </Button>
              )}
            />
          </FileUploadDropzone>

          <FileUploadList>
            {files.map((file, index) => (
              <FileUploadItem
                key={`${file.name}-${file.size}-${index}`}
                value={file}
              >
                <FileUploadItemPreview />
                <FileUploadItemMetadata />
                <FileUploadItemDelete
                  render={(props) => (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={loading}
                      aria-label={`Remover arquivo ${file.name}`}
                      className="min-size-15 text-error"
                      {...props}
                    >
                      <AiFillCloseSquare className="size-6" />
                    </Button>
                  )}
                />
              </FileUploadItem>
            ))}
          </FileUploadList>
        </FileUpload>
      </div>

      <SelectReviewType
        value={reviewType}
        onChange={setReviewType}
        disabled={loading}
      />

      <div aria-live="polite" className="w-full max-w-xl space-y-2">
        {rejection && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-lg border bg-warn p-3 text-sm"
          >
            <div>
              <strong>{rejection.title}:</strong> {rejection.description}
            </div>
            <button
              type="button"
              onClick={() => setRejection(null)}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-amber-900 hover:text-amber-950 focus-visible:outline-2 focus-visible:outline-offset-2"
              aria-label="Fechar aviso"
            >
              <AiFillCloseSquare className="size-6" />
            </button>
          </div>
        )}
      </div>

      <div aria-live="polite" className="w-full">
        {status && (
          <div
            role="status"
            className="inline-flex items-center gap-2 rounded-lg p-3 text-md text-cool-white"
          >
            <span className="whitespace-nowrap">
              <strong>Status:</strong> {status}
            </span>
            {loading && <Spinner className="size-5 shrink-0" />}
          </div>
        )}
      </div>
      
      <button
        type="button"
        onClick={loading ? cancel : handleRunExtraction}
        disabled={!canSubmit && !loading}
        aria-busy={loading}
        className={`w-full min-h-11 rounded-lg py-2 font-medium transition-colors hover:cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
          loading
            ? "bg-red-700 text-white hover:bg-error"
            : "bg-interactive-idle text-carbon-black"
        }`}
      >
        {loading ? "Cancelar análise" : "Analisar artigo"}
      </button>
      <div aria-live="polite" className="w-full">
        {error && (
          <div
            role="alert"
            className="inline-flex items-center gap-2 rounded-lg p-3 text-md bg-error text-cool-white"
          >
            <DiscoIcon size={24} variant="failed" />
            <span>
              <strong>{error.title}:</strong> {error.description}
            </span>
          </div>
        )}
      </div>

      {displayedResult && (
        <AnalysisResult
          result={displayedResult}
          showEmpty
          labels={{
            year: "Ano",
            core_methodology: "Metodologia",
            concepts_and_keywords: "Conceitos-chave",
            main_findings: "Principais achados",
            limitations: "Limitações",
            datasets_used: "Datasets",
            authors: "Autores",
            referenced_foundational_work: "Trabalhos base",
          }}
          longForm={[
            "core_methodology",
            "main_findings",
            "limitations",
            "referenced_foundational_work",
          ]}
          hidden={[
            "id",
            "paper_id",
            "review_type",
            "from_cache",
            "created_at",
            "updated_at",
            "raw",
          ]}
        />
      )}
    </div>
  );
};
