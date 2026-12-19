import { useState, useEffect, useEffectEvent, useRef } from "react";
import { Carousel, type SwipeDirection } from "../../../components/Carousel/Carousel";
import { ParamsForm, type RankParams } from "../ParamsForm/ParamsForm";
import { ParamsBar } from "../ParamsBar/ParamsBar";
import { ResultsSlide, type SlideState } from "../ResultsSlide/ResultsSlide";
import { rank } from "../../../services/rankingService";
import { useContexts } from "../../../data/contexts";
import { updateTask, snoozeTask, deleteTask } from "../../../services/taskService";
import { ConfirmDialog } from "../../../components/ConfirmDialog/ConfirmDialog";
import type { Task } from "../../../types/task";
import type { RankResultMode } from "../ResultsPanel/ResultsPanel";
import { getGreeting } from "./getGreeting";
import styles from "./RankingPage.module.css";
import type { ContextItem } from "../../../types/context";

const DELETE_CHILDREN_OPTIONS = [
  { label: "Keep subtasks", value: "reparent" as const, variant: "primary" as const },
  { label: "Delete subtasks too", value: "delete" as const, variant: "secondary" as const },
];

interface SlideData {
  label: string;
  context: string | undefined;
  backgroundColor: string;
  state: SlideState;
  result?: RankResultMode;
}

const SWIPE_DIRECTION: SwipeDirection = "ltr";

const SLIDE_PALETTE = [
  "var(--color-slide-0)",
  "var(--color-slide-1)",
  "var(--color-slide-2)",
  "var(--color-slide-3)",
  "var(--color-slide-4)",
  "var(--color-slide-5)",
  "var(--color-slide-6)",
  "var(--color-slide-7)",
];

// The "All" slide first, then one slide per context. A context's tint comes
// from its position in the list, which is creation order, so the hues read in
// the palette's ascending order.
function buildSlides(contexts: ContextItem[]): SlideData[] {
  const allSlide: SlideData = { label: "All", context: undefined, backgroundColor: "var(--color-slide-all)", state: "idle" };
  const contextSlides: SlideData[] = contexts.map((c, position) => ({
    label: c.name,
    context: c.name,
    backgroundColor: SLIDE_PALETTE[position % SLIDE_PALETTE.length],
    state: "idle",
  }));
  return [allSlide, ...contextSlides];
}

export function RankingPage() {
  const [activeIndex, setActiveIndex] = useState(0);
  // Tracks the carousel's visible slide the same way its own dot indicator
  // does - continuously during a swipe, not just once it settles - so
  // ParamsBar appears in step with the results slide sliding into view
  // instead of lagging behind it until the data-fetch trigger below fires.
  const [visibleIndex, setVisibleIndex] = useState(0);
  const [slides, setSlides] = useState<SlideData[]>(() => buildSlides([]));
  const initialParams: RankParams = { location: "home", availableTime: 30, energy: "medium", explain: false };
  // ParamsBar needs to re-render on param changes, which the ref below
  // (read inside async closures to dodge stale values) doesn't provide.
  const [params, setParams] = useState<RankParams>(initialParams);
  const paramsRef = useRef<RankParams>(initialParams);
  const paramsVersionRef = useRef(0);
  const slidesRef = useRef<SlideData[]>(slides);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // Contexts come from the store in creation order. Each slide also
  // holds its ranking results (until § 30 moves them into the store), so the
  // slides are rebuilt when the context list changes. That's done during
  // render, not in an effect (https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes);
  // prevContexts is only the reference it compares against, never rendered.
  const { contexts } = useContexts();
  const [prevContexts, setPrevContexts] = useState<ContextItem[] | null>(null);
  if (contexts !== prevContexts) {
    setPrevContexts(contexts);
    setSlides(buildSlides(contexts));
  }
  // The rebuild above can't write the ref during render, so it's synced here.
  useEffect(() => {
    slidesRef.current = slides;
  }, [slides]);
  // The rebuild dropped every result, so requests still in flight belong to the
  // old list and are made stale, and the slide on screen loads again. Declared
  // after the sync above, so loadSlide reads the rebuilt slides.
  const reloadActiveSlide = useEffectEvent(() => {
    const slideIndex = activeIndex - 1;
    if (slideIndex >= 0) loadSlide(slideIndex);
  });
  useEffect(() => {
    paramsVersionRef.current++;
    reloadActiveSlide();
  }, [contexts]);

  // Resets every slide to idle (dropping stale results) and, if a results
  // slide is already the one on screen, immediately reloads it - swiping
  // to a slide only "idle"-checks and loads on arrival (handleSlideChange
  // below), which never fires when params change from ParamsBar without
  // leaving the current slide.
  function resetSlidesAndReload() {
    const next = slidesRef.current.map((s) => ({ ...s, state: "idle" as const, result: undefined }));
    slidesRef.current = next;
    setSlides(next);
    const slideIndex = activeIndex - 1;
    if (slideIndex >= 0) {
      loadSlide(slideIndex);
    }
  }

  function handleParamsChange(newParams: RankParams) {
    paramsRef.current = newParams;
    setParams(newParams);
    paramsVersionRef.current++;
    resetSlidesAndReload();
  }

  async function loadSlide(slideIndex: number) {
    const version = paramsVersionRef.current;

    setSlides((prev) => {
      const copy = [...prev];
      if (copy[slideIndex]) copy[slideIndex] = { ...copy[slideIndex], state: "loading" };
      slidesRef.current = copy;
      return copy;
    });

    try {
      const params = paramsRef.current;
      const slideContext = slidesRef.current[slideIndex]?.context;
      const result = await rank(params, slideContext);

      if (paramsVersionRef.current !== version) return;

      setSlides((prev) => {
        const copy = [...prev];
        if (copy[slideIndex]) copy[slideIndex] = { ...copy[slideIndex], state: "loaded", result };
        slidesRef.current = copy;
        return copy;
      });
    } catch {
      if (paramsVersionRef.current !== version) return;

      setSlides((prev) => {
        const copy = [...prev];
        if (copy[slideIndex]) copy[slideIndex] = { ...copy[slideIndex], state: "error" };
        slidesRef.current = copy;
        return copy;
      });
    }
  }

  function refreshAfterMutation() {
    paramsVersionRef.current++;
    resetSlidesAndReload();
  }

  async function handleStartTask(taskId: string) {
    try {
      await updateTask(taskId, { status: "in_progress" });
    } catch {
      return;
    }
    refreshAfterMutation();
  }

  async function handleInProgressAction(actionId: string, task: Task) {
    if (actionId === "complete") {
      try {
        await updateTask(task.id, { status: "completed" });
      } catch {
        return;
      }
      refreshAfterMutation();
      return;
    }

    if (actionId === "snooze") {
      try {
        await snoozeTask(task.id);
      } catch {
        return;
      }
      refreshAfterMutation();
      return;
    }

    if (actionId === "delete") {
      if (task.hasChildren) {
        setPendingDeleteId(task.id);
        return;
      }
      try {
        await deleteTask(task.id);
      } catch {
        return;
      }
      refreshAfterMutation();
    }
  }

  async function handleDeleteChildrenChoice(childAction: string) {
    const taskId = pendingDeleteId;
    setPendingDeleteId(null);
    if (!taskId) return;
    try {
      await deleteTask(taskId, childAction as "delete" | "reparent");
    } catch {
      return;
    }
    refreshAfterMutation();
  }

  function handleSlideChange(index: number) {
    setActiveIndex(index);
    const slideIndex = index - 1;
    if (slideIndex >= 0 && slides[slideIndex]?.state === "idle") {
      loadSlide(slideIndex);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.topArea}>
        <h1 className={`${styles.greeting} ${visibleIndex > 0 ? styles.greetingHidden : ""}`}>{getGreeting()}</h1>
        <ParamsBar
          visible={visibleIndex > 0}
          location={params.location}
          availableTime={params.availableTime}
          energy={params.energy}
          onLocationChange={(location) => handleParamsChange({ ...paramsRef.current, location })}
          onAvailableTimeChange={(availableTime) => handleParamsChange({ ...paramsRef.current, availableTime })}
          onEnergyChange={(energy) => handleParamsChange({ ...paramsRef.current, energy })}
        />
      </div>
      <div className={styles.carouselWrapper}>
        <Carousel
          activeIndex={activeIndex}
          onSlideChange={handleSlideChange}
          onVisibleIndexChange={setVisibleIndex}
          direction={SWIPE_DIRECTION}
          showDots
          swipeHint
        >
          <div className={styles.paramsSlide}>
            <ParamsForm onParamsChange={handleParamsChange} />
          </div>
          {slides.map((slide) => (
            <ResultsSlide
              key={slide.label}
              label={slide.label}
              state={slide.state}
              result={slide.result}
              contexts={contexts}
              backgroundColor={slide.backgroundColor}
              onStartTask={handleStartTask}
              onInProgressAction={handleInProgressAction}
            />
          ))}
        </Carousel>
      </div>
      <ConfirmDialog
        open={pendingDeleteId !== null}
        title="This task has subtasks"
        description="What should happen to them?"
        options={DELETE_CHILDREN_OPTIONS}
        onSelect={handleDeleteChildrenChoice}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  );
}
