# NEXUS Local MVP Release Notes

## Completed Features

- Local onboarding and profile setup
- Dashboard with Life Score, mission, Focus Engine, AI Coaching, burnout check, plan execution, and future preview
- Tasks, habits, goals, reviews, planning, analytics, archive, and backup/import
- NEXUS Life Score and history
- Priority Engine
- Future Self Simulator
- Decision Engine and Action Plan Generator
- Review-to-plan feedback loop
- Local AI architecture, fake provider, consent system, outbound preview, audit logs, and rate limits
- Consent-gated real provider bridge
- AI chat, AI lab, proactive coaching, and burnout predictor
- Demo subscription system with Free and Pro tiers
- Public landing, pricing, privacy, and terms pages

## Local-Only Behavior

- User data is stored in browser localStorage.
- Backups are exported manually by the user.
- Subscription state is simulated locally.
- Most AI logic remains local, deterministic, or mock/fake provider based.

## Simulated Behavior

- Pro subscription upgrade is a demo toggle.
- Payments are not connected.
- No user accounts exist.
- No cloud sync exists.

## Not Live Yet

- Supabase or any backend database
- Real payment gateway
- Production billing webhooks
- Account authentication
- Cloud backup or multi-device sync
- Legal-reviewed privacy policy and terms

## Roadmap

1. Public deployment hardening
2. Payment provider abstraction and webhook verification
3. Account and cloud sync architecture
4. Production AI observability and stricter consent records
5. Mobile UX pass and accessibility audit
