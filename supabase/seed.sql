-- Build the Room — sample data for a new fork
--
-- Run this AFTER `schema.sql` and AFTER you have at least one Supabase Auth
-- user (log in once via the magic link so a row exists in auth.users). Then
-- paste this into the SQL Editor — it seeds the most recent user with a
-- plausible dashboard: a handful of tagged tasks, a few completions, and one
-- task showing a finished Claude deliverable.
--
-- Nothing here touches Google OAuth — the Gmail/Calendar cards will render
-- their "Not connected" state, which is accurate for a fresh install.

do $$
declare
  seed_user uuid;
  tag_making uuid := gen_random_uuid();
  tag_health uuid := gen_random_uuid();
  tag_relationships uuid := gen_random_uuid();
  tag_admin uuid := gen_random_uuid();
begin
  select id into seed_user from auth.users order by created_at desc limit 1;
  if seed_user is null then
    raise exception 'No auth.users row found. Sign in once via the login page, then re-run this seed.';
  end if;

  -- Wipe any existing seed rows for this user so re-running is idempotent.
  delete from public.tasks where user_id = seed_user;
  delete from public.goals where user_id = seed_user;

  -- Tags (orange ramp — same palette TaskList assigns to new tags)
  insert into public.goals (id, user_id, title, short_name, color, sort_order, active)
  values
    (tag_making,        seed_user, 'Making',        'Making',   '#C2410C', 0, true),
    (tag_health,        seed_user, 'Health',        'Health',   '#7C2D12', 1, true),
    (tag_relationships, seed_user, 'Relationships', 'People',   '#B45309', 2, true),
    (tag_admin,         seed_user, 'Admin',         'Admin',    '#A0522D', 3, true);

  -- Open tasks in priority order (sort_order lowest = top of list).
  insert into public.tasks (user_id, goal_id, text, notes, sort_order, scheduled_at, all_day, created_at)
  values
    (seed_user, tag_making, 'Finish the landing-page hero copy', 'Two directions on the desk already — pick one and commit.', -5, null, false, now() - interval '2 days'),
    (seed_user, tag_making, 'Review the Figma handoff before Wednesday', null, -4, (date_trunc('day', now()) + interval '1 day' + interval '14 hours'), false, now() - interval '1 day'),
    (seed_user, tag_health, 'Run 3 miles', null, -3, (date_trunc('day', now()) + interval '8 hours'), false, now() - interval '12 hours'),
    (seed_user, tag_relationships, 'Reply to Maya about the dinner on Friday', null, -2, null, false, now() - interval '18 hours'),
    (seed_user, tag_admin, 'File the Q3 invoice', 'Needs the updated W-9 attached.', -1, (date_trunc('day', now()) - interval '2 days'), true, now() - interval '5 days'),
    (seed_user, null, 'Rough draft of the portfolio case study', null, 0, null, false, now() - interval '4 hours'),
    (seed_user, tag_making, 'Order the new letterpress plates', null, 1, null, false, now() - interval '3 days');

  -- One task with a finished Claude deliverable — shows the "ready" state.
  insert into public.tasks (
    user_id, goal_id, text, sort_order,
    claude_status, claude_result, claude_requested_at, claude_completed_at,
    created_at
  )
  values (
    seed_user, tag_making,
    'Research photographers for the next shoot', 2,
    'ready',
    E'Three strong options based on Brooklyn-based editorial work, flexible with half-day bookings:\n\n' ||
    E'1. Clara Reinhardt — https://clarareinhardt.com. Editorial portraits, warm natural light, has shot for MagCulture and Kinfolk. Weekday half-days start around $1,400. Fast turnaround on proofs (usually 3 days).\n\n' ||
    E'2. Jasper Oh — https://jasperoh.studio. Product + still life specialist. Clean, graphic frames; would suit the typographic plates you mentioned. Half-day $1,800. Books 2–3 weeks out.\n\n' ||
    E'3. Simone Kaur — https://simonekaur.photo. More documentary, less composed — good if you want the behind-the-scenes angle to carry its own story. Day rate $2,200, no half-day option but open to a 4-hour window if you book two weeks ahead.\n\n' ||
    E'Recommendation: Clara for the main shoot (editorial feel matches your reference deck), Simone as a second-day reportage add-on if budget allows. Email her first — she said "next three weeks" on her site, and your window is tight.',
    now() - interval '2 hours',
    now() - interval '1 hour 40 minutes'
  );

  -- Completed this week (shows in the Done fold).
  insert into public.tasks (user_id, goal_id, text, sort_order, completed, completed_at, created_at)
  values
    (seed_user, tag_health, 'Book dentist', 100, true, now() - interval '1 day 4 hours', now() - interval '6 days'),
    (seed_user, tag_making, 'Send press kit to Dwell', 101, true, now() - interval '2 days 3 hours', now() - interval '8 days'),
    (seed_user, tag_admin, 'Renew domain', 102, true, now() - interval '3 days', now() - interval '10 days'),
    (seed_user, null, 'Pick up the dry cleaning', 103, true, now() - interval '18 hours', now() - interval '2 days');
end $$;
