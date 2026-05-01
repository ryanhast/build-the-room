-- Build the Room v12: Tasks gain a free-form notes column
-- Run this in the Supabase SQL Editor

alter table tasks add column if not exists notes text;
