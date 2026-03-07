"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getDebateSessions, deleteDebateSession } from "@/lib/history";
import type { DebateSession } from "@/lib/history";
import { GeometricBackground } from "@/components/ui/elegant-shapes";

// ── Helpers ────────────────────────────────────────────────────────────────

function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 2) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function scoreColor(score: number): string {
  if (score >= 8) return "#22C55E";
  if (score >= 5) return "#F59E0B";
  return "#EF4444";
}

// ── Session card ───────────────────────────────────────────────────────────

function SessionCard({
  session,
  onDelete,
}: {
  session: DebateSession;
  onDelete: (id: string) => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <article
      style={{
        backgroundColor: "#13131C",
        border: "1px solid #252535",
        borderRadius: "10px",
        padding: "1.25rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.875rem",
        transition: "border-color 150ms ease-out",
        position: "relative",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "#383855";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "#252535";
      }}
    >
      {/* Top row: score + badge */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.5rem" }}>
        <span
          className="font-display"
          style={{
            fontSize: "2.2rem",
            fontWeight: 800,
            lineHeight: 1,
            color: scoreColor(session.overall_score),
            letterSpacing: "-0.03em",
          }}
        >
          {session.overall_score}
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: "0.375rem", flexShrink: 0 }}>
          <span className={`badge badge-${session.difficulty}`}>{session.difficulty}</span>
          <span
            className="font-body"
            style={{
              fontSize: "0.64rem",
              fontWeight: 600,
              color: "#7878A0",
              backgroundColor: "#1A1A26",
              border: "1px solid #252535",
              borderRadius: "3px",
              padding: "0 0.375rem",
              height: "22px",
              display: "inline-flex",
              alignItems: "center",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
            }}
          >
            {session.stance}
          </span>
        </div>
      </div>

      {/* Topic */}
      <p
        className="font-body"
        style={{
          fontSize: "0.9375rem",
          fontWeight: 500,
          color: "#EEEEF5",
          lineHeight: 1.4,
          flex: 1,
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {session.topic}
      </p>

      {/* Bottom row: date + delete */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span
          className="font-body"
          style={{ fontSize: "0.75rem", color: "#3E3E58" }}
        >
          {formatRelativeDate(session.created_at)}
          <span style={{ margin: "0 0.375rem", color: "#252535" }}>·</span>
          {session.message_count} messages
        </span>

        {confirmDelete ? (
          <div style={{ display: "flex", gap: "0.375rem" }}>
            <button
              onClick={() => onDelete(session.id)}
              className="font-body"
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: "0.7rem",
                fontWeight: 600,
                color: "#EF4444",
                padding: "0.125rem 0.375rem",
                letterSpacing: "0.04em",
              }}
            >
              Delete
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="font-body"
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: "0.7rem",
                color: "#7878A0",
                padding: "0.125rem 0.375rem",
              }}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmDelete(true)}
            className="font-body"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: "0.7rem",
              color: "#3E3E58",
              padding: "0.125rem 0.25rem",
              transition: "color 150ms ease-out",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "#EF4444")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "#3E3E58")}
            aria-label="Delete session"
          >
            ✕
          </button>
        )}
      </div>
    </article>
  );
}

// ── Empty state / hero ─────────────────────────────────────────────────────

function Hero() {
  return (
    <div
      className="flex flex-col items-center justify-center text-center"
      style={{ flex: 1, padding: "3rem 1.5rem" }}
    >
      <GeometricBackground />

      <div className="relative flex flex-col items-center gap-7" style={{ zIndex: 3 }}>
        <h1
          className="font-display select-none"
          style={{
            fontWeight: 800,
            fontSize: "clamp(2.8rem, 10vw, 5rem)",
            lineHeight: 1,
            letterSpacing: "-0.03em",
          }}
        >
          <span style={{ color: "#EEEEF5" }}>Debate</span>
          <span style={{ color: "#AC7E17" }}>ME</span>
        </h1>

        <p
          className="font-body"
          style={{
            fontWeight: 500,
            fontSize: "0.875rem",
            color: "#7878A0",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
          }}
        >
          Make your case.
        </p>

        <p
          className="font-body"
          style={{
            fontWeight: 400,
            fontSize: "1rem",
            color: "#3E3E58",
            maxWidth: "34ch",
            lineHeight: 1.6,
          }}
        >
          Face an AI that argues back. Build arguments that hold under pressure.
        </p>

        <div className="flex flex-col items-center gap-3">
          <Link
            href="/debate"
            className="btn-primary btn-primary-xl"
            aria-label="Start a new debate session"
          >
            Start New Debate
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3 8h10M9 4l4 4-4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
          <span className="font-body" style={{ fontSize: "0.75rem", color: "#3E3E58" }}>
            No signup required.
          </span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0.5rem" }}>
          {["Beginner to Advanced", "Structured Feedback", "Real Counterarguments"].map((label) => (
            <span
              key={label}
              className="font-body"
              style={{
                fontSize: "0.75rem",
                color: "#7878A0",
                backgroundColor: "#13131C",
                border: "1px solid #252535",
                borderRadius: "3px",
                padding: "0.25rem 0.625rem",
                letterSpacing: "0.02em",
              }}
            >
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function Home() {
  const [sessions, setSessions] = useState<DebateSession[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setSessions(getDebateSessions());
    setLoaded(true);
  }, []);

  function handleDelete(id: string) {
    deleteDebateSession(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
  }

  const hasHistory = loaded && sessions.length > 0;

  return (
    <div
      style={{
        minHeight: "100dvh",
        backgroundColor: "#09090E",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Header — only shown when history exists */}
      {hasHistory && (
        <header
          style={{
            backgroundColor: "#0D0D14",
            borderBottom: "1px solid #252535",
            height: "56px",
            padding: "0 1.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
            position: "relative",
            zIndex: 10,
          }}
        >
          <span
            className="font-display select-none"
            style={{ fontWeight: 800, fontSize: "1.4rem", lineHeight: 1, letterSpacing: "-0.02em" }}
          >
            <span style={{ color: "#EEEEF5" }}>Debate</span>
            <span style={{ color: "#AC7E17" }}>ME</span>
          </span>

          <Link href="/debate" className="btn-primary" style={{ height: "36px", padding: "0 1rem", fontSize: "0.875rem" }}>
            New Debate
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </Link>
        </header>
      )}

      {/* No history → full-page hero */}
      {!hasHistory && loaded && <Hero />}

      {/* History grid */}
      {hasHistory && (
        <main
          style={{
            flex: 1,
            padding: "2rem 1.5rem 3rem",
            maxWidth: "960px",
            margin: "0 auto",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "1.25rem",
            }}
          >
            <h2
              className="font-body"
              style={{
                fontSize: "0.7rem",
                fontWeight: 600,
                color: "#7878A0",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
              }}
            >
              Past Sessions
            </h2>
            <span
              className="font-body"
              style={{ fontSize: "0.75rem", color: "#3E3E58" }}
            >
              {sessions.length} {sessions.length === 1 ? "session" : "sessions"}
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: "1rem",
            }}
          >
            {sessions.map((session) => (
              <SessionCard key={session.id} session={session} onDelete={handleDelete} />
            ))}
          </div>
        </main>
      )}

      {/* Loading shimmer — prevents flash before localStorage reads */}
      {!loaded && (
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span className="font-display" style={{ fontWeight: 800, fontSize: "2rem", letterSpacing: "-0.02em" }}>
            <span style={{ color: "#1A1A26" }}>Debate</span>
            <span style={{ color: "#3A2C06" }}>ME</span>
          </span>
        </div>
      )}
    </div>
  );
}
