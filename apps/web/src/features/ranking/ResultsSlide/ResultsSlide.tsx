import { ResultsPanel, type RankResultMode } from "../ResultsPanel/ResultsPanel";
import { Card } from "../../../components/Card/Card";
import { Skeleton } from "../../../components/Skeleton/Skeleton";
import { InlineMessage } from "../../../components/InlineMessage/InlineMessage";
import type { ContextItem } from "../../../types/context";
import type { Task } from "../../../types/task";
import styles from "./ResultsSlide.module.css";

export type SlideState = "idle" | "loading" | "loaded" | "error";

export interface ResultsSlideProps {
  label: string;
  state: SlideState;
  result?: RankResultMode;
  contexts?: ContextItem[];
  backgroundColor?: string;
  onStartTask?: (taskId: string) => void;
  onInProgressAction?: (actionId: string, task: Task) => void;
}

export function ResultsSlide({ label, state, result, contexts, backgroundColor, onStartTask, onInProgressAction }: ResultsSlideProps) {
  return (
    <div className={styles.slide} style={backgroundColor ? { backgroundColor } : undefined}>
      <h2 className={styles.heading}>{label}</h2>
      <div className={styles.content}>
        {(state === "idle" || state === "loading") && (
          <div className={styles.skeletonList}>
            {[0, 1, 2].map((i) => (
              <Card key={i}>
                <Skeleton width="70%" />
                <Skeleton width="45%" height="0.75rem" />
              </Card>
            ))}
          </div>
        )}
        {state === "error" && <InlineMessage status="error">Failed to load results</InlineMessage>}
        {state === "loaded" && <ResultsPanel result={result} contexts={contexts} onStartTask={onStartTask} onInProgressAction={onInProgressAction} />}
      </div>
    </div>
  );
}
