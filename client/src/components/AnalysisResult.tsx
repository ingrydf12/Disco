import { FaRobot } from "react-icons/fa";

type FieldMap = Record<string, string>;

interface ResultCardProps {
  result: Record<string, unknown> | null;
  labels?: FieldMap;
  hidden?: string[];
  longForm?: string[];
  titleKey?: string;
}

const PRETTY = (key: string) =>
  key.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const isRenderable = (v: unknown): boolean =>
  v !== null && v !== undefined && v !== "" && v !== false;

const toText = (v: unknown): string => {
  if (Array.isArray(v)) return v.map(String).join(", ");
  if (typeof v === "object" && v !== null) return JSON.stringify(v, null, 2);
  return String(v);
};

export function AnalysisResult({
  result,
  labels = {},
  hidden = [],
  longForm = [],
  titleKey = "title",
}: ResultCardProps) {
  if (!result) return null;

  const entries = Object.entries(result).filter(
    ([k, v]) => k !== titleKey && !hidden.includes(k) && isRenderable(v),
  );

  const title = isRenderable(result[titleKey])
    ? String(result[titleKey])
    : "Resultados extraídos";

  if (entries.length === 0 && !isRenderable(result[titleKey])) return null;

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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {short.map(([k, v]) => (
            <p key={k} className="text-sm">
              <strong className="text-cool-white">
                {labels[k] ?? PRETTY(k)}:
              </strong>{" "}
              {toText(v)}
            </p>
          ))}
        </div>
      )}

      {long.map(([k, v]) => (
        <p key={k} className="text-sm whitespace-pre-wrap">
          <strong className="text-cool-white">{labels[k] ?? PRETTY(k)}:</strong>{" "}
          {toText(v)}
        </p>
      ))}
    </div>
  );
}
