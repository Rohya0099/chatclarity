# NEXUS AI Architecture

Phase 11 creates a safe AI foundation for NEXUS without connecting any real model provider or backend.

```mermaid
flowchart TD
  A["NexusLocalState in browser"] --> B["Data Boundary: buildSafeAIContext"]
  B --> C["Allowlisted AIContext"]
  C --> D["Agent Orchestrator"]
  D --> E["Mock Rule-Based Agents"]
  E --> F["Validate Output"]
  F --> G["Safety Filter"]
  G --> H["Simple Mode Simplifier"]
  H --> I["Local UI Panels"]
  H --> J["Optional Local aiInsights Storage"]
```

## Data Boundary

`lib/ai/data-boundary.ts` converts full app state into `AIContext`. The orchestrator and agents never receive raw state.

Allowed context:

- persona and mode
- display name and life focus when available
- day score, XP, and streak
- active task summaries
- active habit summaries
- active goal summaries
- last seven daily history summaries
- weekly focus when available
- latest review summary without long raw text
- life-area scores

Excluded context:

- full backup JSON
- raw localStorage
- imported backup file content
- unknown fields
- long private notes
- secrets, tokens, and credentials

`redactSensitiveText(text)` removes obvious emails, phone numbers, long numbers, token-like strings, angle brackets, and control characters.

## Schemas

Core types live in `lib/ai/types/ai-types.ts`.

`AgentInput` contains:

- `actionType`
- safe `AIContext`
- optional short user input for local decision support

`AgentOutput` contains:

- `id`
- `type`
- `title`
- `message`
- `recommendations`
- `confidence`
- `safetyStatus`
- `createdAt`
- `sourceAgent`

## Mock Agent List

- `morning-brief-agent`: chooses top local priorities from active tasks, goals, and habits.
- `daily-coach-agent`: gives short score-based guidance.
- `goal-gap-agent`: finds active goals with no linked tasks.
- `habit-coach-agent`: detects incomplete habits and suggests small fixes.
- `weekly-debrief-agent`: summarizes seven-day local history.
- `life-score-agent`: explains life-area score signals from local metrics.
- `decision-support-agent`: turns a user-entered decision question into local pros, cons, and a cautious recommendation.

All agents are deterministic, local, and rule-based. They make no network calls.

## Orchestrator

`runAIAgent(actionType, state, optionalInput?)`:

1. Builds safe context.
2. Routes to one mock agent.
3. Validates shape and confidence.
4. Runs the safety filter.
5. Simplifies output for Simple Mode.
6. Returns an `AgentOutput`.

`runDailyAISet(state)` runs the morning brief, daily coach, goal-gap, and habit coach agents.

## Safety Filter

`lib/ai/safety/ai-safety.ts` blocks crisis/self-harm language, guaranteed medical or financial claims, manipulative relationship advice, illegal actions, and self-harm encouragement.

Blocked output is replaced with:

`NEXUS cannot handle crisis support. Please contact trusted people or emergency support in your area.`

The system does not provide crisis counseling.

## Local Storage

AI insights live inside the existing `nexus_local_state` key as `aiInsights`. `localAIEnabled` defaults to `false`.

Blocked insights are not stored. Decision support text is not stored unless a future explicit save flow is designed.

## Future Real AI Plan

Before any real AI integration:

1. Keep `buildSafeAIContext` as the only outbound data source.
2. Add explicit user consent before anything leaves the browser.
3. Show exactly what categories of data will be sent.
4. Never send raw backups, raw localStorage, unknown fields, secrets, tokens, credentials, or long private notes.
5. Add provider isolation, request logging controls, deletion controls, and tests that fail on accidental raw-state transmission.

## Phase 12 Provider Preparation

```mermaid
flowchart TD
  A["User opens AI Lab or settings"] --> B["Consent settings"]
  B --> C["Category allowlist"]
  C --> D["Consent-filtered context"]
  D --> E["Outbound preview"]
  E --> F{"User approves?"}
  F -- "No" --> G["Cancel, no provider run"]
  F -- "Yes" --> H["Approved AI runner"]
  H --> I["Rate and cost guard"]
  I --> J["Provider router"]
  J --> K["Mock local provider"]
  J --> L["Fake provider test"]
  K --> M["Safety filter"]
  L --> M
  M --> N["Metadata-only audit log"]
  M --> O["UI response"]
```

### Consent Flow

`aiConsent` lives in local state and defaults to disabled:

- `realAIEnabled: false`
- `providerMode: "mock"`
- all context categories set to `false`

Fake-provider tests require `realAIEnabled` and user approval from the preview flow. Local mock AI can still run through the local preview controls.

### Outbound Preview Flow

`buildConsentFilteredAIContext(state, consent)` starts from `buildSafeAIContext(state)` and removes every category the user did not allow. If no categories are selected, only persona, mode, and day score remain.

`AIOutboundPreview` displays category names, readable context summaries, redaction status, and rough token estimates. Approval is per request; nothing auto-sends.

### Provider Adapter Architecture

Provider files live under `lib/ai/providers`:

- `ai-provider-types.ts`
- `mock-local-provider.ts`
- `fake-provider.ts`
- `provider-router.ts`

`mock-local-provider` wraps the existing rule-based agents. `fake-provider` returns deterministic local responses after a small simulated delay. It performs no network call.

### Rate Limiting Flow

`lib/ai/limits/ai-limits.ts` tracks local counters in `aiUsage`:

- 5 fake-provider requests per day
- 3 fake-provider decision-support requests per day
- 1 fake-provider weekly debrief per week

When a limit is reached, the user receives a safe local message and mock local AI remains available.

### Audit Logging Flow

`lib/ai/audit/ai-request-audit.ts` stores metadata only in `aiRequestLogs`:

- request id
- action type
- provider
- context category names
- token estimate
- simulated cost
- status
- timestamp

It never logs full context or raw state.

### Future Provider Checklist

Before adding a real provider:

1. Keep the consent-filtered context as the only outbound payload.
2. Keep per-request preview and approval.
3. Add provider credentials only outside client bundles.
4. Add server-side secret handling only after a backend security review.
5. Add provider-specific retention controls and user-facing disclosure.
6. Expand tests to fail if raw state, backups, localStorage, secrets, tokens, credentials, or disabled categories are included in a request.
