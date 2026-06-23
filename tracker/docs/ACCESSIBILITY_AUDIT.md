# Accessibility Audit

## Checklist
- [x] Keyboard navigation: global nav links, command menu, forms, and buttons are focusable.
- [x] Focus states: global `:focus-visible` outline added.
- [x] Skip link: App shell includes skip-to-content.
- [x] ARIA labels: primary and mobile navs are labelled; command menu uses dialog semantics.
- [x] Button labels: visible text labels are used for actions.
- [x] Form labels: main forms use labels or placeholders with nearby context.
- [x] Contrast: dark mode text uses high-contrast slate/white/cyan styling.
- [x] Mobile tap targets: bottom nav and action buttons use thumb-friendly heights.
- [x] Simple Mode readability: shell increases base text slightly and keeps essential routes.

## Notes
- No automated axe pass is included yet.
- Future pass should test with a screen reader after the MVP route structure settles.
- Elder/kid usability is supported through Simple Mode labels, larger buttons, and reduced navigation.
