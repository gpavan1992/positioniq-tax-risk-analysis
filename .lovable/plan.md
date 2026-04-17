

# Fix Auth Page — Unified Dark Design with Logo

## Problems
1. **Missing logo** — Left column only has a small text wordmark, no two-triangle SVG icon
2. **Visual inconsistency** — Left column uses theme CSS variables while right column uses hardcoded dark hex colors, creating a disjointed feel
3. **No cohesion** — The two halves look like separate apps

## Fix
Make the entire auth page feel like one cohesive dark screen. Both columns use the same dark visual language — the left side gets a slightly lighter card-like surface to frame the form, while the right stays deep dark. The logo with the two-triangle icon appears prominently on the left.

### Changes to `src/pages/Auth.tsx`

**Left Column:**
- Add the two-triangle SVG logo (same as `AppShell.tsx` header) above the wordmark, at a larger size
- Display "Position**IQ**" in serif font with the "Tax Risk Analysis" tagline beneath — matching the header branding exactly
- Keep form background as the app's dark `bg-background`, but ensure inputs use consistent dark styling with `border-[#2A2A2E]` borders

**Right Column:**
- Change from hardcoded `#0D0D0D` to `bg-[#0A0A0A]` — slightly deeper than left, creating subtle depth without feeling like a different app
- Keep all existing content (headline, stats, testimonials) exactly as is

**Overall:**
- The outer wrapper stays dark — no light backgrounds anywhere
- Both columns share the same font system (Cormorant Garamond headings, JetBrains Mono labels)
- Inputs styled with dark backgrounds, thin borders matching `#2A2A2E`, gold focus rings

### Files Changed
- **Modified**: `src/pages/Auth.tsx` — add SVG logo + tagline, unify dark styling across both columns

