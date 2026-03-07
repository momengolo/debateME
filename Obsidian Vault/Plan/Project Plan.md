DebateME - this is a debate tool for academics, the the premises to create a app or web application that will be able to let students debate with other students or they can do it just with AI right now we are only gonna do the AI because those with students part is gonna be harder than just a normal part with AI.

## Tech Stack
- **Framework**: Next.jsnpm 
- **Styling**: TailwindCSS
- **Language**: TypeScript
- **Hosting**: Hostinger
- **CMS**: None
- **Linting**: ESLint, JSHint

## What 

TABLE OF CONTENT: 

Claude prompt:


  I want to build an AI debate agent called "Debate Me" with the following functionality:

  1. **Core Concept**: The user provides a debate topic, and the AI debates them. At the end, the AI evaluates the user's performance and provides structured feedback.

  2. **User Flow**:
     - User enters a topic they want to debate
     - AI asks 2-3 clarifying questions to understand the user's stance
     - AI engages in a structured debate, presenting counterarguments
     - After a set number of rounds (or when user ends), AI provides:
       - A rating/score (1-10)
       - What the user did well
       - What was weak or could improve
       - Specific suggestions for future debates

  3. **Technical Requirements**:
     - Use React/Next.js for the frontend
     - Integrate with an LLM API (Anthropic/OpenAI) for the AI debate partner
     - Build a feedback/evaluation system that analyzes the debate transcript
     - Store debate history (optional, for users to review past debates)

  4. **Key Features**:
     - Topic input with validation
     - Clear debate format with rounds
     - Real-time chat interface
     - Post-debate evaluation dashboard
     - Ability to choose debate stance (pro or con)

  5. **Design**: Modern, clean interface that feels engaging and professional. Should feel like a serious debate environment but also approachable.




n8n Webhook Integration Guide — debateME

  What changed in the code

  ┌───────────────────────────────────────────────────────┬──────────────────────────────────────────────────────┐
  │                        Before                         │                        After                         │
  ├───────────────────────────────────────────────────────┼──────────────────────────────────────────────────────┤
  │ app/api/debate/route.ts (Next.js server route)        │ Deleted                                              │
  ├───────────────────────────────────────────────────────┼──────────────────────────────────────────────────────┤
  │ lib/api.ts called OpenRouter directly with an API key │ Calls your n8n webhook URLs (no secrets in frontend) │
  ├───────────────────────────────────────────────────────┼──────────────────────────────────────────────────────┤
  │ ANTHROPIC_API_KEY env var                             │ Two webhook URL env vars                             │
  └───────────────────────────────────────────────────────┴──────────────────────────────────────────────────────┘

  ---
  Step 1 — Install n8n

  Option A: Cloud (easiest for students)
  Sign up at https://n8n.io — free tier available. You get a hosted instance immediately.

  Option B: Self-hosted (free, local)
  npx n8n
  Opens at http://localhost:5678.

  ---
  Step 2 — Build the Debate Workflow

  In n8n, create a new workflow called "Debate Chat":

  1. Add node: Webhook
    - HTTP Method: POST
    - Path: leave as auto-generated (copy the URL — you'll need it)
    - Response Mode: Using Respond to Webhook Node
  2. Add node: AI Agent (or OpenAI / Anthropic node)
    - Connect it after the Webhook node
    - Model: claude-3.5-sonnet or gpt-4o
    - In the System Message field, paste this expression:
    {{ $json.body.phase === 'questions'
    ? 'You are an AI debate partner. Topic: ' + $json.body.topic + '. The user chose stance: ' + $json.body.stance + '. Ask 1 brief clarifying question at a time (max 3 total) to understand their position. After 3 questions, say you are ready to begin.'
    : 'You are an AI debate partner. Topic: ' + $json.body.topic + '. Take the OPPOSITE stance of: ' + $json.body.stance + '. Round: ' + $json.body.currentRound + ' of ' + $json.body.maxRounds + '. Give a focused 2-4 sentence counterargument.'
  }}
    - In Messages, use an expression to pass the conversation history:
    {{ $json.body.messages }}
  3. Add node: Respond to Webhook
    - Response Body (JSON):
    { "content": "{{ $json.text }}" }
  4. Activate the workflow (toggle at top right).
  5. Copy the Production webhook URL — looks like:
  https://your-instance.app.n8n.cloud/webhook/abc123-...

  ---
  Step 3 — Build the Evaluate Workflow

  Create a second workflow called "Debate Evaluate":

  6. Webhook node — same settings, copy its URL separately.
  7. AI node — System Message:
  You are an expert debate coach. Evaluate the user's debate performance strictly as JSON.
  8. User Message expression:
  Topic: {{ $json.body.topic }}
  User stance: {{ $json.body.stance }}

  Full conversation:
  {{ $json.body.messages.map(m => m.role + ': ' + m.content).join('\n\n') }}

  Return ONLY this JSON structure (no other text):
  {
    "scores": { "clarity": 1-10, "evidence": 1-10, "rebuttal": 1-10, "coherence": 1-10, "engagement": 1-10 },
    "strengths": ["...", "...", "..."],
    "weaknesses": ["...", "...", "..."],
    "suggestions": ["...", "...", "..."]
  }
  9. Code node (to parse the JSON string from AI):
  const raw = $input.first().json.text;
  const match = raw.match(/\{[\s\S]*\}/);
  const parsed = JSON.parse(match[0]);
  return [{ json: parsed }];
  10. Respond to Webhook node — Response Body:
  {{ $json }}
  11. (This passes the parsed object directly.)
  12. Activate the workflow and copy its Production webhook URL.

  ---
  Step 4 — Configure the App

  In the project root, copy the example env file:
  cp .env.local.example .env.local

  Edit .env.local with your two webhook URLs:
  NEXT_PUBLIC_N8N_DEBATE_WEBHOOK=https://your-instance.app.n8n.cloud/webhook/abc-debate-uuid
  NEXT_PUBLIC_N8N_EVALUATE_WEBHOOK=https://your-instance.app.n8n.cloud/webhook/xyz-evaluate-uuid

  Start the app:
  npm run dev

  ---
  Step 5 — Safety Checklist for Student Use

  ┌──────────────────────────────────────┬───────────────────────────────────────────────────────────────────────────────┐
  │                 Risk                 │                                      Fix                                      │
  ├──────────────────────────────────────┼───────────────────────────────────────────────────────────────────────────────┤
  │ Webhook URL leaks via GitHub         │ .env.local is in .gitignore — confirmed                                       │
  ├──────────────────────────────────────┼───────────────────────────────────────────────────────────────────────────────┤
  │ Anyone who finds the URL can spam it │ In n8n: add a Rate Limit node after Webhook (e.g. 10 req/min per IP)          │
  ├──────────────────────────────────────┼───────────────────────────────────────────────────────────────────────────────┤
  │ Prompt injection from user input     │ n8n AI node treats messages array as data, not instructions — safe by default │
  ├──────────────────────────────────────┼───────────────────────────────────────────────────────────────────────────────┤
  │ API key exposed                      │ API key lives only in n8n's credential store — never touches your frontend    │
  ├──────────────────────────────────────┼───────────────────────────────────────────────────────────────────────────────┤
  │ Students share webhook URL           │ Rotate the URL in n8n (delete & recreate webhook) — takes 30 seconds          │
  └──────────────────────────────────────┴───────────────────────────────────────────────────────────────────────────────┘

  ---
  How it works end-to-end

  Browser → POST n8n Webhook URL
                ↓
           n8n Workflow
                ↓
           AI node (Claude/OpenAI) — API key stored safely in n8n
                ↓
           Respond to Webhook → { content: "..." }
                ↓
  Browser receives response

  Your API key never leaves n8n. The frontend only knows the webhook URL, which can be rotated any time.