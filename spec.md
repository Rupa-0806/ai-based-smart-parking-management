# Specification

## Summary
**Goal:** Build an AI-based smart parking management web app (SmartPark AI) with real-time availability, reservations, dynamic pricing, and a simulated AI camera admin panel — all with a dark smart-city visual theme.

**Planned changes:**
- Backend actor with stable state for parking lots, slots (available/occupied/reserved), reservations, and dynamic pricing config (base price, demand multiplier)
- Backend functions: query lots with availability counts, query slots by lot, create/cancel reservations, calculate price based on occupancy rate
- Real-time availability dashboard showing all lots with color-coded slot grids (green/red/yellow), available count per lot, and 30-second auto-refresh
- Reservation modal triggered by clicking an available slot, with time/duration picker and dynamically recalculated price preview; confirms reservation to backend
- "My Reservations" section listing active reservations with cancel action
- Admin panel at `/admin` with slot status toggles (simulating AI camera detection) and a summary statistics bar (total, occupied, available, occupancy %)
- Dark urban tech theme across all pages: deep charcoal background, neon teal/electric green accents, card-based layouts with subtle glows, smooth transitions

**User-visible outcome:** Users can browse parking lot availability in real time, reserve available slots with dynamic pricing, and manage their reservations. Admins can simulate AI camera detection by toggling slot statuses and monitor occupancy statistics — all within a sleek dark smart-city UI.
