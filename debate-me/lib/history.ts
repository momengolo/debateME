/**
 * Debate history — currently backed by localStorage.
 *
 * To switch to Supabase:
 *   1. Complete the setup in lib/supabase.ts
 *   2. Replace the localStorage calls in saveDebateSession and getDebateSessions
 *      with the Supabase equivalents marked TODO below.
 */

// import { supabase } from "@/lib/supabase";

const STORAGE_KEY = "debateme_sessions";
const MAX_LOCAL_SESSIONS = 50;

export type Difficulty = "beginner" | "intermediate" | "advanced";
export type Stance = "for" | "against";

export interface DebateSession {
  id: string;
  created_at: string;
  topic: string;
  stance: Stance;
  difficulty: Difficulty;
  overall_score: number;
  scores: {
    clarity: number;
    evidence: number;
    rebuttal: number;
    coherence: number;
    engagement: number;
  };
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  message_count: number;
}

// ── Save ──────────────────────────────────────────────────────────────────

export function saveDebateSession(
  data: Omit<DebateSession, "id" | "created_at">
): void {
  // TODO (Supabase): Replace body with:
  //   await supabase!.from("debate_sessions").insert(data);

  try {
    const session: DebateSession = {
      id: Math.random().toString(36).slice(2) + Date.now().toString(36),
      created_at: new Date().toISOString(),
      ...data,
    };
    const existing = getDebateSessions();
    const updated = [session, ...existing].slice(0, MAX_LOCAL_SESSIONS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // localStorage may be unavailable (private browsing, quota exceeded)
  }
}

// ── Fetch ─────────────────────────────────────────────────────────────────

export function getDebateSessions(): DebateSession[] {
  // TODO (Supabase): Replace body with:
  //   const { data } = await supabase!
  //     .from("debate_sessions")
  //     .select("*")
  //     .order("created_at", { ascending: false })
  //     .limit(50);
  //   return data ?? [];

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DebateSession[]) : [];
  } catch {
    return [];
  }
}

// ── Delete ────────────────────────────────────────────────────────────────

export function deleteDebateSession(id: string): void {
  // TODO (Supabase): Replace body with:
  //   await supabase!.from("debate_sessions").delete().eq("id", id);

  try {
    const updated = getDebateSessions().filter((s) => s.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
}
