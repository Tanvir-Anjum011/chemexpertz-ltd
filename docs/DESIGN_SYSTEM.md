# Design system

The values live in `src/styles/tokens.css`; this page explains how to use them.

## Colour

| Token                           | Value             | Use                                                    |
| ------------------------------- | ----------------- | ------------------------------------------------------ |
| `--color-accent`                | #FB8136           | Brand orange: shapes, icons, accents. Never small text |
| `--color-accent-text`           | #99542B           | Small labels                                           |
| `--color-accent-deep`           | #CE6D31           | Icon tiles, progress                                   |
| `--color-nav`                   | #F36F21           | Navigation bar only                                    |
| `--color-soft`                  | #FEE2CF           | Peach surfaces                                         |
| `--color-bg`                    | #F7F5F2           | Page                                                   |
| `--color-ink` / `--color-muted` | #1C1B1D / #5F5A57 | Text / secondary text                                  |
| `--color-deep`                  | #2B2A2C           | Dark buttons                                           |
| `--color-error`                 | #A3341F           | Form errors                                            |

The `--rgb-…` tokens repeat four colours as numbers for transparent shades. Change both together.

## Type

Inter Tight for headlines and text; DM Mono in capitals for labels, codes and buttons. Both are served
from our own site. The smallest text is 13px.

## Buttons

Pointing at a button swaps its colours: dark turns orange, peach and white turn dark. On the orange
navigation bar the dark button turns white. Text on orange is always dark, because white on orange is
too faint to read.

## Logo

Always in its official colours, orange-red and grey, on white: the navigation bar has a white part that flows
into the orange, with two paler waves behind it. On dark cards the grey becomes white
(`logo-reversed.svg`). `logo.svg` is the same logo as a file, for pictures and print.

## Cards (`src/styles/card.css`)

- `.card`: see-through white with a hairline border. Copper light sits in two opposite corners, grows when
  the card is pointed at, and follows the pointer.
- `.card--dark`: charcoal, for the map and the footer. Text and buttons inside change colour by themselves.
- `.well`: a quiet inset area. It never competes with a card.

Real blur (`--glass-blur`) is used only where something shows through, because it costs power.

## Components

`Button` (light or dark), `Icon`, `MotionToggle`, `LoopingClip`, `Vial`, `ProductStage`, `ProductFacts`,
`InquiryToggle`, `ProductActions`, `ContactList`. Use these before making new ones.

## Motion

- Slow and calm. It never delays reading or clicking.
- Pages open with a short movement (`src/styles/entrance.css`). Texts only glide into place and can be read
  from the first moment; only cards and drawings may fade in. The navigation bar plays its opening when a
  visitor arrives, and stays still between our own pages.
- Any pause button stops all motion; reduced motion shows still pictures.
- Clips are short, silent, and load only when seen.
- Hover effects are for a mouse. On touch screens a tap does the same, or nothing important is missed.

## Screens to check

Widths 320, 375, 430, 768, 1024, 1280, 1440 px. Touch targets at least 44 × 44 px. On computers from
1366 × 625 px upwards, a product page and the contact section each fit on one screen.
