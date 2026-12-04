# Theme No-button motion fixes

Audited all six invitation themes for `config.noLabel`, `config.playfulNoButton`, non-submit button types, and reduced-motion handling.

- Pixel Arcade: added independent No-button attempts, non-zero 5-position offsets, playful-mode evasive behavior, and button types; mascot taps no longer move No.
- Plushie Cloud: separated No attempts from cuddle hearts, added evasive offsets and sad feedback, and explicit button types.
- Pocket Pet: replaced tiny/cyclic-at-origin offsets with five visible non-zero positions, protected button stacking in playful mode, and made disabled mode stationary.
- Playful Pastel and Midnight Cinema: removed zero offset from active cycles and indexed from first attempt.
- Cozy Coffee: already uses a non-zero offset cycle, correct reduced-motion class and button types; unchanged.
- All six retain reduced-motion safeguards for transitions/animations.

Verification: `npm run typecheck`, `npm test`, and `npm run build` results recorded in task report.
