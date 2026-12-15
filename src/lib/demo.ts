// Demo mode — when NEXT_PUBLIC_DEMO_MODE === "true" the app renders with
// hardcoded sample data and no backend. Auth is bypassed, API routes return
// mock JSON, Supabase writes are swallowed. Nothing persists.
//
// Used in two places: a fork can set the flag to look at the app before
// setting up Supabase/Google/Anthropic at all, and the README screenshots
// were captured against it.

export const IS_DEMO =
  process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
  process.env.NEXT_PUBLIC_DEMO_MODE === "1";

export const DEMO_USER_ID = "00000000-0000-0000-0000-000000000001";

export const DEMO_USER = {
  id: DEMO_USER_ID,
  aud: "authenticated",
  role: "authenticated",
  email: "you@build-the-room.local",
  app_metadata: { provider: "demo" },
  user_metadata: {},
  created_at: "2026-01-01T00:00:00Z",
} as const;

// --- Tags -----------------------------------------------------------------
// Four orange shades — same palette TaskList assigns to new tags.
export const DEMO_TAGS = [
  { id: "tag-making", title: "Making", short_name: "Making", color: "#C2410C", sort_order: 0 },
  { id: "tag-health", title: "Health", short_name: "Health", color: "#7C2D12", sort_order: 1 },
  { id: "tag-people", title: "Relationships", short_name: "People", color: "#B45309", sort_order: 2 },
  { id: "tag-admin", title: "Admin", short_name: "Admin", color: "#A0522D", sort_order: 3 },
] as const;

// --- Tasks ----------------------------------------------------------------
// All datetimes are computed at import time relative to "today" so the
// screenshots always show a believable near-future / recent-past window.

const now = new Date();
const todayAt = (hour: number, minute = 0) => {
  const d = new Date(now);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};
const daysAgo = (n: number, hour = 9) => {
  const d = new Date(now);
  d.setDate(d.getDate() - n);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};
const daysAhead = (n: number, hour = 9) => {
  const d = new Date(now);
  d.setDate(d.getDate() + n);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};
const ago = (hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();

type DemoTask = {
  id: string;
  user_id: string;
  goal_id: string | null;
  text: string;
  notes: string | null;
  completed: boolean;
  completed_at: string | null;
  sort_order: number;
  scheduled_at: string | null;
  all_day: boolean;
  google_event_id: string | null;
  google_calendar_id: string | null;
  claude_status: "queued" | "working" | "ready" | "failed" | null;
  claude_result: string | null;
  claude_requested_at: string | null;
  claude_completed_at: string | null;
  created_at: string;
};

export const DEMO_TASKS: DemoTask[] = [
  {
    id: "task-01",
    user_id: DEMO_USER_ID,
    goal_id: "tag-making",
    text: "Finish the landing-page hero copy",
    notes: "Two directions on the desk already — pick one and commit.",
    completed: false,
    completed_at: null,
    sort_order: -5,
    scheduled_at: null,
    all_day: false,
    google_event_id: null,
    google_calendar_id: null,
    claude_status: null,
    claude_result: null,
    claude_requested_at: null,
    claude_completed_at: null,
    created_at: daysAgo(2),
  },
  {
    id: "task-02",
    user_id: DEMO_USER_ID,
    goal_id: "tag-making",
    text: "Review the Figma handoff before Wednesday",
    notes: null,
    completed: false,
    completed_at: null,
    sort_order: -4,
    scheduled_at: daysAhead(1, 14),
    all_day: false,
    google_event_id: null,
    google_calendar_id: null,
    claude_status: null,
    claude_result: null,
    claude_requested_at: null,
    claude_completed_at: null,
    created_at: daysAgo(1),
  },
  {
    id: "task-03",
    user_id: DEMO_USER_ID,
    goal_id: "tag-health",
    text: "Run 3 miles",
    notes: null,
    completed: false,
    completed_at: null,
    sort_order: -3,
    scheduled_at: todayAt(8),
    all_day: false,
    google_event_id: null,
    google_calendar_id: null,
    claude_status: null,
    claude_result: null,
    claude_requested_at: null,
    claude_completed_at: null,
    created_at: ago(12),
  },
  {
    id: "task-04",
    user_id: DEMO_USER_ID,
    goal_id: "tag-people",
    text: "Reply to Maya about the dinner on Friday",
    notes: null,
    completed: false,
    completed_at: null,
    sort_order: -2,
    scheduled_at: null,
    all_day: false,
    google_event_id: null,
    google_calendar_id: null,
    claude_status: null,
    claude_result: null,
    claude_requested_at: null,
    claude_completed_at: null,
    created_at: ago(18),
  },
  {
    id: "task-05",
    user_id: DEMO_USER_ID,
    goal_id: "tag-admin",
    text: "File the Q3 invoice",
    notes: "Needs the updated W-9 attached.",
    completed: false,
    completed_at: null,
    sort_order: -1,
    scheduled_at: daysAgo(2, 0),
    all_day: true,
    google_event_id: null,
    google_calendar_id: null,
    claude_status: null,
    claude_result: null,
    claude_requested_at: null,
    claude_completed_at: null,
    created_at: daysAgo(5),
  },
  {
    id: "task-06",
    user_id: DEMO_USER_ID,
    goal_id: null,
    text: "Rough draft of the portfolio case study",
    notes: null,
    completed: false,
    completed_at: null,
    sort_order: 0,
    scheduled_at: null,
    all_day: false,
    google_event_id: null,
    google_calendar_id: null,
    claude_status: null,
    claude_result: null,
    claude_requested_at: null,
    claude_completed_at: null,
    created_at: ago(4),
  },
  {
    id: "task-07",
    user_id: DEMO_USER_ID,
    goal_id: "tag-making",
    text: "Research photographers for the next shoot",
    notes: null,
    completed: false,
    completed_at: null,
    sort_order: 1,
    scheduled_at: null,
    all_day: false,
    google_event_id: null,
    google_calendar_id: null,
    claude_status: "ready",
    claude_result:
      "Three strong options based on Brooklyn-based editorial work, flexible with half-day bookings:\n\n" +
      "1. Clara Reinhardt (https://clarareinhardt.com). Editorial portraits, warm natural light, has shot for MagCulture and Kinfolk. Weekday half-days start around $1,400. Fast turnaround on proofs (usually 3 days).\n\n" +
      "2. Jasper Oh (https://jasperoh.studio). Product + still life specialist. Clean, graphic frames; would suit the typographic plates you mentioned. Half-day $1,800. Books 2–3 weeks out.\n\n" +
      "3. Simone Kaur (https://simonekaur.photo). More documentary, less composed — good if you want the behind-the-scenes angle to carry its own story. Day rate $2,200, no half-day option but open to a 4-hour window if you book two weeks ahead.\n\n" +
      "Recommendation: Clara for the main shoot (editorial feel matches your reference deck), Simone as a second-day reportage add-on if budget allows. Email her first — she said \"next three weeks\" on her site, and your window is tight.",
    claude_requested_at: ago(2),
    claude_completed_at: ago(1.5),
    created_at: daysAgo(1),
  },
  {
    id: "task-08",
    user_id: DEMO_USER_ID,
    goal_id: "tag-making",
    text: "Order the new letterpress plates",
    notes: null,
    completed: false,
    completed_at: null,
    sort_order: 2,
    scheduled_at: null,
    all_day: false,
    google_event_id: null,
    google_calendar_id: null,
    claude_status: null,
    claude_result: null,
    claude_requested_at: null,
    claude_completed_at: null,
    created_at: daysAgo(3),
  },
  // Done this week
  {
    id: "task-d1",
    user_id: DEMO_USER_ID,
    goal_id: "tag-health",
    text: "Book dentist",
    notes: null,
    completed: true,
    completed_at: ago(28),
    sort_order: 100,
    scheduled_at: null,
    all_day: false,
    google_event_id: null,
    google_calendar_id: null,
    claude_status: null,
    claude_result: null,
    claude_requested_at: null,
    claude_completed_at: null,
    created_at: daysAgo(6),
  },
  {
    id: "task-d2",
    user_id: DEMO_USER_ID,
    goal_id: "tag-making",
    text: "Send press kit to Dwell",
    notes: null,
    completed: true,
    completed_at: ago(51),
    sort_order: 101,
    scheduled_at: null,
    all_day: false,
    google_event_id: null,
    google_calendar_id: null,
    claude_status: null,
    claude_result: null,
    claude_requested_at: null,
    claude_completed_at: null,
    created_at: daysAgo(8),
  },
  {
    id: "task-d3",
    user_id: DEMO_USER_ID,
    goal_id: "tag-admin",
    text: "Renew domain",
    notes: null,
    completed: true,
    completed_at: ago(72),
    sort_order: 102,
    scheduled_at: null,
    all_day: false,
    google_event_id: null,
    google_calendar_id: null,
    claude_status: null,
    claude_result: null,
    claude_requested_at: null,
    claude_completed_at: null,
    created_at: daysAgo(10),
  },
  {
    id: "task-d4",
    user_id: DEMO_USER_ID,
    goal_id: null,
    text: "Pick up the dry cleaning",
    notes: null,
    completed: true,
    completed_at: ago(18),
    sort_order: 103,
    scheduled_at: null,
    all_day: false,
    google_event_id: null,
    google_calendar_id: null,
    claude_status: null,
    claude_result: null,
    claude_requested_at: null,
    claude_completed_at: null,
    created_at: daysAgo(2),
  },
];

// --- Weather --------------------------------------------------------------
export const DEMO_WEATHER = {
  temp: 48,
  tempHigh: 54,
  tempLow: 41,
  condition: "Partly cloudy",
  icon: "2",
  location: "Greenpoint",
};

// --- Daily brief ----------------------------------------------------------
export const DEMO_BRIEF_SYNTHESIS =
  "The invoice was due two days back — file it before you touch anything else, " +
  "the W-9 is on your desktop. After that the morning is open until the 2 PM " +
  "Figma review, so take the hero copy down to one line before the meeting " +
  "steals the headspace. Maya's email can wait until after lunch.";

// --- Calendar events ------------------------------------------------------
function iso(date: Date): string {
  return date.toISOString();
}

const todayNoon = new Date(now);
todayNoon.setHours(12, 0, 0, 0);
const today2pm = new Date(now);
today2pm.setHours(14, 0, 0, 0);
const today3pm = new Date(now);
today3pm.setHours(15, 0, 0, 0);
const tomorrow10 = new Date(now);
tomorrow10.setDate(tomorrow10.getDate() + 1);
tomorrow10.setHours(10, 0, 0, 0);
const tomorrow11 = new Date(tomorrow10);
tomorrow11.setHours(11, 0, 0, 0);
const thu6pm = new Date(now);
thu6pm.setDate(thu6pm.getDate() + 2);
thu6pm.setHours(18, 0, 0, 0);
const thu8pm = new Date(thu6pm);
thu8pm.setHours(20, 0, 0, 0);

export const DEMO_CALENDAR_ACCOUNTS = [
  { email: "you@studio.co", label: "studio", needsReconnect: false },
  { email: "you@gmail.com", label: "you", needsReconnect: false },
];

export const DEMO_CALENDAR_EVENTS = [
  {
    id: "ev-1",
    title: "Lunch with Maya",
    start: iso(todayNoon),
    end: iso(today2pm),
    allDay: false,
    calendarEmail: "you@gmail.com",
    htmlLink: "https://calendar.google.com/",
  },
  {
    id: "ev-2",
    title: "Figma handoff review",
    start: iso(today2pm),
    end: iso(today3pm),
    allDay: false,
    calendarEmail: "you@studio.co",
    htmlLink: "https://calendar.google.com/",
  },
  {
    id: "ev-3",
    title: "Standup",
    start: iso(tomorrow10),
    end: iso(tomorrow11),
    allDay: false,
    calendarEmail: "you@studio.co",
    htmlLink: "https://calendar.google.com/",
  },
  {
    id: "ev-4",
    title: "Dinner with Priya & Sam",
    start: iso(thu6pm),
    end: iso(thu8pm),
    allDay: false,
    calendarEmail: "you@gmail.com",
    htmlLink: "https://calendar.google.com/",
  },
];

// --- Gmail ----------------------------------------------------------------
export const DEMO_GMAIL_ACCOUNTS = [
  { email: "you@studio.co", label: "studio", totalUnread: 3, needsReconnect: false },
  { email: "you@gmail.com", label: "you", totalUnread: 2, needsReconnect: false },
];

export const DEMO_GMAIL_MESSAGES = [
  {
    id: "m1",
    accountEmail: "you@studio.co",
    from: "maya.l@clients.dev",
    fromName: "Maya Lindqvist",
    subject: "Friday dinner — 7 or 7:30?",
    snippet: "Either works for us, just lmk which. Sam is bringing the wine this time.",
    date: ago(2.5),
    permalink: "https://mail.google.com/",
  },
  {
    id: "m2",
    accountEmail: "you@studio.co",
    from: "handoff@figma.com",
    fromName: "Figma",
    subject: "Comment on Landing — Hero v4",
    snippet: "Jamie left a comment: \"Can we try the second line a notch smaller?\"",
    date: ago(6),
    permalink: "https://mail.google.com/",
  },
  {
    id: "m3",
    accountEmail: "you@gmail.com",
    from: "daria@press.coop",
    fromName: "Daria Ochoa",
    subject: "Interview follow-up — got a few more questions",
    snippet: "Loved the first pass. Could I grab 20 minutes Thursday to go deeper on the…",
    date: ago(14),
    permalink: "https://mail.google.com/",
  },
  {
    id: "m4",
    accountEmail: "you@studio.co",
    from: "ops@plateworks.com",
    fromName: "Plateworks",
    subject: "Your letterpress order is ready to confirm",
    snippet: "4 new plates per spec, shipping Tuesday. Reply APPROVE to proceed.",
    date: ago(22),
    permalink: "https://mail.google.com/",
  },
  {
    id: "m5",
    accountEmail: "you@gmail.com",
    from: "hello@notes.magculture.com",
    fromName: "MagCulture Journal",
    subject: "This week's recommended reads",
    snippet: "Five independent magazines worth your time, hand-picked by the team.",
    date: ago(30),
    permalink: "https://mail.google.com/",
  },
];
