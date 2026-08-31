# EndowStellar — Design System & Style Guide Brief

## Project Description

**EndowStellar** is a Donor-Advised Fund (DAF) and Philanthropy Protocol built on the Stellar Blockchain and Soroban Smart Contracts. It enables donors to create tax-deductible charitable funds, deposit crypto assets (XLM, USDC), and recommend grant disbursements to 501(c)(3) nonprofits with sub-second finality and near-zero fees.

### Product Features
- Onchain DAF creation without account minimums
- Multi-asset deposits (XLM, USDC, SEP-41 tokens)
- Grant recommendation to verified nonprofits
- DAF migration from legacy providers (Fidelity, Schwab)
- Multi-signature advisory management

### Target Users
- Individual donors seeking tax-advantaged giving
- Family foundations with collaborative advisory needs
- Corporate philanthropy programs
- Crypto-native philanthropists

---

## Design Tokens

### Color Palette

#### Backgrounds
| Token | Hex/RGBA | Usage |
|-------|----------|-------|
| `--bg-main` | `#0a0d14` | Primary background (deep space black) |
| `--bg-card` | `rgba(22, 27, 38, 0.7)` | Glass card background |
| `--bg-card-hover` | `rgba(30, 37, 52, 0.85)` | Card hover state |

#### Accent Colors
| Token | Hex | Usage |
|-------|-----|-------|
| `--primary-accent` | `#6366f1` | Primary actions, buttons (indigo) |
| `--primary-glow` | `#818cf8` | Highlights, glow effects (light indigo) |
| `--stellar-gold` | `#f59e0b` | Stellar brand accent (gold) |
| `--stellar-gold-glow` | `#fbbf24` | Gold highlights (light gold) |

#### Text Colors
| Token | Hex | Usage |
|-------|-----|-------|
| `--text-main` | `#f8fafc` | Primary text (near white) |
| `--text-muted` | `#94a3b8` | Secondary text (slate) |
| `--text-dim` | `#64748b` | Tertiary/dimmed text (darker slate) |

#### Border Colors
| Token | RGBA | Usage |
|-------|------|-------|
| `--border-glow` | `rgba(99, 102, 241, 0.25)` | Focused/active borders |
| `--border-light` | `rgba(255, 255, 255, 0.08)` | Default subtle borders |

#### Functional Colors
| Purpose | Hex | RGBA |
|---------|-----|------|
| Success/Verified | `#4ade80` | `rgba(34, 197, 94, 0.15)` background |
| Warning | `#f59e0b` | `rgba(245, 158, 11, 0.15)` background |

---

### Typography

#### Font Families
```css
--font-heading: "Outfit", sans-serif;        /* Display headings */
--font-body: "Plus Jakarta Sans", sans-serif; /* Body text */
```

#### Font Weights
- 300 — Light (decorative text)
- 400 — Regular (body)
- 500 — Medium (subheadings)
- 600 — Semibold (buttons, emphasis)
- 700 — Bold (headings)

#### Type Scale
| Element | Size | Weight | Font |
|---------|------|--------|------|
| H1 (Hero) | 2.5rem | 800 | Outfit |
| H2 (Section) | 1.5rem | 700 | Outfit |
| H3 (Card Title) | 1.25rem | 700 | Outfit |
| H4 (Subheading) | 1.1rem | 700 | Outfit |
| Body | 1rem | 400 | Plus Jakarta Sans |
| Body Small | 0.85rem | 400 | Plus Jakarta Sans |
| Caption | 0.75rem | 600 | Plus Jakarta Sans |
| Button | 1rem | 600 | Plus Jakarta Sans |

#### Letter Spacing
- Headings: `-0.02em`
- Badges: `0.05em`
- Body: `normal`

---

### Spacing Scale

Base unit: **8px**

| Token | Value | Usage |
|-------|-------|-------|
| `--space-xs` | 4px | Tight spacing |
| `--space-sm` | 8px | Icon gaps, tight padding |
| `--space-md` | 16px | Default padding, gaps |
| `--space-lg` | 24px | Section padding, card padding |
| `--space-xl` | 32px | Large padding, modal padding |
| `--space-2xl` | 40px | Section margins |
| `--space-3xl` | 48px | Large section spacing |

---

### Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| `--radius-sm` | 8px | Buttons, inputs, badges |
| `--radius-md` | 14px | Cards, modals |
| `--radius-lg` | 20px | Large containers |
| `--radius-full` | 9999px | Pills, badges |

---

### Shadows & Effects

#### Button Shadows
```css
/* Primary button */
box-shadow: 0 4px 14px rgba(99, 102, 241, 0.35);

/* Primary button hover */
box-shadow: 0 6px 20px rgba(99, 102, 241, 0.5);
```

#### Background Gradient (Body)
```css
background-image: 
  radial-gradient(circle at 15% 15%, rgba(99, 102, 241, 0.12) 0%, transparent 40%),
  radial-gradient(circle at 85% 85%, rgba(245, 158, 11, 0.08) 0%, transparent 40%);
```

#### Gradient Text
```css
background: linear-gradient(135deg, #a5b4fc 0%, #818cf8 50%, #f59e0b 100%);
-webkit-background-clip: text;
-webkit-text-fill-color: transparent;
```

---

### Transitions

```css
--transition-fast: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
```

| Property | Duration | Easing |
|----------|----------|--------|
| Hover states | 0.2s | ease-out |
| Modal open/close | 0.3s | ease-in-out |
| Page transitions | 0.3s | ease-out |

---

## Component Patterns

### Glass Panel (Card)
```css
.glass-panel {
  background: rgba(22, 27, 38, 0.7);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

.glass-panel:hover {
  border-color: rgba(99, 102, 241, 0.25);
}
```

### Primary Button
```css
.btn-primary {
  background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
  color: #ffffff;
  font-weight: 600;
  padding: 12px 24px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 14px rgba(99, 102, 241, 0.35);
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(99, 102, 241, 0.5);
}
```

### Secondary Button
```css
.btn-secondary {
  background: rgba(255, 255, 255, 0.05);
  color: #f8fafc;
  border: 1px solid rgba(255, 255, 255, 0.08);
  font-weight: 600;
  padding: 12px 24px;
  border-radius: 8px;
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.2);
}
```

### Badge
```css
.badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.badge-stellar {
  background: rgba(245, 158, 11, 0.15);
  color: #fbbf24;
  border: 1px solid rgba(245, 158, 11, 0.3);
}

.badge-verified {
  background: rgba(34, 197, 94, 0.15);
  color: #4ade80;
  border: 1px solid rgba(34, 197, 94, 0.3);
}
```

---

## Design Direction

### Aesthetic Goals
- **Modern fintech / DeFi dashboard** appearance
- **Clean, professional, trustworthy** — users are managing money
- **Subtle glassmorphism** — frosted glass cards on dark background
- **Dark-first** with potential for light mode
- **Vibrant accents** — indigo and gold brand colors

### UI Principles
1. **Clarity** — Information hierarchy through size, weight, and color
2. **Depth** — Layered glassmorphism creates visual depth
3. **Feedback** — Hover states and transitions provide interaction feedback
4. **Consistency** — Reusable tokens and components throughout
5. **Accessibility** — Sufficient contrast ratios (WCAG AA minimum)

### Inspiration References
- Endaoment (onchain philanthropy)
- StellarExpert (blockchain explorer)
- Stripe Dashboard (polished fintech UX)
- DeFi Llama (analytics dashboard)

---

## File Structure for Design System

```
apps/web/src/
├── app/
│   ├── globals.css          # Design tokens (CSS custom properties)
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Main page (to be refactored)
├── components/
│   ├── ui/
│   │   ├── Button.tsx       # Button variants
│   │   ├── Card.tsx         # Glass panel card
│   │   ├── Badge.tsx        # Badge variants
│   │   ├── Modal.tsx        # Modal dialog
│   │   ├── Input.tsx        # Form inputs
│   │   └── WalletButton.tsx # Wallet connection
│   └── layout/
│       ├── Navbar.tsx       # Navigation bar
│       └── Footer.tsx       # Footer
├── lib/
│   └── stellar.ts           # Stellar SDK config & types
└── styles/
    └── tokens.css           # Centralized design tokens
```

---

## Next Steps for Design System

1. **Extract inline styles** from page.tsx into CSS modules or styled components
2. **Create component library** in `components/ui/`
3. **Centralize tokens** — ensure all values reference CSS custom properties
4. **Add responsive breakpoints** — mobile-first responsive design
5. **Implement loading states** — skeleton loaders matching card shapes
6. **Add animation utilities** — reusable transition classes
7. **Document components** — Storybook or similar documentation

---

*Created: 2026-08-29*
*Status: Design tokens defined, components to be extracted*

