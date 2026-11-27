interface ModelSelectorProps {
  models: string[];
  value: string;
  onChange: (model: string) => void;
  disabled?: boolean;
}

export function ModelSelector({
  models,
  value,
  onChange,
  disabled,
}: ModelSelectorProps) {
  if (models.length === 0) return null;

  const activeValue = value || models[0];

  return (
    <label className="flex w-full items-center gap-1 text-sm text-cool-white bg-chinese-black/40 p-2 rounded-lg">
      <span className="font-semibold">Modelo:</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-label="Selecionar modelo local do Ollama"
        className="rounded-md w-full py-1.5 text-xs bg-mirai/20 font-medium text-active-user shadow-lg p-1.5 animate-in fade-in slide-in-from-top-1"
      >
        {models.map((m) => {
          const isActive = m === activeValue;
          return (
            <option
              key={m}
              value={m}
              className={
                isActive
                  ? "bg-slate-800 font-bold text-active-user"
                  : "bg-chinese-black text-soft-white"
              }
            >
              {isActive ? `${m}` : m}
            </option>
          );
        })}
      </select>
    </label>
  );
}
