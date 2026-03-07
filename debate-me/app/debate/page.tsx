"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { sendDebateMessage, evaluateDebate } from "@/lib/actions";
import type { DebateReport } from "@/lib/actions";
import { saveDebateSession } from "@/lib/history";
import { GeometricBackground } from "@/components/ui/elegant-shapes";

// ── Types ──────────────────────────────────────────────────────────────────

type Phase = "setup" | "questions" | "debate" | "evaluating" | "report";
type Difficulty = "beginner" | "intermediate" | "advanced";
type Stance = "for" | "against";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  hidden?: boolean;
}

interface DebateContext {
  topic: string;
  stance: Stance;
  difficulty: Difficulty;
  maxRounds: number;
}

const MAX_ROUNDS: Record<Difficulty, number> = {
  beginner: 6,
  intermediate: 10,
  advanced: 15,
};

// ── Icons ──────────────────────────────────────────────────────────────────

function IconSend() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M14 2L7 9M14 2L9.5 14L7 9L2 6.5L14 2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconArrowLeft() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M10 12L6 8l4-4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconSpinner() {
  return (
    <svg
      className="spinner"
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="9" cy="9" r="7" stroke="#7878A0" strokeWidth="2" strokeOpacity="0.25" />
      <path d="M9 2a7 7 0 0 1 7 7" stroke="#7878A0" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function IconTrophy() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6 9H4a2 2 0 0 1-2-2V5h4M18 9h2a2 2 0 0 0 2-2V5h-4"
        stroke="#AC7E17"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 15c-3.314 0-6-2.686-6-6V5h12v4c0 3.314-2.686 6-6 6Z"
        stroke="#AC7E17"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 15v4M8 19h8"
        stroke="#AC7E17"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ── Topic suggestions ───────────────────────────────────────────────────────

const TOPIC_SUGGESTIONS: { category: string; topic: string }[] = [
  { category: "Tech", topic: "AI will eliminate more jobs than it creates." },
  { category: "Tech", topic: "Social media companies should be regulated like utilities." },
  { category: "Tech", topic: "Governments should ban end-to-end encryption." },
  { category: "Tech", topic: "Autonomous weapons should be prohibited by international law." },
  { category: "Tech", topic: "Screen time limits for children should be enforced by law." },
  { category: "Society", topic: "Social media does more harm than good." },
  { category: "Society", topic: "Universal Basic Income should be adopted globally." },
  { category: "Society", topic: "Affirmative action in university admissions is justified." },
  { category: "Society", topic: "Capital punishment should be abolished worldwide." },
  { category: "Society", topic: "Voting should be mandatory in democracies." },
  { category: "Society", topic: "Drug use should be decriminalized." },
  { category: "Ethics", topic: "Animals should have legal rights similar to humans." },
  { category: "Ethics", topic: "Genetic engineering of human embryos is ethically permissible." },
  { category: "Ethics", topic: "Assisted dying should be legally available to all adults." },
  { category: "Ethics", topic: "Surveillance cameras in public places protect more than they threaten." },
  { category: "Ethics", topic: "Eating meat is ethically indefensible." },
  { category: "Education", topic: "University education should be free for everyone." },
  { category: "Education", topic: "Standardized testing accurately measures student ability." },
  { category: "Education", topic: "Homework does more harm than good for students." },
  { category: "Education", topic: "Religious education has no place in public schools." },
  { category: "Education", topic: "Student athletes should be paid by their universities." },
  { category: "Philosophy", topic: "Free will is an illusion." },
  { category: "Philosophy", topic: "Happiness is more important than success." },
  { category: "Philosophy", topic: "Civil disobedience is sometimes morally required." },
  { category: "Philosophy", topic: "Moral relativism undermines the concept of justice." },
  { category: "Politics", topic: "Borders should be open to all migrants." },
  { category: "Politics", topic: "Nuclear energy is essential to fighting climate change." },
  { category: "Politics", topic: "Billionaires should not exist." },
  { category: "Politics", topic: "The media has too much influence over democratic elections." },
  { category: "Politics", topic: "Economic growth and environmental protection are incompatible." },
];

const CHIPS_VISIBLE = 4;

// ── Intensity bars for difficulty cards ────────────────────────────────────

function IntensityBars({ level }: { level: 1 | 2 | 3 }) {
  const colors: Record<1 | 2 | 3, string> = {
    1: "#22C55E",
    2: "#F59E0B",
    3: "#EF4444",
  };
  const color = colors[level];
  const heights = [6, 10, 14];
  return (
    <div className="intensity-bars" aria-hidden="true">
      {heights.map((h, i) => (
        <div
          key={i}
          className="intensity-bar"
          style={{
            height: `${h}px`,
            backgroundColor: i < level ? color : "#252535",
          }}
        />
      ))}
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────

type SetupStep = 1 | 2 | 3;

function SetupForm({ onStart }: { onStart: (ctx: DebateContext) => void }) {
  const [step, setStep] = useState<SetupStep>(1);
  const [slideDir, setSlideDir] = useState<"right" | "left">("right");
  const [topic, setTopic] = useState("");
  const [stance, setStance] = useState<Stance | null>(null);
  const [chipOffset, setChipOffset] = useState(0);
  const [chipsKey, setChipsKey] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const recognitionRef = useRef<{ stop: () => void; start: () => void } | null>(null);
  const topicRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (step === 1) topicRef.current?.focus();
  }, [step]);

  useEffect(() => {
    setVoiceSupported(
      typeof window !== "undefined" &&
      ("SpeechRecognition" in window || "webkitSpeechRecognition" in window)
    );
  }, []);

  function toggleVoice() {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const recognition = new SR();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (e: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => {
      const transcript = e.results[0][0].transcript;
      setTopic((prev) => (prev ? prev + " " + transcript : transcript));
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }

  const visibleChips = TOPIC_SUGGESTIONS.slice(chipOffset, chipOffset + CHIPS_VISIBLE);

  function shuffleChips() {
    const next = (chipOffset + CHIPS_VISIBLE) % TOPIC_SUGGESTIONS.length;
    setChipOffset(next);
    setChipsKey((k) => k + 1);
  }

  function selectTopic(t: string) {
    setTopic(t);
    topicRef.current?.focus();
  }

  const canContinue = topic.trim().length >= 5;

  function advance() {
    setSlideDir("right");
    setStep((s) => Math.min(s + 1, 3) as SetupStep);
  }

  function goBack() {
    setSlideDir("left");
    setStep((s) => Math.max(s - 1, 1) as SetupStep);
  }

  function handleStance(s: Stance) {
    setStance(s);
    advance();
  }

  function handleDifficulty(d: Difficulty) {
    if (!stance) return;
    onStart({ topic: topic.trim(), stance, difficulty: d, maxRounds: MAX_ROUNDS[d] });
  }

  function handleTopicKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && canContinue) {
      e.preventDefault();
      advance();
    }
  }

  const slideClass = slideDir === "right" ? "slide-from-right" : "slide-from-left";

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative", zIndex: 2 }}>
      {/* Nav bar: back + progress dots + step label */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "1.25rem 1.5rem",
          flexShrink: 0,
        }}
      >
        {step > 1 ? (
          <button
            onClick={goBack}
            aria-label="Previous step"
            style={{
              display: "inline-flex", alignItems: "center", gap: "0.375rem",
              background: "none", border: "none", cursor: "pointer",
              color: "#3E3E58", fontSize: "0.8rem", fontFamily: "var(--font-body)",
              padding: "0.25rem", borderRadius: "4px", transition: "color 150ms",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "#7878A0")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "#3E3E58")}
          >
            <IconArrowLeft />
            Back
          </button>
        ) : (
          <Link
            href="/"
            aria-label="Back to home"
            style={{
              display: "inline-flex", alignItems: "center", gap: "0.375rem",
              background: "none", border: "none", cursor: "pointer",
              color: "#3E3E58", fontSize: "0.8rem", fontFamily: "var(--font-body)",
              padding: "0.25rem", borderRadius: "4px", transition: "color 150ms",
              textDecoration: "none",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "#7878A0")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "#3E3E58")}
          >
            <IconArrowLeft />
            Home
          </Link>
        )}

        {/* Progress dots — active dot expands */}
        <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
          {([1, 2, 3] as SetupStep[]).map((n) => (
            <div
              key={n}
              style={{
                width: n === step ? "22px" : "6px",
                height: "6px",
                borderRadius: "9999px",
                backgroundColor: n <= step ? "#A67C00" : "#252535",
                transition: "width 300ms cubic-bezier(0.34,1.56,0.64,1), background-color 200ms ease",
              }}
              aria-hidden="true"
            />
          ))}
        </div>

        <span
          className="font-mono"
          style={{ fontSize: "0.7rem", color: "#3E3E58", minWidth: "36px", textAlign: "right" }}
        >
          {step}/3
        </span>
      </div>

      {/* Slide panel — keyed on step so React remounts on change */}
      <div
        key={step}
        className={slideClass}
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "1rem 1.5rem 4rem",
          overflowY: "auto",
        }}
      >
        {/* ── Step 1: Topic ── */}
        {step === 1 && (
          <div style={{ width: "100%", maxWidth: "560px", display: "flex", flexDirection: "column", gap: "2rem" }}>
            <div>
              <p
                className="font-body"
                style={{ fontSize: "0.7rem", fontWeight: 600, color: "#A67C00", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "0.875rem" }}
              >
                Step 1 — Topic
              </p>
              <h2
                className="font-display"
                style={{ fontWeight: 800, fontSize: "clamp(1.8rem, 5vw, 2.441rem)", color: "#EEEEF5", lineHeight: 1.1, letterSpacing: "-0.025em" }}
              >
                What do you want<br />to debate?
              </h2>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
              <div style={{ position: "relative" }}>
                <textarea
                  ref={topicRef}
                  className="input-field font-body"
                  placeholder="e.g. Social media does more harm than good."
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  onKeyDown={handleTopicKeyDown}
                  rows={3}
                  maxLength={400}
                  style={{ fontSize: "1.0625rem", lineHeight: 1.55, paddingRight: voiceSupported ? "3rem" : undefined }}
                  aria-label="Debate topic"
                />
                {voiceSupported && (
                  <button
                    type="button"
                    onClick={toggleVoice}
                    style={{
                      position: "absolute",
                      bottom: "0.625rem",
                      right: "0.625rem",
                      width: "32px",
                      height: "32px",
                      borderRadius: "6px",
                      border: isListening ? "1px solid #A67C00" : "1px solid #252535",
                      backgroundColor: isListening ? "#1A1400" : "transparent",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "all 150ms ease-out",
                      color: isListening ? "#A67C00" : "#3E3E58",
                    }}
                    onMouseEnter={(e) => {
                      if (!isListening) {
                        (e.currentTarget as HTMLElement).style.color = "#7878A0";
                        (e.currentTarget as HTMLElement).style.borderColor = "#383855";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isListening) {
                        (e.currentTarget as HTMLElement).style.color = "#3E3E58";
                        (e.currentTarget as HTMLElement).style.borderColor = "#252535";
                      }
                    }}
                    aria-label={isListening ? "Stop recording" : "Dictate topic"}
                    title={isListening ? "Stop recording" : "Speak your topic"}
                  >
                    {isListening ? (
                      /* Animated recording indicator */
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                        <circle cx="7" cy="7" r="5" fill="#A67C00" opacity="0.3">
                          <animate attributeName="r" values="3;5;3" dur="1.2s" repeatCount="indefinite" />
                          <animate attributeName="opacity" values="1;0.3;1" dur="1.2s" repeatCount="indefinite" />
                        </circle>
                        <circle cx="7" cy="7" r="3" fill="#A67C00" />
                      </svg>
                    ) : (
                      /* Microphone icon */
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <rect x="9" y="2" width="6" height="12" rx="3" stroke="currentColor" strokeWidth="1.8" />
                        <path d="M5 10a7 7 0 0 0 14 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                        <line x1="12" y1="19" x2="12" y2="22" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                        <line x1="9" y1="22" x2="15" y2="22" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    )}
                  </button>
                )}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                {topic.length > 0 && !canContinue ? (
                  <span className="font-body" style={{ fontSize: "0.75rem", color: "#F59E0B" }}>
                    Needs at least 5 characters.
                  </span>
                ) : (
                  <span className="font-body" style={{ fontSize: "0.75rem", color: "#3E3E58" }}>
                    ⌘ Return to continue
                  </span>
                )}
                <span className="font-mono" style={{ fontSize: "0.7rem", color: "#3E3E58" }}>
                  {topic.length}/400
                </span>
              </div>

              {/* Topic suggestion cards */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem", marginTop: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span
                    className="font-body"
                    style={{ fontSize: "0.68rem", fontWeight: 600, color: "#3E3E58", letterSpacing: "0.1em", textTransform: "uppercase" }}
                  >
                    Or pick a topic
                  </span>
                  <button
                    onClick={shuffleChips}
                    className="font-body"
                    style={{
                      background: "none",
                      border: "1px solid #1C1C2A",
                      borderRadius: "4px",
                      cursor: "pointer",
                      fontSize: "0.68rem",
                      fontWeight: 500,
                      color: "#3E3E58",
                      padding: "0.2rem 0.5rem",
                      transition: "color 150ms ease-out, border-color 150ms ease-out",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.color = "#7878A0";
                      (e.currentTarget as HTMLElement).style.borderColor = "#252535";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.color = "#3E3E58";
                      (e.currentTarget as HTMLElement).style.borderColor = "#1C1C2A";
                    }}
                    aria-label="Show different topic suggestions"
                  >
                    ↻ More
                  </button>
                </div>
                <div
                  key={chipsKey}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "0.5rem",
                  }}
                >
                  {visibleChips.map((s, i) => (
                    <button
                      key={`${chipsKey}-${i}`}
                      className="topic-card"
                      style={{ animationDelay: `${i * 50}ms` }}
                      onClick={() => selectTopic(s.topic)}
                    >
                      <span
                        className="font-body"
                        style={{
                          fontSize: "0.6rem",
                          fontWeight: 700,
                          color: "#A67C00",
                          letterSpacing: "0.1em",
                          textTransform: "uppercase",
                        }}
                      >
                        {s.category}
                      </span>
                      <span
                        className="font-body"
                        style={{
                          fontSize: "0.8rem",
                          fontWeight: 500,
                          color: "#EEEEF5",
                          lineHeight: 1.45,
                        }}
                      >
                        {s.topic}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              className="btn-primary"
              onClick={advance}
              disabled={!canContinue}
              style={{ alignSelf: "flex-start" }}
            >
              Continue
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}

        {/* ── Step 2: Stance ── */}
        {step === 2 && (
          <div style={{ width: "100%", maxWidth: "560px", display: "flex", flexDirection: "column", gap: "2rem" }}>
            <div>
              <p
                className="font-body"
                style={{ fontSize: "0.7rem", fontWeight: 600, color: "#A67C00", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "0.875rem" }}
              >
                Step 2 — Position
              </p>
              <h2
                className="font-display"
                style={{ fontWeight: 800, fontSize: "clamp(1.8rem, 5vw, 2.441rem)", color: "#EEEEF5", lineHeight: 1.1, letterSpacing: "-0.025em" }}
              >
                Which side are<br />you taking?
              </h2>
              <p
                className="font-body"
                style={{ marginTop: "0.75rem", fontSize: "0.875rem", color: "#7878A0", fontStyle: "italic", maxWidth: "44ch" }}
              >
                &ldquo;{topic.trim()}&rdquo;
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.875rem" }}>
              <button className="setup-card setup-card-for" onClick={() => handleStance("for")}>
                <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "#22C55E", letterSpacing: "0.1em", textTransform: "uppercase" }}>
                  For
                </span>
                <span
                  className="font-display"
                  style={{ fontWeight: 800, fontSize: "1.2rem", color: "#EEEEF5", lineHeight: 1.2 }}
                >
                  I&rsquo;ll argue in favor
                </span>
                <span className="font-body" style={{ fontSize: "0.8rem", color: "#7878A0", lineHeight: 1.45 }}>
                  Support the proposition with evidence and logic.
                </span>
              </button>

              <button className="setup-card setup-card-against" onClick={() => handleStance("against")}>
                <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "#EF4444", letterSpacing: "0.1em", textTransform: "uppercase" }}>
                  Against
                </span>
                <span
                  className="font-display"
                  style={{ fontWeight: 800, fontSize: "1.2rem", color: "#EEEEF5", lineHeight: 1.2 }}
                >
                  I&rsquo;ll argue against
                </span>
                <span className="font-body" style={{ fontSize: "0.8rem", color: "#7878A0", lineHeight: 1.45 }}>
                  Challenge the proposition with counterarguments.
                </span>
              </button>
            </div>
          </div>
        )}

        {/* ── Step 3: Difficulty ── */}
        {step === 3 && (
          <div style={{ width: "100%", maxWidth: "560px", display: "flex", flexDirection: "column", gap: "2rem" }}>
            <div>
              <p
                className="font-body"
                style={{ fontSize: "0.7rem", fontWeight: 600, color: "#A67C00", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "0.875rem" }}
              >
                Step 3 — Difficulty
              </p>
              <h2
                className="font-display"
                style={{ fontWeight: 800, fontSize: "clamp(1.8rem, 5vw, 2.441rem)", color: "#EEEEF5", lineHeight: 1.1, letterSpacing: "-0.025em" }}
              >
                How tough<br />should I be?
              </h2>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <button className="setup-card setup-card-beginner" onClick={() => handleDifficulty("beginner")}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "#22C55E", letterSpacing: "0.1em", textTransform: "uppercase" }}>Beginner</span>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <IntensityBars level={1} />
                    <span className="font-mono" style={{ fontSize: "0.7rem", color: "#3E3E58" }}>6 rounds</span>
                  </div>
                </div>
                <span className="font-display" style={{ fontWeight: 700, fontSize: "1.1rem", color: "#EEEEF5" }}>Gentle pushback</span>
                <span className="font-body" style={{ fontSize: "0.8rem", color: "#7878A0" }}>
                  Focus on structure. Good for building foundations.
                </span>
              </button>

              <button className="setup-card setup-card-intermediate" onClick={() => handleDifficulty("intermediate")}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "#F59E0B", letterSpacing: "0.1em", textTransform: "uppercase" }}>Intermediate</span>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <IntensityBars level={2} />
                    <span className="font-mono" style={{ fontSize: "0.7rem", color: "#3E3E58" }}>10 rounds</span>
                  </div>
                </div>
                <span className="font-display" style={{ fontWeight: 700, fontSize: "1.1rem", color: "#EEEEF5" }}>Expects evidence</span>
                <span className="font-body" style={{ fontSize: "0.8rem", color: "#7878A0" }}>
                  Calls out fallacies. Demands solid reasoning.
                </span>
              </button>

              <button className="setup-card setup-card-advanced" onClick={() => handleDifficulty("advanced")}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "#EF4444", letterSpacing: "0.1em", textTransform: "uppercase" }}>Advanced</span>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <IntensityBars level={3} />
                    <span className="font-mono" style={{ fontSize: "0.7rem", color: "#3E3E58" }}>15 rounds</span>
                  </div>
                </div>
                <span className="font-display" style={{ fontWeight: 700, fontSize: "1.1rem", color: "#EEEEF5" }}>No mercy</span>
                <span className="font-body" style={{ fontSize: "0.8rem", color: "#7878A0" }}>
                  Every weakness gets exploited. Prepare to sweat.
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TopBar({
  context,
  phase,
  round,
  onEnd,
  onNewDebate,
}: {
  context: DebateContext;
  phase: Phase;
  round: number;
  onEnd: () => void;
  onNewDebate: () => void;
}) {
  return (
    <header
      style={{
        backgroundColor: "#0D0D14",
        borderBottom: "1px solid #252535",
        height: "60px",
        padding: "0 1.75rem",
        display: "flex",
        alignItems: "center",
        gap: "0.875rem",
        flexShrink: 0,
      }}
    >
      <Link
        href="/"
        className="font-display"
        style={{
          fontWeight: 800,
          fontSize: "1.4rem",
          lineHeight: 1,
          letterSpacing: "-0.02em",
          padding: "0 0.25rem",
          flexShrink: 0,
          textDecoration: "none",
        }}
        aria-label="Go to homepage"
      >
        <span style={{ color: "#EEEEF5" }}>Debate</span>
        <span style={{ color: "#AC7E17" }}>ME</span>
      </Link>

      <div
        style={{ width: "1px", height: "20px", backgroundColor: "#252535", flexShrink: 0 }}
        aria-hidden="true"
      />

      <span
        className="font-body"
        style={{
          fontSize: "0.875rem",
          fontWeight: 500,
          color: "#EEEEF5",
          flex: 1,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
        title={context.topic}
      >
        {context.topic}
      </span>

      <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", flexShrink: 0 }}>
        <span className={`badge badge-${context.difficulty}`}>{context.difficulty}</span>

        <button
          onClick={onNewDebate}
          className="btn-primary"
          style={{ height: "34px", padding: "0 0.875rem", fontSize: "0.8rem" }}
          aria-label="Start a new debate"
        >
          New Debate
        </button>

        {phase === "debate" && (
          <span
            className="font-mono"
            style={{
              fontSize: "0.75rem",
              color: "#7878A0",
              backgroundColor: "#13131C",
              border: "1px solid #252535",
              borderRadius: "3px",
              padding: "0.125rem 0.5rem",
            }}
            aria-label={`Round ${round} of ${context.maxRounds}`}
          >
            {round}/{context.maxRounds}
          </span>
        )}

        {(phase === "debate" || phase === "evaluating") && (
          <button
            onClick={onEnd}
            className="btn-danger-ghost"
            disabled={phase === "evaluating"}
            aria-label="End debate and receive evaluation"
          >
            End Debate
          </button>
        )}
      </div>
    </header>
  );
}

function ChatMessage({ message }: { message: Message }) {
  return (
    <div
      className={`message-enter flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`font-body ${message.role === "user" ? "bubble-user" : "bubble-ai"}`}
      >
        {message.content}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="message-enter flex justify-start">
      <div
        className="typing-indicator"
        aria-label="AI is composing a response"
        role="status"
      >
        <div className="typing-dot" />
        <div className="typing-dot" />
        <div className="typing-dot" />
      </div>
    </div>
  );
}

function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  return (
    <div
      className="fade-in font-body"
      style={{
        backgroundColor: "#280808",
        border: "1px solid #3D0C0C",
        borderRadius: "6px",
        padding: "0.625rem 0.875rem",
        fontSize: "0.875rem",
        color: "#EF4444",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "0.5rem",
        maxWidth: "480px",
        width: "100%",
      }}
      role="alert"
    >
      <span>{message}</span>
      <button
        onClick={onDismiss}
        style={{
          background: "none",
          border: "none",
          color: "#EF4444",
          cursor: "pointer",
          fontSize: "1rem",
          lineHeight: 1,
          padding: "0 0.25rem",
          opacity: 0.7,
          flexShrink: 0,
        }}
        aria-label="Dismiss error"
      >
        ✕
      </button>
    </div>
  );
}

const QUICK_CLARIFICATIONS = [
  "What's the strongest counterargument I should prepare for?",
  "Help me structure my opening statement.",
  "What evidence would make this argument most compelling?",
];

function QuickReplies({ onSelect }: { onSelect: (text: string) => void }) {
  return (
    <div
      className="message-enter"
      style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", paddingLeft: "0.25rem" }}
      aria-label="Quick reply suggestions"
    >
      {QUICK_CLARIFICATIONS.map((q, i) => (
        <button
          key={i}
          onClick={() => onSelect(q)}
          className="font-body"
          style={{
            display: "inline-flex",
            alignItems: "center",
            padding: "0.4rem 0.75rem",
            background: "transparent",
            border: "1px solid #2A2010",
            borderRadius: "9999px",
            fontSize: "0.8rem",
            color: "#A67C00",
            cursor: "pointer",
            transition: "border-color 150ms ease-out, background 150ms ease-out",
            animationDelay: `${i * 60}ms`,
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.borderColor = "#A67C00";
            (e.currentTarget as HTMLElement).style.background = "#1A1400";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.borderColor = "#2A2010";
            (e.currentTarget as HTMLElement).style.background = "transparent";
          }}
        >
          {q}
        </button>
      ))}
    </div>
  );
}

function BeginDebatePrompt({ onBegin }: { onBegin: () => void }) {
  return (
    <div className="message-enter flex justify-center" style={{ padding: "0.5rem 0" }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "0.75rem",
          backgroundColor: "#1A1400",
          border: "1px solid #A67C00",
          borderRadius: "10px",
          padding: "1.25rem 1.5rem",
          maxWidth: "360px",
          textAlign: "center",
        }}
      >
        <p
          className="font-body"
          style={{ fontSize: "0.875rem", color: "#D3AF37", lineHeight: 1.55 }}
        >
          Good. The AI has what it needs. Ready to begin?
        </p>
        <button className="btn-primary" onClick={onBegin} style={{ height: "40px" }}>
          Begin Debate
        </button>
      </div>
    </div>
  );
}

function EvaluatingFooter() {
  return (
    <div
      className="input-bar"
      style={{ justifyContent: "center", gap: "0.75rem", height: "60px" }}
      role="status"
      aria-live="polite"
    >
      <IconSpinner />
      <span className="font-body" style={{ fontSize: "0.875rem", color: "#7878A0" }}>
        Reviewing your performance…
      </span>
    </div>
  );
}

function ScoreBar({ label, score }: { label: string; score: number }) {
  const pct = Math.round((score / 10) * 100);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span
          className="font-body"
          style={{
            fontSize: "0.8rem",
            fontWeight: 500,
            color: "#EEEEF5",
            textTransform: "capitalize",
          }}
        >
          {label}
        </span>
        <span className="font-mono" style={{ fontSize: "0.8rem", color: "#7878A0" }}>
          {score}/10
        </span>
      </div>
      <div className="score-bar-track">
        <div
          className="score-bar-fill"
          style={{ "--bar-width": `${pct}%` } as React.CSSProperties}
          role="meter"
          aria-valuenow={score}
          aria-valuemin={0}
          aria-valuemax={10}
          aria-label={`${label}: ${score} out of 10`}
        />
      </div>
    </div>
  );
}

function ReportCard({
  report,
  context,
  onNewDebate,
}: {
  report: DebateReport;
  context: DebateContext;
  onNewDebate: () => void;
}) {
  const { scores } = report;
  const overall = Math.round(
    (scores.clarity + scores.evidence + scores.rebuttal + scores.coherence + scores.engagement) / 5
  );
  const overallColor = overall >= 8 ? "#22C55E" : overall >= 5 ? "#F59E0B" : "#EF4444";
  const overallLabel =
    overall >= 8 ? "Strong performance." : overall >= 5 ? "Solid foundation." : "Room to grow.";

  return (
    <div className="flex flex-1 flex-col overflow-y-auto" style={{ backgroundColor: "#09090E" }}>
      <div
        style={{
          width: "100%",
          maxWidth: "640px",
          margin: "0 auto",
          padding: "2rem 1.5rem 4rem",
        }}
      >
        {/* Header */}
        <div className="fade-in mb-8 flex flex-col items-center gap-3 text-center">
          <IconTrophy />
          <div>
            <h2
              className="font-display"
              style={{
                fontWeight: 800,
                fontSize: "2rem",
                color: "#EEEEF5",
                lineHeight: 1.1,
                letterSpacing: "-0.02em",
              }}
            >
              Debate Complete
            </h2>
            <p className="font-body mt-1" style={{ fontSize: "0.875rem", color: "#7878A0" }}>
              {context.topic}
            </p>
          </div>

          {/* Overall score */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px", marginTop: "0.5rem" }}>
            <span
              className="font-display"
              style={{
                fontSize: "4rem",
                fontWeight: 800,
                color: overallColor,
                lineHeight: 1,
                letterSpacing: "-0.03em",
              }}
            >
              {overall}
            </span>
            <span
              className="font-body"
              style={{
                fontSize: "0.75rem",
                color: "#7878A0",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              {overallLabel}
            </span>
          </div>
        </div>

        {/* Score breakdown */}
        <section
          className="fade-in mb-4"
          style={{
            backgroundColor: "#13131C",
            border: "1px solid #252535",
            borderRadius: "10px",
            padding: "1.5rem",
          }}
          aria-label="Score breakdown"
        >
          <h3
            className="font-body mb-5"
            style={{
              fontSize: "0.7rem",
              fontWeight: 600,
              color: "#7878A0",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
            }}
          >
            Breakdown
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {Object.entries(scores).map(([key, val]) => (
              <ScoreBar key={key} label={key} score={val} />
            ))}
          </div>
        </section>

        {/* Strengths */}
        {report.strengths.length > 0 && (
          <section
            className="fade-in mb-4"
            style={{
              backgroundColor: "#052810",
              border: "1px solid #0A3D18",
              borderRadius: "10px",
              padding: "1.5rem",
            }}
            aria-label="Strengths"
          >
            <h3
              className="font-body mb-3"
              style={{
                fontSize: "0.7rem",
                fontWeight: 600,
                color: "#22C55E",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              What worked
            </h3>
            <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {report.strengths.map((s, i) => (
                <li
                  key={i}
                  className="font-body"
                  style={{
                    fontSize: "0.9375rem",
                    color: "#EEEEF5",
                    lineHeight: 1.55,
                    paddingLeft: "1.25rem",
                    position: "relative",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{ position: "absolute", left: 0, color: "#22C55E", top: "0.1em" }}
                  >
                    ✓
                  </span>
                  {s}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Weaknesses */}
        {report.weaknesses.length > 0 && (
          <section
            className="fade-in mb-4"
            style={{
              backgroundColor: "#261504",
              border: "1px solid #3A2006",
              borderRadius: "10px",
              padding: "1.5rem",
            }}
            aria-label="Areas for improvement"
          >
            <h3
              className="font-body mb-3"
              style={{
                fontSize: "0.7rem",
                fontWeight: 600,
                color: "#F59E0B",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              What needs work
            </h3>
            <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {report.weaknesses.map((w, i) => (
                <li
                  key={i}
                  className="font-body"
                  style={{
                    fontSize: "0.9375rem",
                    color: "#EEEEF5",
                    lineHeight: 1.55,
                    paddingLeft: "1.25rem",
                    position: "relative",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{ position: "absolute", left: 0, color: "#F59E0B", top: "0.05em" }}
                  >
                    ↗
                  </span>
                  {w}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Suggestions */}
        {report.suggestions.length > 0 && (
          <section
            className="fade-in mb-8"
            style={{
              backgroundColor: "#04141E",
              border: "1px solid #0A2535",
              borderRadius: "10px",
              padding: "1.5rem",
            }}
            aria-label="Improvement suggestions"
          >
            <h3
              className="font-body mb-3"
              style={{
                fontSize: "0.7rem",
                fontWeight: 600,
                color: "#38BDF8",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              How to improve
            </h3>
            <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {report.suggestions.map((s, i) => (
                <li
                  key={i}
                  className="font-body"
                  style={{
                    fontSize: "0.9375rem",
                    color: "#EEEEF5",
                    lineHeight: 1.55,
                    paddingLeft: "1.25rem",
                    position: "relative",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{ position: "absolute", left: 0, color: "#38BDF8", top: "0.05em" }}
                  >
                    →
                  </span>
                  {s}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Actions */}
        <div className="fade-in flex flex-col items-center gap-3">
          <button className="btn-primary btn-primary-xl" onClick={onNewDebate}>
            New Debate
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <Link
            href="/"
            className="font-body"
            style={{ fontSize: "0.8rem", color: "#7878A0", textDecoration: "none" }}
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function DebatePage() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [context, setContext] = useState<DebateContext | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [aiQCount, setAiQCount] = useState(0);
  const [report, setReport] = useState<DebateReport | null>(null);

  // Track phase and round in refs so async callbacks always see current values
  const phaseRef = useRef(phase);
  const roundRef = useRef(round);
  const contextRef = useRef(context);
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { roundRef.current = round; }, [round]);
  useEffect(() => { contextRef.current = context; }, [context]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    if (phase === "questions" || phase === "debate") {
      inputRef.current?.focus();
    }
  }, [phase]);

  function makeId() {
    return Math.random().toString(36).slice(2);
  }

  async function startSession(ctx: DebateContext) {
    setContext(ctx);
    contextRef.current = ctx;
    setPhase("questions");
    phaseRef.current = "questions";
    setIsLoading(true);
    setError(null);

    const seedContent = `I want to debate: "${ctx.topic}". I am arguing ${
      ctx.stance === "for" ? "FOR" : "AGAINST"
    } this proposition. Difficulty: ${ctx.difficulty}.`;

    const seedMsg: Message = { id: makeId(), role: "user", content: seedContent, hidden: true };
    setMessages([seedMsg]);

    try {
      const reply = await sendDebateMessage({
        phase: "questions",
        topic: ctx.topic,
        stance: ctx.stance,
        currentRound: 0,
        maxRounds: ctx.maxRounds,
        messages: [{ role: "user", content: seedContent }],
      });
      setMessages((prev) => [
        ...prev,
        { id: makeId(), role: "assistant", content: reply },
      ]);
      setAiQCount(1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not reach the debate server. Check your webhook URL."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function sendMessage(overrideText?: string) {
    const userText = (overrideText ?? input).trim();
    if (!userText || !contextRef.current || isLoading) return;

    const ctx = contextRef.current;
    if (!overrideText) setInput("");
    setError(null);

    const userMsg: Message = { id: makeId(), role: "user", content: userText };

    // Capture current messages + new user message before state updates
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setIsLoading(true);

    const payload = nextMessages.map((m) => ({ role: m.role, content: m.content }));

    try {
      if (phaseRef.current === "questions") {
        const reply = await sendDebateMessage({
          phase: "questions",
          topic: ctx.topic,
          stance: ctx.stance,
          currentRound: 0,
          maxRounds: ctx.maxRounds,
          messages: payload,
        });
        setMessages((prev) => [
          ...prev,
          { id: makeId(), role: "assistant", content: reply },
        ]);
        setAiQCount((prev) => prev + 1);

      } else if (phaseRef.current === "debate") {
        const newRound = roundRef.current + 1;
        const reply = await sendDebateMessage({
          phase: "debate",
          topic: ctx.topic,
          stance: ctx.stance,
          currentRound: newRound,
          maxRounds: ctx.maxRounds,
          messages: payload,
        });

        setRound(newRound);
        roundRef.current = newRound;

        setMessages((prev) => [
          ...prev,
          { id: makeId(), role: "assistant", content: reply },
        ]);

        // Auto-evaluate when max rounds reached
        if (newRound >= ctx.maxRounds) {
          const finalPayload = [
            ...payload,
            { role: "assistant" as const, content: reply },
          ];
          // Run evaluation without waiting (setIsLoading handled inside)
          runEvaluation(finalPayload, ctx);
          return; // skip the finally setIsLoading(false) — runEvaluation owns it
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setIsLoading(false);
    }
  }

  function beginDebate() {
    setPhase("debate");
    phaseRef.current = "debate";
    setRound(0);
    roundRef.current = 0;
  }

  async function runEvaluation(
    msgs: Array<{ role: "user" | "assistant"; content: string }>,
    ctx: DebateContext
  ) {
    setPhase("evaluating");
    phaseRef.current = "evaluating";
    setIsLoading(false); // input area is replaced, so we can clear loading
    try {
      const result = await evaluateDebate({
        topic: ctx.topic,
        stance: ctx.stance,
        messages: msgs,
      });

      const overall = Math.round(
        (result.scores.clarity +
          result.scores.evidence +
          result.scores.rebuttal +
          result.scores.coherence +
          result.scores.engagement) /
          5
      );

      saveDebateSession({
        topic: ctx.topic,
        stance: ctx.stance,
        difficulty: ctx.difficulty,
        overall_score: overall,
        scores: result.scores,
        strengths: result.strengths,
        weaknesses: result.weaknesses,
        suggestions: result.suggestions,
        message_count: msgs.length,
      });

      setReport(result);
      setPhase("report");
      phaseRef.current = "report";
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Evaluation failed. Hit End Debate again to retry."
      );
      setPhase("debate");
      phaseRef.current = "debate";
    }
  }

  async function endDebate() {
    if (!contextRef.current) return;
    const ctx = contextRef.current;
    const msgs = messages.map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
    await runEvaluation(msgs, ctx);
  }

  function resetDebate() {
    setPhase("setup");
    phaseRef.current = "setup";
    setContext(null);
    contextRef.current = null;
    setMessages([]);
    setInput("");
    setError(null);
    setRound(0);
    roundRef.current = 0;
    setAiQCount(0);
    setReport(null);
    setIsLoading(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function handleInputChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value);
    // Auto-resize
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
  }

  // ── Report ─────────────────────────────────────────────────────────────
  if (phase === "report" && report && context) {
    return (
      <div style={{ height: "100dvh", display: "flex", flexDirection: "column", backgroundColor: "#09090E" }}>
        <header
          style={{
            backgroundColor: "#0D0D14",
            borderBottom: "1px solid #252535",
            height: "56px",
            padding: "0 1.5rem",
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            flexShrink: 0,
          }}
        >
          <span
            className="font-display"
            style={{ fontWeight: 800, fontSize: "1.1rem", lineHeight: 1, letterSpacing: "-0.02em" }}
          >
            <span style={{ color: "#EEEEF5" }}>Debate</span>
            <span style={{ color: "#AC7E17" }}>ME</span>
          </span>
          <div style={{ width: "1px", height: "20px", backgroundColor: "#252535" }} aria-hidden="true" />
          <span className="font-body" style={{ fontSize: "0.8rem", color: "#7878A0" }}>
            Session Report
          </span>
        </header>
        <ReportCard report={report} context={context} onNewDebate={resetDebate} />
      </div>
    );
  }

  // ── Setup ──────────────────────────────────────────────────────────────
  if (phase === "setup") {
    return (
      <div style={{ height: "100dvh", display: "flex", flexDirection: "column", backgroundColor: "#09090E", position: "relative", overflow: "hidden" }}>
        <GeometricBackground />
        <SetupForm onStart={startSession} />
      </div>
    );
  }

  // ── Chat (questions / debate / evaluating) ─────────────────────────────
  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", backgroundColor: "#09090E" }}>
      {context && (
        <TopBar
          context={context}
          phase={phase}
          round={round}
          onEnd={endDebate}
          onNewDebate={resetDebate}
        />
      )}

      {/* Clarifying questions context strip */}
      {phase === "questions" && (
        <div
          style={{
            borderBottom: "1px solid #1A1A26",
            padding: "0.625rem 1.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
            <span
              className="font-body"
              style={{
                fontSize: "0.7rem",
                fontWeight: 600,
                color: "#A67C00",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              Before we begin
            </span>
            <span
              className="font-body"
              style={{ fontSize: "0.8rem", color: "#3E3E58" }}
            >
              Answer a few questions so the AI knows your position — or skip to start immediately.
            </span>
          </div>
        </div>
      )}

      {/* Messages */}
      <div
        style={{ flex: 1, overflowY: "auto", padding: "1.5rem 1rem" }}
        role="log"
        aria-live="polite"
        aria-label="Debate conversation"
      >
        <div
          style={{
            maxWidth: "680px",
            margin: "0 auto",
            display: "flex",
            flexDirection: "column",
            gap: "0.875rem",
          }}
        >
          {messages.filter((m) => !m.hidden).map((msg) => (
            <ChatMessage key={msg.id} message={msg} />
          ))}

          {isLoading && <TypingIndicator />}

          {error && (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <ErrorBanner message={error} onDismiss={() => setError(null)} />
            </div>
          )}

          {phase === "questions" && aiQCount >= 3 && !isLoading && (
            <BeginDebatePrompt onBegin={beginDebate} />
          )}

          <div ref={messagesEndRef} aria-hidden="true" />
        </div>
      </div>

      {/* Skip nudge — shown during questions phase */}
      {phase === "questions" && !isLoading && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            padding: "0.5rem 1rem",
            backgroundColor: "#09090E",
          }}
        >
          <button
            onClick={beginDebate}
            className="font-body"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: "0.75rem",
              color: "#7878A0",
              padding: 0,
              fontFamily: "var(--font-body)",
              transition: "color 150ms",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "#EEEEF5")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "#7878A0")}
          >
            Skip questions
          </button>
          <span className="font-body" style={{ fontSize: "0.75rem", color: "#252535" }}>·</span>
          <span className="font-body" style={{ fontSize: "0.75rem", color: "#252535", fontStyle: "italic" }}>
            optional, but recommended
          </span>
        </div>
      )}

      {/* Input bar or evaluating footer */}
      {phase === "evaluating" ? (
        <EvaluatingFooter />
      ) : (
        <div className="input-bar">
          <div
            style={{
              maxWidth: "680px",
              margin: "0 auto",
              display: "flex",
              gap: "0.5rem",
              width: "100%",
              alignItems: "flex-end",
            }}
          >
            <textarea
              ref={inputRef}
              className="input-chat font-body"
              placeholder={
                phase === "questions" ? "Answer the question…" : "Make your argument…"
              }
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={isLoading}
              aria-label="Your message"
            />
            <button
              className={`send-btn${input.trim() && !isLoading ? " send-btn-ready" : ""}`}
              onClick={() => sendMessage()}
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
            >
              <IconSend />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
