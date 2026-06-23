"use client";

import { GoalForm } from "@/components/goals/GoalForm";
import { GoalItem } from "@/components/goals/GoalItem";
import { HudPanel } from "@/components/hud/HudPanel";
import { EmptyState } from "@/components/ui/EmptyState";
import { getActiveGoals, getCompletedGoals } from "@/lib/goals/goal-utils";
import type {
  Goal,
  GoalCategory,
  GoalTimeframe
} from "@/lib/types/nexus-types";

type GoalPanelProps = {
  goals: Goal[];
  onAddGoal: (
    title: string,
    category: GoalCategory,
    timeframe: GoalTimeframe
  ) => void;
  onUpdateGoal: (goal: Goal) => void;
  onDeleteGoal: (id: string) => void;
  onToggleGoal: (id: string) => void;
  simpleMode?: boolean;
  advanced?: boolean;
};

export function GoalPanel({
  goals,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
  onToggleGoal,
  simpleMode = false,
  advanced = false
}: GoalPanelProps) {
  const activeGoals = getActiveGoals(goals).slice(0, 3);
  const completedGoals = getCompletedGoals(goals);

  return (
    <HudPanel title={simpleMode ? "Goals" : "Goal System"} kicker="Direction">
      <div className="space-y-3">
        <GoalForm onAddGoal={onAddGoal} simpleMode={simpleMode} />
        {activeGoals.length > 0 ? (
          <div className="space-y-2.5">
            {activeGoals.map((goal) => (
              <GoalItem
                key={goal.id}
                goal={goal}
                onUpdateGoal={onUpdateGoal}
                onDeleteGoal={onDeleteGoal}
                onToggleGoal={onToggleGoal}
                simpleMode={simpleMode}
                advanced={advanced}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="G"
            title="Define one goal to focus on"
            message="Give your first task and habit a direction."
            actionLabel="Add first goal"
            onAction={() => document.querySelector<HTMLInputElement>("[data-goal-quick-add]")?.focus()}
          />
        )}

        {completedGoals.length > 0 ? (
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-nexus-success">
              Completed Goals
            </p>
            {completedGoals.slice(0, 3).map((goal) => (
              <GoalItem
                key={goal.id}
                goal={goal}
                onUpdateGoal={onUpdateGoal}
                onDeleteGoal={onDeleteGoal}
                onToggleGoal={onToggleGoal}
                simpleMode={simpleMode}
                advanced={advanced}
              />
            ))}
          </div>
        ) : null}
      </div>
    </HudPanel>
  );
}
