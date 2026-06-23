# Responsive Audit

## Breakpoints
- 320px mobile: bottom nav avoids desktop nav; shell adds bottom padding.
- 375px mobile: forms stack vertically and buttons remain thumb-friendly.
- 768px tablet: grids begin splitting into two columns where safe.
- 1024px laptop: desktop top nav appears; content remains max-width constrained.
- 1440px desktop: dashboard and analytics use wider grids without stretching full viewport.

## Fixes Applied
- Added `overflow-x-hidden` to the shell to prevent horizontal scroll.
- Added mobile bottom padding so bottom nav does not cover content.
- Added responsive nav variations for Simple and Advanced modes.
- Added skeletons instead of blank loading screens.
- Added consistent focus outlines.

## Remaining Notes
- Long user-entered text can still make dense cards tall; this is acceptable for local MVP.
- A future visual pass should include screenshot comparison across all routes.
