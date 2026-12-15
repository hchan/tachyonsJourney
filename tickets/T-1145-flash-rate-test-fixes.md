---
id: T-1145
title: Make the Big Bang flash-rate test able to fail
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/setpieces/BigBangScene.flashRate.test.ts]
---
## Goal
Test-only, from the code-reviewer on T-1143. The full-motion test cannot go red: BIGBANG_BEATS has one `bang` (at 0 ms), the scene throttles flashes via canFlash (MIN_FLASH_GAP_MS 334), and the test counts a start only when alpha rises by more than half the peak, which misses a flash starting while another fades.
- Count real flash starts from the scene's `flashStarts` (read through a cast), or any alpha rise.
- Add a case that calls `bang()` four times within one second and asserts the throttle caps it at 3 or fewer.
- Use `vi.mock` on `src/core/bigbangBeats` with several bangs under 334 ms apart (capped, green) to prove the limit is enforced.
- Reduced-motion switch: advance about 300 ms before switching, then run the remaining beats; assert alpha stays 0.
- Optional: call the captured SHUTDOWN handler at the end of each test to check cleanup.
Do not edit BigBangScene.ts. Acceptance: temporarily setting MIN_FLASH_GAP_MS to 0 turns a test red (show once, then revert).
