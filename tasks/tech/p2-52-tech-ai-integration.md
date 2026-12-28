## 52. AI integration (`ai-integration`)

HLD: `documentation/techDesign/ai-integration/hld.md`. **Has an HLD: its LLD must be written and approved before implementation starts.** Project-wide foundation for AI features: Claude via `@anthropic-ai/sdk` in one `apps/api/src/ai/` module, structured output only (no tools), user input treated as data never instructions, opt-in consent with a Settings toggle, a strictly enforced per-user allowance, and metadata-only usage logging. First consumer: § 53.

**Blocked by:** § 34
The allowance and consent are per user. The pricing research below is not blocked and can start now.

- [ ] **First: research AI pricing.** Per-model token prices, what one task-drafting call costs (typical and worst-case input, `max_tokens` output, with and without prompt caching), the Console's spend limits, and what an allowance per user per period would cost at expected usage. Leaning towards a low-cost model, since task drafting is a fairly simple extraction job; the research should confirm it's enough. Write the findings into the AI integration doc
- [ ] Decide the allowance period (daily, monthly or rolling) and size, from the pricing research
- [ ] Decide the app's single model, from the pricing research and the first feature's evaluation set (starting with the low-cost candidate)
- [ ] Check the Anthropic organisation's data retention settings, and whether the consent notice should mention them
- [ ] Write the LLD, `documentation/techDesign/ai-integration/lld.md` (API signatures, data objects, DB table structures, UI components), using the decisions above, and get it approved. Implementation starts only after approval
- [ ] Add `@anthropic-ai/sdk` to `apps/api`; write a decision record for the provider (`AGENTS.md` § Decision Records)
- [ ] `src/ai/client.ts`, `allowance.ts`, `inputHygiene.ts`
- [ ] DB migration: `users.ai_enabled`, `users.ai_consented_at`, table `ai_usage_events`
- [ ] `routes/ai.ts`: `GET /api/ai/status`, `PATCH /api/ai/settings`; documented in `openapi.yaml`
- [ ] Real-DB tests for allowance: concurrent reservations never exceed the limit, refunds on provider error, period boundaries
- [ ] Web: `aiService.ts`, `useAiStatus`, `AllowanceIndicator`, `AiConsentNotice`, with Storybook stories
- [ ] "Use AI" toggle in Settings. Needs a Settings page (§ 23 and § 44 are deferred); build a minimal one if neither exists yet
- [ ] Set a monthly spend limit in the Anthropic Console before any deployment (§ 38)
