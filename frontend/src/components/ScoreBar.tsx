import { percent } from "../lib/format";

export function ScoreBar({ label, value, tone }: { label: string; value: number; tone: "accent" | "success" | "info" }) {
  return (
    <div className="suggestion-score-row">
      <span className="suggestion-score-label">{label}</span>
      <div
        className="suggestion-score-track"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
      >
        <div className={`suggestion-score-fill score-fill--${tone}`} style={{ width: percent(value) }} />
      </div>
      <span className="suggestion-score-value">{percent(value)}</span>
    </div>
  );
}
