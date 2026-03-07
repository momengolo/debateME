/**
 * Supabase client — ready to activate when your project is connected.
 *
 * Setup:
 *   1. npm install @supabase/supabase-js
 *   2. Add to .env.local:
 *        NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
 *        NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
 *   3. Uncomment the implementation below and delete the stub export.
 *
 * Suggested table (run in Supabase SQL editor):
 *
 *   create table debate_sessions (
 *     id           uuid        default gen_random_uuid() primary key,
 *     created_at   timestamptz default now(),
 *     topic        text        not null,
 *     stance       text        not null,  -- 'for' | 'against'
 *     difficulty   text        not null,  -- 'beginner' | 'intermediate' | 'advanced'
 *     overall_score int        not null,
 *     scores       jsonb       not null,
 *     strengths    text[]      not null default '{}',
 *     weaknesses   text[]      not null default '{}',
 *     suggestions  text[]      not null default '{}',
 *     message_count int        not null default 0
 *   );
 *
 *   -- Optional: enable RLS for per-user history once auth is added
 *   alter table debate_sessions enable row level security;
 */

// TODO: Uncomment when @supabase/supabase-js is installed
// import { createClient } from "@supabase/supabase-js";
//
// const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
// const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
//
// export const supabase = createClient(url, key);

// Stub — remove once real client is exported above
export const supabase = null;
