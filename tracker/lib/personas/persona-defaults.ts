import type { Habit, Task, UserPersona } from "@/lib/types/nexus-types";
import { getTaskXpValue } from "@/lib/gamification/xp";

type PersonaDefaults = {
  tasks: string[];
  habits: string[];
  mission: string;
  goalPulse: string;
};

const personaDefaults: Record<UserPersona, PersonaDefaults> = {
  Student: {
    tasks: ["Study 1 hour", "Revise notes", "Avoid distraction"],
    habits: ["Deep work block", "Revision habit", "Distraction check"],
    mission: "Protect one focused study block today.",
    goalPulse: "Learning momentum is online."
  },
  "Job Seeker": {
    tasks: ["Apply to 3 jobs", "Practice coding", "Improve resume"],
    habits: ["Application streak", "Interview practice", "Resume polish"],
    mission: "Move one step closer to the right opportunity.",
    goalPulse: "Career signal is building."
  },
  "Business Owner": {
    tasks: ["Review sales", "Contact leads", "Improve product"],
    habits: ["Sales review", "Lead outreach", "Product improvement"],
    mission: "Strengthen the business engine today.",
    goalPulse: "Growth systems are warming up."
  },
  Creator: {
    tasks: ["Create one post", "Learn editing", "Plan content"],
    habits: ["Daily creation", "Skill practice", "Content planning"],
    mission: "Publish or prepare one meaningful creative asset.",
    goalPulse: "Creative output is charging."
  },
  Parent: {
    tasks: ["Family time", "Health check", "Plan tomorrow"],
    habits: ["Presence", "Wellbeing check", "Evening plan"],
    mission: "Create one calm, connected moment.",
    goalPulse: "Family rhythm is steady."
  },
  "Fitness Focused": {
    tasks: ["Workout", "Drink water", "Track sleep"],
    habits: ["Training", "Hydration", "Sleep tracking"],
    mission: "Complete the next healthy rep.",
    goalPulse: "Body system is active."
  },
  "Spiritual Growth": {
    tasks: ["Meditation", "Prayer / reflection", "Read wisdom"],
    habits: ["Stillness", "Reflection", "Wisdom reading"],
    mission: "Return to your center before the day speeds up.",
    goalPulse: "Inner alignment is stabilizing."
  },
  "Retired / Elder": {
    tasks: ["Walk", "Medicine reminder", "Call family"],
    habits: ["Gentle walk", "Medicine routine", "Family connection"],
    mission: "Keep today simple, healthy, and connected.",
    goalPulse: "Wellbeing rhythm is present."
  },
  Custom: {
    tasks: [],
    habits: [],
    mission: "Choose one small mission for today.",
    goalPulse: "Your custom system is ready."
  }
};

const toId = (persona: UserPersona, title: string, index: number) =>
  `${persona.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}-${index}`;

export function getPersonaDefaults(persona: UserPersona): PersonaDefaults {
  return personaDefaults[persona];
}

export function createDefaultTasks(persona: UserPersona): Task[] {
  const now = new Date().toISOString();

  return getPersonaDefaults(persona).tasks.map((title, index) => ({
    id: toId(persona, title, index),
    title,
    completed: false,
    priority: "medium",
    personaCategory: persona,
    xpValue: getTaskXpValue("medium"),
    recurrence: "none",
    createdAt: now,
    completedAt: null
  }));
}

export function createDefaultHabits(persona: UserPersona): Habit[] {
  const now = new Date().toISOString();

  return getPersonaDefaults(persona).habits.map((title, index) => ({
    id: toId(persona, title, index),
    title,
    completedToday: false,
    streak: 0,
    createdAt: now,
    lastCompletedAt: null,
    recurrence: "daily",
    active: true
  }));
}

export const personaOptions = Object.keys(personaDefaults) as UserPersona[];
