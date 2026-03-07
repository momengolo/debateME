export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface DebateReport {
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
}

interface DebatePayload {
  phase: "questions" | "debate";
  topic: string;
  stance: string;
  currentRound: number;
  maxRounds: number;
  messages: Message[];
}

interface EvaluatePayload {
  topic: string;
  stance: string;
  messages: Message[];
}

export async function sendDebateMessage(payload: DebatePayload): Promise<string> {
  const url = process.env.NEXT_PUBLIC_N8N_DEBATE_WEBHOOK;
  if (!url) {
    throw new Error(
      "Debate webhook URL is not configured. Add NEXT_PUBLIC_N8N_DEBATE_WEBHOOK to .env.local."
    );
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`Debate request failed (${res.status}). Check your n8n webhook.`);
  }

  const data = await res.json();
  if (typeof data.content !== "string") {
    throw new Error("Unexpected response from debate webhook. Expected { content: string }.");
  }

  return data.content;
}

export async function evaluateDebate(payload: EvaluatePayload): Promise<DebateReport> {
  const url = process.env.NEXT_PUBLIC_N8N_EVALUATE_WEBHOOK;
  if (!url) {
    throw new Error(
      "Evaluate webhook URL is not configured. Add NEXT_PUBLIC_N8N_EVALUATE_WEBHOOK to .env.local."
    );
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`Evaluation request failed (${res.status}). Check your n8n webhook.`);
  }

  return res.json() as Promise<DebateReport>;
}
