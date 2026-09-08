# Design System

Editorial aesthetic. Blue on white. Five type tokens. One rule set. Keep it narrow.

## Single source of truth

All type, weight, and line-height decisions live in [`src/lib/type-scale.ts`](src/lib/type-scale.ts). Never duplicate values elsewhere.

## Type ramp

Five tokens. Utility tier is fixed pixels; display tier is responsive (clamp) so the big text doesn't overflow a ~148px two-column cell on a 390px iPhone.

| Token      | Size                        | Weight | Line-height | Role |
|------------|-----------------------------|--------|-------------|------|
| `caption`  | 14                          | 400    | 1.45        | Labels (`EditorialLabel`), meta, tags, chrome buttons, small UI text |
| `body`     | 18                          | 400    | 1.4         | Rows, paragraphs, descriptions, task input |
| `emphasis` | 24                          | 400    | 1.25        | Emphasized names, synthesis sentence, overdue person names, weather condition |
| `display`  | `clamp(30px, 6.5vw, 52px)`  | 700    | 1.05        | Goal row title, big stats, weather temp, section heroes, countdowns |
| `hero`     | `clamp(44px, 8vw, 72px)`    | 700    | 1.0         | Page titles only — login, goal detail page name |

### Ratios (at desktop max)

- caption → body: **1.286×**
- body → emphasis: **1.333×**
- emphasis → display (max): **2.167×**
- display (max) → hero (max): **1.385×**

Tight jumps at the utility tier, a wide leap at display, a shorter climb to hero.

### Why display / hero are responsive

Two-column cards (Weather + Next Up, Gmail + Calendar) leave each column ~148px wide on a 390px viewport after gap + horizontal padding. A fixed 52px display runs the big word "Tomorrow" past the column edge. The `clamp(min, vw, max)` shape keeps the design-target sizes on desktop while shrinking cleanly on mobile. Every size has exactly one weight and one line-height locked into the `TYPE` preset regardless.

## Usage — the one rule

**Always spread `...TYPE.X` into a style object. Never set `fontSize`, `fontWeight`, or `lineHeight` directly on text elements.**

```tsx
// ✓ Right
<p style={{ ...TYPE.caption, color: COLORS.blue }}>Label</p>

// ✗ Wrong
<p style={{ fontSize: 14, fontWeight: 500, color: COLORS.blue }}>Label</p>
<p style={{ ...TYPE.caption, fontWeight: 700 }}>Label</p>
```

Violating this breaks the invariant that each size has one weight and one line-height. If a surface genuinely needs something different (e.g. a very tight hero block), discuss the exception first rather than inline-override.

## Colors

```ts
export const COLORS = {
  blue: "#0037FF",
  bg:   "#FFFFFF",
};
```

Two-color strict. No tonal shading. Hierarchy comes from size, weight, and spacing — not color variation.

**One exception: tag names.** Tags render as colored text (never a dot or
box) in a warm ramp — shades of orange only, assigned in order from
`TAG_COLORS` in `TaskList.tsx` (`#C2410C`, `#7C2D12`, `#B45309`, `#A0522D`,
`#A34009`, `#8F3B02`). One family on purpose: a red/yellow/green spread
reads as status (late / at risk / on track), which tags must never imply.
Every shade holds ≥4.5:1 as text on white and behind white chip text.

## Grid & alignment

- **Max content width:** 880px (`max-w-[880px]`), centered via `mx-auto`.
- **Horizontal padding:** 24px each side (`px-6`), so effective content column is **832px**.
- **Every rule / divider aligns to the 832px column**, not the full viewport width. Exception: nothing. The masthead, which is sticky and has a full-viewport-width white background, still puts its `border-bottom` on an inner element *inside* the `px-6` padding so the rule crops to 832px.

### The masthead pattern

```tsx
<div style={{ backgroundColor: COLORS.bg }}>       {/* full-width sticky bg */}
  <div className="max-w-[880px] mx-auto px-6">    {/* horizontal padding */}
    <div style={{ borderBottom: `1px solid ${COLORS.blue}` }}>  {/* rule cropped */}
      ...
    </div>
  </div>
</div>
```

### Card + section rhythm

Vertical spacing between stacked content rows in any card, top to bottom:

- Label → display: **12px**
- Display → emphasis: **8px**
- Emphasis → caption: **4px**

Weather and Next-Up cards follow this rhythm exactly so their rows align across the 2-column grid.

## Dividers

- Style: `1px solid COLORS.blue`.
- Width: 832px content column (never full viewport).
- Only one rule between sections; never double-rule.

## The one page (canonical layout — the whole app)

The app is a single page since the Sept 2026 simplification. No goal pages,
no per-goal dashboards. Goals survive only as **tags** on tasks.

```
HomeNav                       ← sticky, div cropped to 832
├─ Home link (caption)        ← left
└─ Today's date (caption)     ← right, format "Thu April 23, 2026"

Weather + Next Up             ← 2-col grid, gap 32, padding 24/0/16
DailyBrief                    ← section, padding 32/0, bottom rule
  ├─ "Today · <date>" label
  ├─ Synthesis paragraph      ← the morning plan: what to tackle today from
  │                             priority order + due dates + calendar room
  ├─ All day
  └─ Ongoing
TaskList                      ← THE working core, section, padding 32/0
  ├─ "Tasks N" label
  ├─ Add input                ← tag chips + date parse appear while composing
  ├─ Pending rows             ← Reorder.Group, tap-and-hold to drag, flat order
  └─ Done N this week  ▸      ← the win column, expandable
Gmail + Calendar              ← 2-col grid
Sign out
```

## Drag & reorder

- Long-press (~450ms) to grab. Rows scale to 1.03–1.04 with a blue drop-shadow as the "grabbed" affordance the moment the timer fires.
- On iOS, the `useLongPressDrag` hook attaches a non-passive `touchmove` listener (React's synthetic handler is passive). Once the long-press fires, `preventDefault` on touchmove stops the browser stealing the gesture for scroll.
- Draggable rows are plain `<div>`s, not `<Link>`/`<a>` — iOS's long-press callout on anchors competes with the drag gesture.

## Tasks

- Schema: `tasks.goal_id` is nullable and now means **tag**. The goals table is the tag vocabulary (name + color); archived goals (`active=false`) keep history but don't show as tags. Untagged tasks carry no label.
- Priority: one flat `tasks.sort_order` across the whole list. The user's drag order IS priority — position 1 is what matters most, and the Daily Brief synthesis reads it that way.
- Completing a task holds it in place, struck through, for a 5s grace window (undo a mis-tap), then it moves to the Done list.
- Task row text renders at `body` (18) — the list is the app now, it earns the reading size. Meta line (tag name in its tag color, due date, notes) at `caption`.
- Checkboxes: 18px visual inside a 44px hit area.
- Due dates render as "today 3:00 PM", "tomorrow", "Thu Sep 11", or "was Sep 4" when past. No guilt styling; the date is the signal.
- Send to Claude: the button lives in the row's edit view. State shows on the meta line as "Claude · working… / ready / failed" in plain caption blue (never a tag color). The deliverable renders inside the edit view in a bordered, scrollable block. `/api/claude-task` does the work post-response via `after()` with `maxDuration 300`; the list polls working rows every 7s.
- The Daily Brief reads more than tasks: important unread mail, precomputed calendar conflicts, and finished send-to-Claude work all feed the synthesis. The prompt hard-bans invented connections between them.

## Line-height audit history

Before standardization: 13 distinct line-height values across the site. After: 5, one per `TYPE` token, all inside `TYPE` presets. The single legitimate override today is the synthesis paragraph at 1.08 (a deliberate display-tight exception for the single declarative hero sentence).

## Tuning

To change type: edit `src/lib/type-scale.ts`. Update the ratio comments when sizes change so the file stays an honest self-documenting source of truth.

To change grid width: one change, in `page.tsx` + `HomeNav.tsx` (both use `max-w-[880px]`). All rule widths follow.
