import type { PaperAnalysis } from "@/interfaces/PaperAnalysis.types";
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
import { useState, useCallback } from "react";
import { AiOutlineUpload, AiFillCloseSquare } from "react-icons/ai";
import {
  extractPaperWithStream,
  type ReviewType,
} from "../services/integration";

export const InteractiveChat = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [reviewType, setReviewType] = useState<ReviewType>("investigative");
  const [result, setResult] = useState<PaperAnalysis | null>(null);
  const [, setError] = useState<{ title: string; description: string } | null>(
    null,
  );

  const onFileReject = useCallback((file: File, message: string) => {
    const truncatedName =
      file.name.length > 20 ? `${file.name.slice(0, 20)}...` : file.name;
    setError({
      title: message,
      description: `${truncatedName} has been rejected`,
    });
  }, []);

  const handleRunExtraction = async () => {
    if (files.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      const data = await extractPaperWithStream(files[0], reviewType, setStatus);
      setResult(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred";
      setError({ title: "Extraction Failed", description: message });
    } finally {
      setLoading(false);
      setStatus("");
    }
  };

  return (
    <div className="flex size-full flex-col gap-5 items-center justify-center">
      <FileUpload
        maxFiles={2}
        maxSize={5 * 1024 * 1024}
        className="w-full text-white max-w-xl"
        value={files}
        onValueChange={setFiles}
        onFileReject={onFileReject}
        multiple
      >
        <FileUploadDropzone>
          <div className="flex flex-col items-center gap-1 text-center">
            <div className="flex items-center justify-center rounded-full border p-2.5">
              <AiOutlineUpload className="size-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">Drag & drop files here</p>
            <p className="text-xs text-muted-foreground">
              Or click to browse (max 2 files, up to 5MB each)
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
            <FileUploadItem key={index} value={file}>
              <FileUploadItemPreview />
              <FileUploadItemMetadata />
              <FileUploadItemDelete
                render={(props) => (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    {...props}
                  >
                    <AiFillCloseSquare />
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
      <button
        onClick={handleRunExtraction}
        disabled={!files || loading}
        className="w-full max-w-xl py-2 bg-interactive-idle text-white rounded-lg hover:cursor-pointer font-medium disabled:opacity-50"
      >
        {loading ? status || "Em processamento..." : "Analisar artigo"}
      </button>

      {result && (
        <div className="p-4 border rounded-lg bg-slate-50 space-y-2">
          <h3 className="font-bold">{result.title || "Extracted Results"}</h3>
          <p>
            <strong>Metodologia:</strong> {result.core_methodology}
          </p>
        </div>
      )}
    </div>
  );
};
