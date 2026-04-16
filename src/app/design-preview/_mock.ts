// Shared mock data for all three visual prototypes so comparisons stay honest.
// Shapes mirror the real Goal / Task / DailyBrief types but are inlined here
// to keep the prototypes public (no Supabase, no auth).

export interface MockGoal {
  id: string;
  title: string;
  shortName: string;
  color: string;
  deadline: string; // ISO date
  daysLeft: number;
}

export interface MockTask {
  id: string;
  text: string;
  goalShortName: string;
}

export interface MockMilestone {
  id: string;
  name: string;
  targetDate: string; // ISO
  completed: boolean;
}

export interface MockEvent {
  title: string;
  time: string; // "2:00 PM" or "All day"
  account: string;
}

export const MOCK_GOALS: MockGoal[] = [
  {
    id: "career",
    title: "Find a job I love and I am excited to do.",
    shortName: "Career",
    color: "#FFE500",
    deadline: "2026-07-01",
    daysLeft: 76,
  },
  {
    id: "donkey",
    title: "Donkey becomes a real neighborhood institution.",
    shortName: "Donkey",
    color: "#E85D3A",
    deadline: "2026-12-31",
    daysLeft: 259,
  },
  {
    id: "casa",
    title: "Casa Brulosa is finished, listed, and branded.",
    shortName: "Casa Brulosa",
    color: "#C8C84B",
    deadline: "2026-07-15",
    daysLeft: 90,
  },
];

export const MOCK_SYNTHESIS =
  "Career deadline is closest — three overdue reach-outs are blocking momentum. Lasean at 12pm today, then clear the backlog before the Donkey menu review at 6.";

export const MOCK_DATE_LABEL = "Tuesday, April 14";

export const MOCK_TASKS: MockTask[] = [
  { id: "t1", text: "Follow up with Ashley Damasco about Google role", goalShortName: "Career" },
  { id: "t2", text: "Write punch list for Casa Brulosa living room", goalShortName: "Casa Brulosa" },
  { id: "t3", text: "Post Donkey weekly menu to Instagram", goalShortName: "Donkey" },
  { id: "t4", text: "Prep talking points for Lasean coffee", goalShortName: "Career" },
  { id: "t5", text: "Order new aprons for Donkey staff", goalShortName: "Donkey" },
];

export const MOCK_EVENTS: MockEvent[] = [
  { title: "Coffee with Lasean", time: "12:00 PM", account: "ryanhast" },
  { title: "Donkey menu review", time: "6:00 PM", account: "donkeybk" },
];

export const MOCK_OVERDUE = [
  { label: "Larissa F", days: 4 },
  { label: "Michael Pece", days: 6 },
  { label: "Ashley Damasco", days: 2 },
];

export const MOCK_NEXT_UP = {
  when: "Tomorrow",
  title: "Denise at 79 Eagle",
  detail: "12:00 PM · ryanhast",
};

// Career-scoped content for the goal detail screens
export const MOCK_CAREER_TASKS: MockTask[] = MOCK_TASKS.filter((t) => t.goalShortName === "Career");

export const MOCK_CAREER_MILESTONES: MockMilestone[] = [
  { id: "m1", name: "Finish Google onsite prep", targetDate: "2026-04-25", completed: false },
  { id: "m2", name: "Ship portfolio update", targetDate: "2026-05-10", completed: false },
  { id: "m3", name: "Offer letter signed", targetDate: "2026-06-30", completed: false },
  { id: "m4", name: "Draft new resume", targetDate: "2026-03-15", completed: true },
];

export const MOCK_CAREER_STATS = {
  applications: 17,
  target: 25,
  networkingThisWeek: 2,
  networkingTarget: 3,
  streakDays: 12,
};
