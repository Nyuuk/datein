# Theme Animations and Characters

- Upgraded `playful-pastel` with keepsake character/sticker motion, answer progress, and reduced-motion-aware celebration.
- Upgraded `cozy-coffee` with cafe receipt, steam/stamp transitions, answer progress, and accessible motion.
- Upgraded `midnight-cinema` with popcorn mascot, spotlight/reel effects, progress feedback, and reduced-motion handling.
- Added `pixel-arcade` with pixel-art character motion; `plushie-cloud` with plushie squish/gesture animation; and `pocket-pet` with interactive Mochi/Boba pets.
- Updated `LandingPage.tsx` to describe the current theme collection, `_utils.ts` for progress/confetti helpers, `theme-contract.ts` for the theme ID contract, and `registry.ts` for metadata and lazy-loaded entries.
- Updated `docs/PRD.md` and `docs/ARCHITECTURE.md` to document six active themes, their character/animation identities, reduced-motion support, and theme registration requirements.
- Refined Pocket Pet's pet-tap bounce to remount only the animation wrapper, preserving keyboard focus; added reduced-motion-aware card reveal on stage changes.
