# Design system

The values live in `src/styles/tokens.css`; this page explains how to use them.

## Colour

| Token                           | Value             | Use                                                       |
| ------------------------------- | ----------------- | --------------------------------------------------------- |
| `--color-accent`                | #FB8136           | Brand orange: shapes, icons, accents. Never small text    |
| `--color-accent-text`           | #99542B           | Small labels                                              |
| `--color-accent-deep`           | #CE6D31           | Icon tiles, progress                                      |
| `--color-nav`                   | #F36F21           | Navigation bar only. The logo sits on a white plate there |
| `--color-soft`                  | #FEE2CF           | Peach surfaces                                            |
| `--color-bg`                    | #F7F5F2           | Page                                                      |
| `--color-ink` / `--color-muted` | #1C1B1D / #5F5A57 | Text / secondary text                                     |
| `--color-deep`                  | #2B2A2C           | Dark buttons                                              |
| `--color-error`                 | #A3341F           | Form errors                                               |

The `--rgb-…` tokens repeat four colours as numbers for transparent shades. Change both together.

## Type

Inter Tight for headlines and text; DM Mono in capitals for labels, codes and buttons. Both are served
from our own site. The smallest text is 13px.

## Buttons

Pointing at a button swaps its colours: dark turns orange, peach and white turn dark. On the orange
navigation bar the dark button turns white. Text on orange is always dark, because white on orange is
too faint to read.

## Shape

Large cards are glass: see-through white (`--surface-card`), a bright rim and soft tinted edge
(`--shadow-card`) and `--radius-card`. Real blur (`--glass-blur`) is used only where something shows
through, because it costs power. Inset areas use `--surface-inset`.

## Components

`Button` (light or dark), `Icon`, `MotionToggle`, `LoopingClip`, `Vial`, `InquiryToggle`, `ProductActions`. Use these before making new ones.

## Motion

- Slow and calm. It never delays reading or clicking.
- Any pause button stops all motion; reduced motion shows still pictures.
- Clips are short, silent, and load only when seen.

## Widths to check

320, 375, 430, 768, 1024, 1280, 1440 px. Touch targets at least 44 × 44 px.
