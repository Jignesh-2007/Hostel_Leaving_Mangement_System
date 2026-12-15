# Project rules

MANDATORY UI RULE: Before designing, creating, or editing ANY screen, component, icon, navbar, task bar, modal, or CSS file, ALWAYS read `design.md` (also referred to as `DESIGN.md`) first and follow its exact color tokens, typography, spacing, Liquid Glass surfaces, motion rules, and icon standards. Always build and verify layouts for BOTH Desktop (`>= 1024px`) and Mobile (`360px–430px`) viewports.

## Where the rules live

- `design.md` — the design system: colour tokens, typography, spacing, radii, Liquid Glass surfaces, motion and copy rules.
- `client/src/styles/tokens.css` — the only file allowed to hold raw design values. Components read tokens; they never hardcode colours.
- `client/src/styles/global.css` — reset, bundled fonts and shared type roles.

## Non-negotiables (from `design.md` §11–13)

1. One file per component: markup, logic and a colocated `const STYLES` template literal rendered through `<style href="…" precedence="default">`. No new `.css` files under `client/src/`.
2. No Tailwind or other utility framework. The project uses plain CSS with design tokens.
3. Icons come from `lucide-react` at `size={18}`–`20`. No raw emoji, no sparkle/AI icons anywhere.
4. Touch targets are at least 44px (48px preferred); text inputs stay at 16px so mobile browsers never zoom.
5. Honour `prefers-reduced-motion` for every animation and transition.


Read `DESIGN.md` before designing or modifying any UI, component, icon, navbar, task bar, modal, or stylesheet.
- Apply Liquid Glass surfaces and real vector icons (`lucide-react` + official brand SVGs; never AI/sparkle icons).
- Design every screen and component to fit BOTH Desktop widescreen (`>= 1024px`) and Mobile portrait (`360px–430px`) aspect ratios with native, compatible UI/UX for each viewport: proper visual proportions, responsive grid-to-stack layouts, viewport-appropriate navigation (sidebar/header on desktop, bottom task bar on mobile), `44px+` mobile tap targets, `16px` input font sizes, no stretched cards on desktop, no cramped/clipped elements or horizontal overflow on mobile.
