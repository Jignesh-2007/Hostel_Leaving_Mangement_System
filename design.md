# Design reference

How our app looks and moves, and why we picked each thing. Use the parts that fit your project; the reasoning matters more than the hex codes.

---

## 1. Principles

1. **Colour comes from the logo.** Every brand colour is pulled from the mark itself, so the app, the icon and the website feel like one thing.
2. **Colour carries meaning.** Each accent has one job. If a colour means "you", it never also means "pay" or "warning".
3. **Tokens only.** Widgets never contain a raw hex value. All colours live in one tokens file, and a test fails the build if a literal shows up anywhere else. That's what keeps the system consistent as the app grows.
4. **Premium feel on every phone.** We never cut effects on cheaper devices. Everyone gets the same glass, blur and motion. We save memory in other places (smaller caches) instead.
5. **Photos are the product.** Sharp, true-colour, no default blur, no muddy overlays. The UI steps back so people's photos can lead.
6. **No dark patterns.** No fake urgency, no fake activity, no guilt-trip cancel flows, nothing pre-ticked. Honest design is part of the brand.
7. **Accessible by default.** Text contrast is at least 4.5:1, nothing is smaller than 13 px (tab labels are the one exception), touch targets are at least 48 px, and "reduce motion" switches animation off.

---

## 2. Colour

### Brand colours (from the logo)

| Name | Hex | Role |
| --- | --- | --- |
| **Accent A** (pink-magenta) | `#D6275B` | one of the two user accents |
| Accent A 400 / 300 / 700 | `#E33A6C` / `#F0628E` / `#A51D47` | lighter tints and a deep shade for text on light backgrounds |
| **Accent B** (saffron) | `#FAA32A` | the other user accent |
| Accent B 400 / 300 / 800 | `#FEBA41` / `#FFD07A` / `#8F5208` | tints, and a deep shade for text on light backgrounds |
| Accent B ink | `#1A1206` | text on saffron (white on saffron fails contrast) |
| **Champagne** | `#F5E9D3` | premium / paid tier, always with dark ink `#1B1410` |

**Sync gradient:** `#E33A6C → #EC663C → #FEBA41` (magenta → ember → saffron). This is the logo's ribbon.

### The "mine + theirs" rule

This is the main idea of the colour system.

- **Your accent** goes on things *you* touch: primary buttons, the Like action, toggles, progress bars, the active tab pill.
- **Their accent** goes on the *other person*: their avatar ring, a highlighted name, the photo progress bar, their half of the match moment.
- Before we know which accent belongs to someone (welcome screen, sign-in), we use a **neutral** accent that looks like Accent A and lets brand surfaces show the full gradient.

**Why:** the user's own colour makes the app feel like theirs, and the other colour marks "someone else" without any label. Two brand colours that each do one clear job.

### What each colour is reserved for

- **Sync gradient:** brand moments only (the match celebration ring, the logo, hero areas, the primary chat action). If it's everywhere, it stops feeling special.
- **Champagne:** the paid tier. We moved "premium" off saffron on purpose, because saffron is already Accent B and one colour can't carry two meanings.
- **Electric blue → violet** (`#3FC1FF → #5B6CFF → #A35BFF`): used for one "super" action only and nowhere else in the app.
- **Metal finishes** (brushed gold, platinum, iridescent) for membership badges and plan cards. They always sit on a dark pill or dark card, so they look the same in light and dark themes.

### Themes

**Light is the default** ("paper"), with a one-time appearance picker. We tried dark-first and switched: light looks friendlier and more trustworthy for a first impression, and photos look truer on it.

| Token | Light | Dark |
| --- | --- | --- |
| bg | `#F8F4F8` (warm paper, not pure white) | `#1E1C21` (soft charcoal, not pure black) |
| bgDeep | `#EFE8F0` | `#17151A` |
| surface | `#FFFFFF` | `#29262D` |
| surface2 | `#FFFFFF` | `#353139` |
| sheet | `#FFFFFF` | `#2B2830` |
| line | `#E6DDE8` | `#423D47` |
| text | `#170F1A` | `#F2EEF3` |
| textMuted | `#5F5566` | `#C2B9C8` |
| textSubtle | `#74667A` | `#A095A6` |
| accentText (Accent A) | `#A51D47` | `#F0628E` |
| accentSoft (Accent A) | `#FBE3EB` | `#4A2233` |
| verified | `#1F6FE0` | `#4C97FF` |
| success | `#1E8E5A` | `#3ED598` |
| danger | `#C0262D` | `#FF5C5C` |

Notes:
- Neither theme uses pure white or pure black backgrounds. Both are tinted slightly toward the brand's plum tone, so they feel warm and easy on the eyes.
- Every accent has four tokens: **fill**, **ink** (text on the fill), **text** (the accent used as text on the background, adjusted per theme to stay at 4.5:1 or better) and **soft** (a quiet tint for selected chips). One brand colour isn't enough; you need its accessible variants too.
- Status colours change per theme: deeper on light, brighter on dark.

---

## 3. Typography

| Role | Font | Size / weight | Notes |
| --- | --- | --- | --- |
| Display (name on a card) | Outfit | 36 / 800 | tracking −0.5 |
| Display secondary (age) | Outfit | 26 / 400 | the weight contrast does the work |
| Screen title | Outfit | 30 / 800 | tracking −0.3 |
| Section / sheet title | Outfit | 22 / 700 | |
| Prompt answer | Outfit | 22 / 500 | line height 1.3 |
| Button | Figtree | 17 / 750 | |
| Body | Figtree | 16 / 450 | line height 1.5 |
| Body strong | Figtree | 16 / 650 | line height 1.5 |
| Caption | Figtree | 13 / 600 | the minimum size |
| Overline (location line) | Figtree | 13 / 700 uppercase | tracking 1.6 |
| Tab label | Figtree | 12 / 600, active 700 | the only text under 13 px |

**Why these two:** Outfit's round, geometric shapes echo the curves in the logo, so headlines feel on-brand without any extra decoration. Figtree is a calm, very readable UI face that holds up at small sizes. Both are **variable fonts bundled with the app** (nothing fetched at runtime), so we can use in-between weights like 450, 650 and 750 for finer hierarchy.

Tip: map your own type roles onto the platform's default text theme, so stock components (dialogs, text fields) pick up the brand fonts automatically.

---

## 4. Spacing, radius, layout

**4-point grid:** 4 · 8 · 12 · 16 · 20 · 24 · 32.
Screen side padding is 20 on light and 16 on dark (light needs a little more air to feel open).

**Corner radii, one soft family:**

| Element | Radius |
| --- | --- |
| Chip | 14 |
| Tile | 18 |
| Card | 24 |
| Large card | 26 |
| Photo card | 28 |
| Bottom sheet | 32 |
| Pills, buttons, tab bar | fully round |

The bigger the element, the bigger the radius. Everything feels like part of the same soft, friendly shape language.

**Layout patterns:**
- **Floating pill tab bar** with five tabs, made of liquid glass, sitting above the content instead of stuck to the bottom edge.
- **Bottom sheets open above the tab bar**, so the bar never covers a sheet's buttons.
- **Photos are 4:5** across the app. Cards load an image sized for the card's height as well as its width, so tall cards never show a stretched, soft copy.
- A light dark-to-clear gradient under names on photos: just enough to read the text without dulling the picture.

---

## 5. Surfaces and effects

- **Liquid glass** on the floating elements: tab bar, action buttons over photos, chips, badges. We started with frosted glass and moved to liquid glass because it looks more alive and lets the photo show through.
- **Gradient buttons:** the primary button runs from the accent into the ember stop of the brand gradient, so it reads as "brand" rather than a flat fill.
- **Action orbs over photos:** each main action has its own gradient (blue-violet "super", the sync ribbon for chat, an Accent A gradient for like), white icons, and a soft drop shadow (`#000` at 35%) so they read on any photo. They look the same in both themes because they always sit on a photo.
- **Brand glow:** a soft gradient glow behind hero and celebration moments, never behind normal content.
- **Champagne sheet** for the premium paywall, so paying feels distinct and calm, not alarming.

---

## 6. Motion

| What | Duration | Curve |
| --- | --- | --- |
| Tab content cross-fade | 150 ms | — |
| Tab pill slide | 220 ms | ease-out cubic |
| Card flying out | 220 ms | — |
| Screen push | 250 ms | — |
| Bottom sheet | 280 ms | ease-out cubic |
| Card swipe | spring, stiffness ~300, damping ~28 | physics |

**Rules:**
- Short and snappy (150 to 280 ms). Motion should confirm what happened, not make you wait.
- Ease-out for anything entering, so it arrives fast and settles gently.
- Direct manipulation (swiping cards) uses **springs**, not fixed durations, so it follows your finger and feels physical.
- **Haptics** on meaningful moments (a swipe commit, a match), not on every tap.
- **Skeletons** instead of spinners while content loads, plus a slight parallax on photo cards.
- Ask the phone for its **highest refresh rate** (90/120 Hz). Smooth scrolling is part of the premium feel.
- All durations go through one helper that returns zero when the OS "reduce motion" setting is on.

---

## 7. Imagery

- **Photos stay sharp and true-colour.** We keep the phone's wide colour profile on upload (stripping it made photos look flat and dull) and store large, high-quality copies.
- **Three sizes of every photo** (full, card, thumbnail), each loaded at the size of the slot it fills, from a disk cache, with the next few prefetched so swiping never shows a blank.
- **No default blur.** Blur is something a user turns on for themselves in privacy settings, never something we force on them.
- **Real screens, not mockup art.** The website shows actual app screens; sample people are clearly marked as samples.

---

## 8. Logo use

- The mark is two figures, one in each accent, joined by an interlocking swirl. It's literally the "mine + theirs" idea.
- Use the designer's vector files **unchanged**. Don't recolour, stretch or add effects.
- Keep clear space around it equal to the diameter of the figure's head.
- The launcher icon uses the symbol alone, never the wordmark.
- It must work on white and on the dark background. Don't put the pink wordmark on plum-coloured cards.
- Every other size (icons, splash screens, store art) is **generated by a script** from the source vectors, so nothing gets hand-exported and drifts out of sync.

---

## 9. Website

- **White theme by default** with a sun/moon switch. The choice is remembered, and colours are theme tokens (CSS variables per theme), the same idea as the app.
- **One emotional message and one call to action above the fold.**
- Each feature is a short heading, one line and a real app screen. Very little copy per section.
- A sticky "better on the app" bar on phones.
- Lightweight: one small script, self-hosted fonts with the Latin subset preloaded, WebP images.

---

## 10. Copy and tone

- Plain English, short sentences, no jargon.
- Say what actually happens. If something isn't built yet, call it "coming later", not "available".
- Consent is explicit: an unticked checkbox and a clear sentence before anything personal is shared.

---

## 11. How we keep it consistent

- **One tokens file** for colour, spacing, radius and motion. Widgets read tokens and never raw values. A test enforces it.
- **A small set of shared components** (buttons, pills, icon buttons, cards, chips, sheets, empty states, step progress, badges). New screens are built from these before anything custom is made.
- **Golden (screenshot) tests** on key screens in both themes, so visual regressions fail the build.
- **Write it down before you break a rule.** Any change to the design system gets a short decision note (what, why, what it replaces). That's how this doc could explain *why* for each choice.

---

## 12. Assets, photos and generated visuals

Permanent rules. They apply to every screen, in every phase, and no feature may ship without them.

**Campus photo and crest**

- The official campus photograph is `client/public/GOV.png`, referenced as `/GOV.png`; `client/public/gov.jpg` (referenced as `/gov.jpg`) is the same campus view as a lighter JPEG. It is *the* college visual — landing hero, sign-in backdrop, and any empty state that calls for a campus shot.
- `client/public/clg_logo.jpg`, referenced as `/clg_logo.jpg`, is the college crest/emblem. It is used at small sizes: favicon, header lockup, student digital ID and PDF letterhead.
- Neither file is stretched, recoloured or cropped, and both are served locally from `client/public/` — never hotlinked from a third-party URL at runtime.
- Keep clear space around the crest equal to the diameter of the emblem's inner circle.

**No manual image requests**

- We never stop and ask a person to supply images, icons, logos, empty-state graphics or sample signatures. Making a screen look finished is our job, not theirs.
- If a screen needs a visual, it is produced in the same phase as the screen, by the rules below.

**Autonomous visuals**

- **Real photographs** (hostel blocks, campus, gate): download a clean, royalty-free file into `client/public/images/` with `curl` or a small Node script, then verify it loads with HTTP `200` before it is referenced. No remote hotlinks, no broken images, no grey placeholder boxes.
- **Generated graphics** (crest/logo lockups, empty-state illustrations, workflow diagrams, default avatars, and the sample transparent Warden signature used when testing the PDF): hand-authored SVG components or `.svg` files, drawn against the tokens in sections 2–5. Vector only, themeable through tokens or `currentColor`, never a screenshot or a raster trace.
- **Exceptions:** the supplied official crest (`clg_logo.jpg`) and campus photograph (`GOV.png` / `gov.jpg`) are used exactly as provided. Everything else is generated.

**Hygiene**

- Every visual carries meaningful `alt` text, or `aria-hidden="true"` when purely decorative.
- Icons come from `lucide-react`; no raw emoji anywhere in the UI.
- Decorative SVGs are inlined React components under `client/src/components/` so they inherit tokens and add zero network requests.
- A visual never introduces a raw colour: fills and strokes read from tokens, like everything else.

---

## 13. Frontend file structure — one file per component (permanent rule)

This rule applies to every screen built from Stage 5.3 onward, and to every refactor of the screens already shipped.

1. **One file, all of it.** Every page and component lives in a single `.jsx` file that holds its markup, its logic *and* its styling.
2. **No per-page or per-component CSS files.** There is no `LandingPage.css`, `StudentLogin.css`, `StudentDashboard.css` or `Button.css`, and no new one may be added.
3. **Styles are colocated** as a `const STYLES` template literal (backtick string) in the same `.jsx` file, rendered through a React 19 scoped `<style href="component-name" precedence="default">{STYLES}</style>` element. React hoists and dedupes it into `<head>`, so a component used fifty times still ships one tag.
4. **Class names stay prefixed** (`.landing-…`, `.hero-…`, `.login-…`, `.sl-…`, `.dash-…`, `.ui-btn…`) so colocated styles cannot leak into another screen. Inline `style={{}}` objects are allowed only for values CSS cannot express (dynamic widths, delays) and must still read tokens.
5. **Only the global entry stylesheets remain:** `client/src/styles/tokens.css` (design values) and `client/src/styles/global.css` (reset, bundled fonts, type roles). No other `.css` file may exist under `client/src/`.
6. **Tailwind is not installed** in `client/package.json`. Do not add it, or any other utility framework, without a written decision note here first.
7. **Everything else still holds:** zero raw hex, zero raw emoji, `lucide-react` icons, `Skeleton` loaders and `EmptyState` for empty screens.

---

## 14. Decision notes

**Cool identity glass for the profile-completion reminder (student dashboard).** The reminder card uses its own sapphire → cyan glass family, held in `tokens.css` as `--onboarding-*` and applied only by `.dash-banner` in `StudentDashboard.jsx`.

- *What it replaces:* the saffron (`--accent-b-soft`) warning box with a `CircleAlert` icon and a standard pink-orange primary button.
- *Why:* the card is onboarding, not a warning, and it must read as its own moment rather than as one more dashboard card. Accent A already means "you", Accent B means "the other person", and the electric blue → violet gradient is reserved for the single "super" action, so none of them fit. The card instead joins the cool identity family that `--verified` and the dashboard's indigo ambient wash already occupy, and it always carries white ink so it looks the same in light and dark themes.
- *Guardrails:* the tokens hold every raw value, the card keeps Liquid Glass (translucent gradient, specular hairline, inner top shine, soft glow, `backdrop-filter`), body text stays at or above 13 px, mobile chips and the CTA meet 48 px touch targets, and every animation is switched off under `prefers-reduced-motion`.

**Official Google action — `ui-btn--google` + `GoogleIcon.jsx`.** Every "… with Google" button (student sign-in: Continue, Create account) is a solid near-black pill carrying Google's four-colour "G".

- *What it replaces:* the page-local `.login__google` translucent glass pill with a hand-inlined glyph, and the plain text link that was the "Create account with Google" path.
- *Why:* Google's sign-in branding only allows its mark in its own four colours, so the mark cannot be drawn monochrome or recoloured from a theme accent. A translucent pill also dropped the white label to roughly 3.5:1 over the light-theme glass card; a solid `--hero-ink` fill holds the label above 4.5:1 in both themes and keeps one unmistakable primary action on the screen.
- *Guardrails:* the four Google colours are the only brand values in `tokens.css` (`--google-blue|green|yellow|red`), the mark lives in one `client/src/components/ui/GoogleIcon.jsx` used by every Google button, it is `aria-hidden` because the label already says Google, it is 20 px on the primary and 18 px on the secondary action, and both buttons are full-width and at least 48 px tall on phones.

