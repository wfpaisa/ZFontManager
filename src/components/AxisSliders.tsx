import { RotateCcw } from "lucide-react";
import { t as translate, useT, type TKey } from "../lib/i18n";
import type { VariationAxis } from "../lib/ipc";

const AXIS_TAGS = ["wght", "wdth", "slnt", "ital", "opsz", "GRAD"] as const;

const AXIS_KEYS = new Map<string, TKey>(
  AXIS_TAGS.map((tag) => [tag, `axis.${tag}`] as const),
);

function axisName(tag: string): string {
  const key = AXIS_KEYS.get(tag);
  return key ? translate(key) : tag;
}

export function AxisSliders({
  axes,
  values,
  onChange,
  onReset,
}: {
  axes: VariationAxis[];
  values: Record<string, number>;
  onChange: (tag: string, v: number) => void;
  onReset: () => void;
}) {
  const t = useT();
  const dirty = axes.some((a) => (values[a.tag] ?? a.default) !== a.default);
  return (
    <div className="axis-list">
      {axes.map((a) => {
        const v = values[a.tag] ?? a.default;
        const fill = a.max > a.min ? ((v - a.min) / (a.max - a.min)) * 100 : 0;
        return (
          <div key={a.tag} className="axis-row" style={{ "--fill": `${fill}%` } as React.CSSProperties}>
            <span className="axis-name">{axisName(a.tag)}</span>
            <input
              type="range"
              min={a.min}
              max={a.max}
              step={(a.max - a.min) / 200 || 1}
              value={v}
              onChange={(e) => onChange(a.tag, Number(e.target.value))}
              aria-label={t("detail.axisAria", { name: axisName(a.tag) })}
            />
            <span className="axis-value tabular">{Math.round(v)}</span>
          </div>
        );
      })}
      {dirty && (
        <button className="detail-heading-action axis-reset" onClick={onReset}>
          <RotateCcw size={11} strokeWidth={1.5} />
          {t("detail.reset")}
        </button>
      )}
    </div>
  );
}
