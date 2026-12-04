# datein Design Direction

## Character and boundaries

`datein` separates its creator-facing Platform Shell from respondent-facing Public Themes. The Platform Shell (Landing, Dashboard, Builder) uses warm editorial stationery: alabaster canvas, white `#FFFFFF` / `#FFFDFB` surfaces, slate ink `#0F172A` / `#475569`, and one deliberate rose `#E11D48` accent. The three invitation themes remain distinct identities: `playful-pastel` is an upbeat paper keepsake, `cozy-coffee` is tactile cafe stationery, and `midnight-cinema` is a dark film ticket.

- Platform Shell: ENERGY 2 / RHYTHM 2 / MOTION 1.
- Public Themes: ENERGY 2 / RHYTHM 2 / MOTION 2.

## Decision reasons

- Typography: clear sans-serif UI text keeps form labels and dashboard data easy to scan; invitation headings may carry each theme's distinct voice.
- Palette: alabaster and slate establish readable stationery, with rose reserved for the primary action and focus emphasis.
- Radius: moderate card corners distinguish paper panels from smaller, tighter controls; theme-specific radius hierarchy supports each invitation's mood.
- Elevation/shadow: restrained shadow lifts only key paper panels and previews from the canvas, preserving a grounded editorial feel.
- Glassmorphism: at most one overlay modal may use backdrop blur to separate urgent dialog content from the dashboard; shell navigation and cards stay crisp.
- Iconography: icons only accompany actions or concepts they directly clarify; decorative emoji do not substitute for labels.
- Motion: restrained transitions clarify interaction and theme progression; non-essential movement stops under `prefers-reduced-motion`.

## Liveliness

The shell uses an editorial hierarchy and varied feature/theme compositions rather than repeating card grids. Invitation themes express their own material and lighting while retaining the same functional form contract. Whitespace provides pacing; rose is the shell's single deliberate accent.
