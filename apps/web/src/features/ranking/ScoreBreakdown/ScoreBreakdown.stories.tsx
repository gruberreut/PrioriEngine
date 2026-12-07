import type { Meta, StoryObj } from "@storybook/react-vite";
import { ScoreBreakdown } from "./ScoreBreakdown";

const defaultArgs = {
  breakdown: {
    priorityScore: 0.80,
    urgencyScore: 0.60,
    energyScore: 0.50,
    durationMatch: "exact" as const,
    flowBonus: 0.20,
    suggestionPenalty: 0,
    totalScore: 2.10,
    reasons: ["High priority", "Due soon"],
  },
};

const meta: Meta<typeof ScoreBreakdown> = {
  title: "Features/Ranking/ScoreBreakdown",
  component: ScoreBreakdown,
};

export default meta;

export const Default: StoryObj<typeof ScoreBreakdown> = {
  args: defaultArgs,
};

export const WithPenalties: StoryObj<typeof ScoreBreakdown> = {
  args: {
    breakdown: {
      ...defaultArgs.breakdown,
      priorityScore: 0.60,
      urgencyScore: 0.30,
      durationMatch: "shorter" as const,
      flowBonus: 0.10,
      suggestionPenalty: -0.50,
      totalScore: 1.00,
      reasons: ["Suggested recently"],
    },
  },
};

export const ZeroFlowBonus: StoryObj<typeof ScoreBreakdown> = {
  args: {
    breakdown: {
      ...defaultArgs.breakdown,
      priorityScore: 0.70,
      urgencyScore: 0.40,
      flowBonus: 0,
      totalScore: 1.60,
      reasons: [],
    },
  },
};

export const LongerThanChosen: StoryObj<typeof ScoreBreakdown> = {
  args: {
    breakdown: { ...defaultArgs.breakdown, durationMatch: "longer" },
  },
};
