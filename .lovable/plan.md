

## Plan — Output Quality & Trust improvements

### 1. AI system prompt update (`supabase/functions/stress-test/index.ts`)

- Append the **Case Citation Rule** and **Confidence Levels** instructions to `SYSTEM_PROMPT`.
- Add a `confidence` field (enum: `HIGH | MEDIUM | LOW`) to the `supportingArguments` and `counterArguments` items in `ANALYSIS_TOOL`, and add it to each item's `required` array.

### 2. Type + UI badge (`src/types/analysis.ts`, `src/components/AnalysisReport.tsx`)

- Add `confidence?: "HIGH" | "MEDIUM" | "LOW"` to argument items in `TaxAnalysis`.
- In `ArgumentCard`, render a second small badge next to the existing strength badge:
  - `HIGH` → green (`text-sage border-sage/30`)
  - `MEDIUM` → amber (new `text-amber-600 border-amber-500/40`)
  - `LOW` → muted grey (`text-muted-foreground border-border`)
- Same monospace pill styling as the strength badge. Hidden if field missing (back-compat for old saved analyses).

### 3. Professional Review banner + feedback form

**New DB table** (migration):
```text
analysis_feedback
- id uuid pk
- analysis_id uuid (nullable; FK-style ref to saved_analyses.id, no hard FK)
- user_id uuid (auth.uid())
- section text  (risk_assessment | arguments_for | arguments_against |
                 analogous_cases | next_steps | other)
- feedback text
- created_at timestamptz default now()
RLS:
- INSERT: authenticated, with_check user_id = auth.uid()
- SELECT: admins only (has_role(auth.uid(),'admin'))
```

**New component** `src/components/ProfessionalReviewBanner.tsx`:
- Permanent box, amber left border (`border-l-4 border-l-amber-500`), card bg, no dismiss.
- Heading "PROFESSIONAL REVIEW REQUIRED" (mono, uppercase, tracked) + paragraph copy exactly as specified.
- Below: small text link "Flag an issue with this analysis →".
- Click expands an inline form (no modal):
  - Section dropdown (shadcn `Select`) with the 6 options.
  - Textarea with placeholder "Describe the issue briefly...".
  - Submit button (disabled until both filled).
- On submit → insert into `analysis_feedback` with `analysisId` prop, show "Thank you — this helps us improve." for 3s, collapse back to link, reset form.
- `no-print` class so it doesn't print.

**Wire-up** in `AnalysisReport.tsx`:
- Render `<ProfessionalReviewBanner analysisId={analysisId} />` as the last child of the root `<div>` (above `Results.tsx`'s `<AppFooter />`).
- No other changes to the result screen.

### Notes

- Older saved analyses without `confidence` still render correctly (badge simply omitted).
- Amber accent is intentionally distinct from indigo primary — uses Tailwind `amber-500/600` directly (one-off caution colour, not part of the design tokens).
- Feedback table works whether the user is on a fresh `/results` view (analysis_id may be null briefly until autosave finishes) or `/history/:id` (id always present).

