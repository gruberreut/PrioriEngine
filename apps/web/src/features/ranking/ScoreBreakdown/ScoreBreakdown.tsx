import styles from "./ScoreBreakdown.module.css";

export type DurationMatch = "exact" | "shorter" | "longer";

export interface ScoreBreakdownData {
  priorityScore: number;
  urgencyScore: number;
  energyScore: number;
  durationMatch: DurationMatch;
  flowBonus: number;
  suggestionPenalty: number;
  totalScore: number;
  reasons: string[];
}

export interface ScoreBreakdownProps {
  breakdown: ScoreBreakdownData;
}

const SCORE_ROWS_BEFORE_DURATION: { label: string; key: "priorityScore" | "urgencyScore" | "energyScore" }[] = [
  { label: "Priority", key: "priorityScore" },
  { label: "Urgency", key: "urgencyScore" },
  { label: "Energy fit", key: "energyScore" },
];

const SCORE_ROWS_AFTER_DURATION: { label: string; key: "flowBonus" | "suggestionPenalty" }[] = [
  { label: "Flow bonus", key: "flowBonus" },
  { label: "Suggestion penalty", key: "suggestionPenalty" },
];

const DURATION_MATCH_LABELS: Record<DurationMatch, string> = {
  exact: "Exact",
  shorter: "Shorter",
  longer: "Longer",
};

function ScoreRow({ label, value }: { label: string; value: number }) {
  const valueClass = value < 0 ? styles.valueNegative : value > 0 ? styles.valuePositive : styles.valueNeutral;
  return (
    <div className={styles.row}>
      <span>{label}</span>
      <span className={`${styles.value} ${valueClass}`}>
        {value > 0 ? "+" : ""}{value.toFixed(2)}
      </span>
    </div>
  );
}

export function ScoreBreakdown({ breakdown }: ScoreBreakdownProps) {
  return (
    <div className={styles.container}>
      {SCORE_ROWS_BEFORE_DURATION.map(({ label, key }) => (
        <ScoreRow key={key} label={label} value={breakdown[key]} />
      ))}
      <div className={styles.row}>
        <span>Duration fit</span>
        <span className={`${styles.value} ${styles.valueNeutral}`}>{DURATION_MATCH_LABELS[breakdown.durationMatch]}</span>
      </div>
      {SCORE_ROWS_AFTER_DURATION.map(({ label, key }) => (
        <ScoreRow key={key} label={label} value={breakdown[key]} />
      ))}
      <div className={styles.totalRow}>
        <span>Total</span>
        <span className={styles.totalValue}>{breakdown.totalScore.toFixed(2)}</span>
      </div>
      {breakdown.reasons.length > 0 && (
        <ul className={styles.reasons}>
          {breakdown.reasons.map((reason, i) => (
            <li key={i}>{reason}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
