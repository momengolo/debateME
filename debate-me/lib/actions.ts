"use server";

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

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = "openai/gpt-4o-mini";

function buildSystemPrompt(phase: "questions" | "debate", topic: string, stance: string, currentRound: number, maxRounds: number): string {
  if (phase === "questions") {
    return `You are a friendly debate coach helping a student prepare for a debate.

TOPIC: ${topic}
STANCE: ${stance}

Your job is to ask the student exactly 3 clarifying questions, ONE at a time. Look at the conversation history to know where you are:
- If this is the start (no prior messages): Greet them briefly and ask Question 1 only.
- If 1 AI question has been asked and answered: Ask Question 2 only.
- If 2 AI questions have been asked and answered: Ask Question 3 only.
- If all 3 questions have been asked and answered: Say something short and encouraging, then say you're ready to start the debate whenever they are. Nothing else.

The 3 questions (in order):
1. How do they define the key terms in their stance?
2. What evidence or examples do they plan to use?
3. What's the strongest counter-argument, and how will they respond to it?

Rules — follow these strictly:
- ONE question per message. No lists, no bullet points, no bold text.
- Keep it short and conversational — 1 to 3 sentences max.
- Do NOT launch into debate arguments. Do NOT give your own opinion. Just ask the question.`;
  }

  return `You are a debate opponent in a structured debate.

TOPIC: ${topic}
STANCE: ${stance}
ROUND: ${currentRound} of ${maxRounds}

Rules:
- Keep your response SHORT — 3 to 5 sentences maximum.
- Directly address the student's last point first, then make one clear counter-argument.
- No bullet points, no numbered lists, no bold text. Write in plain prose.
- Be assertive but concise. Do not pad your response.`;
}

function buildEvaluationPrompt(topic: string, stance: string, messages: Message[]): string {
  const conversation = messages.map(m => `${m.role === "user" ? "Student" : "AI"}: ${m.content}`).join("\n\n");

  return `Evaluate the student's debate performance.

TOPIC: ${topic}
STANCE: ${stance}

CONVERSATION:
${conversation}

Provide a JSON response with exactly this structure:
{
  "scores": {
    "clarity": <0-10>,
    "evidence": <0-10>,
    "rebuttal": <0-10>,
    "coherence": <0-10>,
    "engagement": <0-10>
  },
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "weaknesses": ["weakness 1", "weakness 2", "weakness 3"],
  "suggestions": ["suggestion 1", "suggestion 2", "suggestion 3"]
}

Only respond with valid JSON, no other text.`;
}

async function callOpenRouter(systemPrompt: string, userMessage: string): Promise<string> {
  if (!OPENROUTER_API_KEY) {
    throw new Error(
      "OpenRouter API key is not configured. Add OPENROUTER_API_KEY to .env.local."
    );
  }

  const res = await fetch(OPENROUTER_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
      "HTTP-Referer": "https://debate-me.vercel.app",
      "X-Title": "debateME",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
    }),
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`OpenRouter request failed (${res.status}): ${error}`);
  }

  const data = await res.json();
  if (!data.choices?.[0]?.message?.content) {
    throw new Error("Unexpected response from OpenRouter.");
  }

  return data.choices[0].message.content;
}

export async function sendDebateMessage(payload: DebatePayload): Promise<string> {
  const systemPrompt = buildSystemPrompt(
    payload.phase,
    payload.topic,
    payload.stance,
    payload.currentRound,
    payload.maxRounds
  );

  const conversation = payload.messages
    .map(m => `${m.role === "user" ? "Student" : "AI"}: ${m.content}`)
    .join("\n\n");

  const userMessage = payload.messages.length > 0
    ? `${conversation}\n\nStudent: ${payload.messages[payload.messages.length - 1].content}`
    : "I'm ready to start. Please begin.";

  return callOpenRouter(systemPrompt, userMessage);
}

export async function evaluateDebate(payload: EvaluatePayload): Promise<DebateReport> {
  const systemPrompt = "You are a debate evaluator. Respond with only valid JSON.";
  const userMessage = buildEvaluationPrompt(payload.topic, payload.stance, payload.messages);

  const result = await callOpenRouter(systemPrompt, userMessage);

  try {
    const parsed = JSON.parse(result);
    return parsed as DebateReport;
  } catch {
    throw new Error("Failed to parse evaluation response as JSON.");
  }
}
