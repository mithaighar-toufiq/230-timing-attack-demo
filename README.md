# 230 Timing Attack Demo - Cybersecurity

Shows why secret comparison must be constant-time: an early-exit comparison (ordinary string equality) stops at the first wrong character and leaks the correct-prefix length through timing, while a constant-time comparison examines every position and decides once at the end. Works offline by double-clicking `index.html`. No CDN, no fonts, no images, no network calls.

Built by MITHAIGHAR TOUFIQ

## Features

- Real comparison logic: both algorithms actually run on your secret/guess, and the character-examination counts shown are real.
- SIMULATED timings, labelled SIMULATED everywhere they appear: a simple model (40 ns base + 25 ns per examined character + small deterministic jitter), because real browser timers cannot honestly resolve a few character comparisons.
- Leak chart: for every correct-prefix length, a guess that is right up to that point and wrong after it, with examined counts, SIMULATED times and bars - early-exit climbs, constant-time stays flat.
- Presets: wrong at first character, wrong near the end, exact match.
- Defences: constant-time compare (`crypto.timingSafeEqual`, `hmac.compare_digest`), fixed-length hash comparison, rate limiting.
- All output rendered with `textContent` (XSS-safe). Nothing is stored; the demo secret never leaves the page.

## Safety and scope

Defensive and educational only, for learning and your own systems only. Never test other people's systems without permission. This demo compares strings you type, locally, and sends nothing anywhere.

## Honest limits

- The nanosecond numbers are a teaching model, not measurements. Real per-character timing differences are far smaller and buried in noise; real attacks average many requests.
- The constant-time function here demonstrates the algorithm shape. In production, prefer the platform's vetted constant-time primitive over hand-rolled code, and compare fixed-length values so length does not leak.
- JavaScript JIT and string internals mean even this loop is not a guarantee of machine-level constant time - another reason to use platform primitives for real secrets.
