import {
  extractPaperWithStream,
  type ReviewType,
} from "../services/integration";
import type { PaperAnalysis } from "../interfaces/PaperAnalysis.types";
import { useState } from "react";

export default function Uploader() {
  const [reviewType, setReviewType] = useState<ReviewType>("investigative");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [result, setResult] = useState<PaperAnalysis | null>(null);

  const handleRunExtraction = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const data = await extractPaperWithStream(file, reviewType, setStatus);
      setResult(data);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
      setStatus("");
    }
  };

  return (
    <div className="p-6 max-w-xl mx-auto space-y-4">
      <h2 className="text-xl font-bold">Select Literature Review Type</h2>

      <div className="grid grid-cols-3 gap-2">
        {(["narrative", "investigative", "systematic"] as ReviewType[]).map(
          (type) => (
            <button
              key={type}
              onClick={() => setReviewType(type)}
              className={`p-3 rounded-lg border text-sm capitalize font-medium ${
                reviewType === type
                  ? "bg-violet-600 text-white border-violet-600"
                  : "bg-white text-slate-700"
              }`}
            >
              {type}
            </button>
          ),
        )}
      </div>

      <input
        type="file"
        accept=".pdf"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-violet-50 file:text-violet-700"
      />

      <button
        onClick={handleRunExtraction}
        disabled={!file || loading}
        className="w-full py-2 bg-violet-600 text-white rounded-lg font-medium disabled:opacity-50"
      >
        {loading ? status || "Processing..." : "Analyze Paper"}
      </button>

      {result && (
        <div className="p-4 border rounded-lg bg-slate-50 space-y-2">
          <h3 className="font-bold">{result.title || "Extracted Results"}</h3>
          <p>
            <strong>Methodology:</strong> {result.core_methodology}
          </p>
        </div>
      )}
    </div>
  );
}
