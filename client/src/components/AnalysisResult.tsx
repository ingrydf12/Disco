import { FaRobot } from "react-icons/fa";

type FieldMap = Record<string, string>;

interface ResultCardProps {
  result: Record<string, unknown> | null;
  labels?: FieldMap;
  hidden?: string[];
  longForm?: string[];
  titleKey?: string;
  showEmpty?: boolean;
}

const PRETTY = (key: string) =>
  key.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const isEmpty = (v: unknown): boolean =>
  v === null ||
  v === undefined ||
  v === "" ||
  (Array.isArray(v) && v.length === 0) ||
  (typeof v === "object" && v !== null && Object.keys(v).length === 0);

function unwrap(result: Record<string, unknown>): Record<string, unknown> {
  // caso { data: { paper: {...}, ... } }
  if (result.data && typeof result.data === "object") {
    const d = result.data as Record<string, unknown>;
    if (d.paper && typeof d.paper === "object") {
      return d.paper as Record<string, unknown>;
    }
    return d;
  }
  // caso { paper: {...} }
  if (result.paper && typeof result.paper === "object") {
    return result.paper as Record<string, unknown>;
  }
  return result;
}

const renderValue = (v: unknown, depth = 0): React.ReactNode => {
  if (Array.isArray(v)) {
    if (v.length === 0) return <span className="text-slate-500 italic">—</span>;
    if (v.every((x) => typeof x !== "object" || x === null)) {
      return (
        <ul className="list-disc list-inside space-y-1">
          {v.map((item, i) => (
            <li key={i}>{String(item)}</li>
          ))}
        </ul>
      );
    }
    return (
      <div className="space-y-2">
        {v.map((item, i) => (
          <div key={i} className="pl-3 border-l border-slate-700">
            {renderValue(item, depth + 1)}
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
            <strong className="text-cool-white">{PRETTY(k)}:</strong>{" "}
            {renderValue(val, depth + 1)}
          </div>
        ))}
      </div>
    );
  }

  return <span>{String(v)}</span>;
};

export function AnalysisResult({
  result,
  labels = {},
  hidden = [],
  longForm = [],
  titleKey = "title",
  showEmpty = false,
}: ResultCardProps) {
  if (!result) return null;

  const flat = unwrap(result);

  const entries = Object.entries(flat).filter(
    ([k, v]) =>
      k !== titleKey && !hidden.includes(k) && (showEmpty || !isEmpty(v)),
  );

  const title = !isEmpty(flat[titleKey])
    ? String(result[titleKey])
    : "Resultados extraídos";

  if (entries.length === 0 && isEmpty(flat[titleKey])) return null;

  const short: [string, unknown][] = [];
  const long: [string, unknown][] = [];
  for (const [k, v] of entries) {
    (longForm.includes(k) ? long : short).push([k, v]);
  }

  return (
    <div className="w-full p-4 rounded-lg bg-chinese-black text-soft-white space-y-3">
      <FaRobot />
      <h3 className="font-bold text-xl">{title}</h3>

      {short.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {short.map(([k, v]) => (
            <div key={k} className="text-sm">
              <strong className="text-cool-white block mb-0.5">
                {labels[k] ?? PRETTY(k)}:
              </strong>
              <div className={isEmpty(v) ? "text-slate-500 italic" : ""}>
                {isEmpty(v) ? "—" : renderValue(v)}
              </div>
            </div>
          ))}
        </div>
      )}

      {long.length > 0 && (
        <div className="space-y-3 border-t border-slate-700 pt-3">
          {long.map(([k, v]) => (
            <div key={k} className="text-sm">
              <strong className="text-cool-white block mb-1">
                {labels[k] ?? PRETTY(k)}:
              </strong>
              <div
                className={`whitespace-pre-wrap ${isEmpty(v) ? "text-slate-500 italic" : ""}`}
              >
                {isEmpty(v) ? "—" : renderValue(v)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
