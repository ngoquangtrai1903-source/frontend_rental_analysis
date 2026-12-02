---
trigger: always_on
---

# Production Standards — RentIQ Da Nang

1. **Bilingual Parity (`vi` / `en`)**: All user-facing labels, chart tooltips, error messages, and map controls must support both Vietnamese (`vi`) and English (`en`) consistently.
2. **API & Supabase Safety**:
   - Never expose `service_role` or private tokens in client code or `NEXT_PUBLIC_*` variables.
   - API routes under `app/api/` must validate query parameters and always return structured JSON errors (`{ error, message }`) with appropriate HTTP status codes.
   - Query `gold.rental_room` through `lib/goldQueryService.ts` and ensure RLS/Data API schemas remain intact.
3. **UI & GIS Performance**:
   - Keep heavy map components (`RentalMapbox`) and chart components memoized (`useMemo`, `useCallback`) and bounded to viewport/filtered subsets.
   - Maintain responsive layouts and accessible controls (`aria-label`, keyboard support, clear loading/error/empty states).
4. **Verification Before Completion**:
   - After code changes, run `npm run check` (`npm run lint && npm run typecheck && npm test`) and verify no regressions.
