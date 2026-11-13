import { useCallback, useState } from "react";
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
import { FaRobot } from "react-icons/fa";

const DEFAULT_REVIEW_TYPE: ReviewType = "investigative";

interface UploadRejection {
  title: string;
  description: string;
}

export const InteractiveChat = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [reviewType, setReviewType] = useState<ReviewType>(DEFAULT_REVIEW_TYPE);
  const [rejection, setRejection] = useState<UploadRejection | null>(null);

  const { loading, status, result, error, run, cancel } = useExtractPaper();

  const onFileReject = useCallback((file: File, message: string) => {
    const truncatedName =
      file.name.length > 20 ? `${file.name.slice(0, 20)}...` : file.name;
    setRejection({
      title: message,
      description: `${truncatedName} foi rejeitado`,
    });
  }, []);

  const handleFilesChange = useCallback((next: File[]) => {
    setFiles(next);
    if (next.length > 0) setRejection(null);
  }, []);

  const handleRunExtraction = () => {
    const file = files[0];
    if (!file) return;
    void run(file, reviewType);
  };

  const canSubmit = files.length > 0 && !loading;

  return (
    <div className="flex size-full max-w-2xl flex-col gap-5 items-center justify-center">
      <FileUpload
        maxFiles={1}
        maxSize={5 * 1024 * 1024}
        className="w-full text-cool-white gap-5 transition-colors hover:cursor-pointer"
        value={files}
        onValueChange={handleFilesChange}
        onFileReject={onFileReject}
        accept=".pdf"
      >
        <FileUploadDropzone>
          <div className="flex flex-col items-center gap-1 text-center ">
            <div className="flex items-center justify-center rounded-full border p-2.5">
              <AiOutlineUpload className="size-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">Arraste e solte arquivos aqui</p>
            <p className="text-xs text-muted-foreground">
              Ou clique para procurar (1 arquivo por vez, máx. de 5MB)
            </p>
          </div>
          <FileUploadTrigger
            render={(props) => (
              <Button
                variant="outline"
                size="sm"
                className="mt-2 w-fit"
                {...props}
              >
                Navegar pelos arquivos
              </Button>
            )}
          />
        </FileUploadDropzone>
        <FileUploadList>
          {files.map((file, index) => (
            <FileUploadItem key={`${file.name}-${index}`} value={file}>
              <FileUploadItemPreview />
              <FileUploadItemMetadata />
              <FileUploadItemDelete
                render={(props) => (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="p-5 text-red-500"
                    {...props}
                  >
                    <AiFillCloseSquare className="size-7" />
                  </Button>
                )}
              />
            </FileUploadItem>
          ))}
        </FileUploadList>
      </FileUpload>

      <SelectReviewType
        value={reviewType}
        onChange={setReviewType}
        disabled={loading}
      />

      <div aria-live="polite" className="w-full max-w-xl space-y-2">
        {rejection && (
          <div
            role="alert"
            className="p-3 rounded-lg border bg-warn text-sm flex items-start justify-between gap-3"
          >
            <div>
              <strong>{rejection.title}:</strong> {rejection.description}
            </div>
            <button
              type="button"
              onClick={() => setRejection(null)}
              className="text-amber-900 hover:text-amber-950"
              aria-label="Fechar aviso"
            >
              <AiFillCloseSquare className="size-7 rounded-lg" />
            </button>
          </div>
        )}
      </div>

      <button
        onClick={loading ? cancel : handleRunExtraction}
        disabled={!canSubmit && !loading}
        className="w-full py-2 bg-interactive-idle text-carbon-black rounded-lg hover:cursor-pointer font-medium disabled:opacity-50"
      >
        {loading ? "Em processamento..." : "Analisar artigo"}
      </button>

      <div aria-live="polite" className="w-full">
        {error && (
          <div role="alert" className="p-3 rounded-lg bg-error text-sm">
            <strong>{error.title}:</strong> {error.description}
          </div>
        )}
      </div>

      <div aria-live="polite" className="w-full">
        {status && (
          <div role="progressbar" className="p-3 rounded-lg bg-white text-sm">
            <strong>Status:</strong> {status}
          </div>
        )}
      </div>

      {result && (
        <div className="w-full p-4 rounded-lg bg-chinese-black text-soft-white space-y-2">
          <FaRobot />

          {/* todo: update  to get more fields  */}
          <h3 className="font-bold text-xl">
            {result.title || "Resultados extraídos"}
          </h3>
          <p>
            <strong className="text-cool-white">Metodologia:</strong>{" "}
            {result.core_methodology}
          </p>
          <p>
            <strong className="text-cool-white">Principais pilares:</strong>{" "}
            {result.main_findings}
          </p>
          <p>
            <strong className="text-cool-white">Limitações:</strong>{" "}
            {result.limitations}
          </p>

          <p>
            <strong className="text-cool-white">Base de dados:</strong>
            {result.datasets_used || "Trabalho sem dataset identificado."}
          </p>
        </div>
      )}
    </div>
  );
};
