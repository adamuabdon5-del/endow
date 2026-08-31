# EndowStellar — Project Brief & Design System Guide

> **Purpose:** This document provides a comprehensive overview of the EndowStellar project for new contributors and agents working on UI/UX improvements, feature development, or design system enhancements.

---

## 📋 Project Overview

**EndowStellar** is a Donor-Advised Fund (DAF) and Philanthropy Protocol built on the **Stellar Blockchain** and **Soroban Smart Contracts**. It enables donors to create tax-deductible charitable funds, deposit crypto assets (XLM, USDC), and recommend grant disbursements to 501(c)(3) nonprofits with sub-second finality and near-zero fees.

### Core Value Proposition
- Onchain DAFs without account minimums or subscription fees
- Multi-asset support (XLM, USDC, SEP-41 tokens)
- Direct grant disbursement to verified nonprofits
- Migration path from legacy DAF providers (Fidelity, Schwab)

---

## 🏗 Current Architecture

### Repository Structure
```
endowStellar/
├── apps/
│   └── web/                   # Next.js 14 + React frontend
│       └── src/
│           ├── app/
│           │   ├── layout.tsx # Root layout
│           │   ├── page.tsx   # Main dashboard (all-in-one)
│           │   └── globals.css # Design tokens & global styles
│           └── lib/
│               └── stellar.ts # Stellar SDK setup & types
├── contracts/                 # Soroban Rust smart contracts
│   ├── daf_factory/           # Factory contract for DAF instantiation
│   └── daf_fund/              # Core DAF contract (deposits, grants)
├── scripts/                   # Deployment utilities
├── package.json               # Workspace root
└── CONTRIBUTING.md            # Contributor guidelines
```

### Tech Stack
| Layer | Technology |
|-------|------------|
| Frontend Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | CSS Modules / Global CSS with custom properties |
| UI Icons | Lucide React |
| Blockchain SDK | @stellar/stellar-sdk v11.x |
| Smart Contracts | Rust + Soroban |
| Package Manager | npm (workspaces) |

---

## 🎨 Current Design System

### Color Palette
```css
/* Backgrounds */
--bg-main: #0a0d14;           /* Deep space black */
--bg-card: rgba(22, 27, 38, 0.7);  /* Glass card background */
--bg-card-hover: rgba(30, 37, 52, 0.85);

/* Accents */
--primary-accent: #6366f1;    /* Indigo - primary actions */
--primary-glow: #818cf8;      /* Light indigo - highlights */
--stellar-gold: #f59e0b;      /* Gold - Stellar brand */
--stellar-gold-glow: #fbbf24; /* Light gold */

/* Text */
--text-main: #f8fafc;         /* Primary text */
--text-muted: #94a3b8;        /* Secondary text */
--text-dim: #64748b;          /* Tertiary/dimmed text */

/* Borders */
--border-glow: rgba(99, 102, 241, 0.25);
--border-light: rgba(255, 255, 255, 0.08);
```

### Typography
```css
--font-heading: "Outfit", sans-serif;        /* Display headings */
--font-body: "Plus Jakarta Sans", sans-serif; /* Body text */
```

### Component Classes
| Class | Usage |
|-------|-------|
| `.glass-panel` | Card containers with backdrop blur |
| `.gradient-text` | Gradient text effect (indigo → gold) |
| `.btn-primary` | Primary CTA buttons (indigo gradient) |
| `.btn-secondary` | Secondary/outline buttons |
| `.badge` | Base badge style |
| `.badge-stellar` | Gold-themed badges |
| `.badge-verified` | Green verified badges |

### Border Radius
```css
--radius-sm: 8px;
--radius-md: 14px;
--radius-lg: 20px;
```

---

## 🌿 Branch Strategy

### Current State
- **Single branch:** `main` (no feature branches active)
- All commits are linear on `main`

### Recommended Branch Model
```
main (protected)
├── feat/*  — New features
├── fix/*   — Bug fixes
├── chore/* — Maintenance tasks
└── docs/*  — Documentation updates
```

### Commit Convention
```
feat: add wallet connection modal
fix: resolve Soroban RPC import error
chore: update dependencies
docs: add API reference
```

---

## 🖥 Current UI State

### What Exists
1. **Navigation Bar** — Logo, network badge, wallet connect button
2. **Hero Section** — Gradient headline, subtitle, CTA buttons
3. **DAF Funds List** — Shows active donor-advised funds with balances
4. **Impact Overview** — Total granted, charities supported stats
5. **Nonprofits Directory** — Grid of verified 501(c)(3) organizations
6. **Create DAF Modal** — Form to instantiate new DAF contracts
7. **Grant Recommendation Modal** — Form to recommend grants to nonprofits

### Current Limitations
| Area | Issue |
|------|-------|
| **Data** | All data is hardcoded mock data |
| **Wallet** | No real wallet integration (Freighter mock only) |
| **Responsiveness** | Inline styles limit responsive behavior |
| **Accessibility** | Missing ARIA labels, keyboard navigation |
| **Loading States** | No skeleton loaders or spinners |
| **Error Handling** | No error boundaries or user feedback |
| **Component Library** | No reusable component extraction |
| **Dark/Light Mode** | Dark mode only (no theme toggle) |

---

## 🎯 Design Improvement Opportunities

### High Priority
1. **Extract Reusable Components**
   - Create `components/` directory
   - Build: `Card`, `Button`, `Badge`, `Modal`, `Input`, `WalletButton`
   - Move inline styles to CSS modules

2. **Improve Visual Hierarchy**
   - Add more whitespace between sections
   - Better typography scale
   - Consistent spacing system (8px base grid)

3. **Add Micro-interactions**
   - Hover animations on cards
   - Button press feedback
   - Smooth modal transitions
   - Number count-up animations for stats

4. **Professional Polish**
   - Add subtle background patterns/noise
   - Improve gradient treatments
   - Add subtle glow effects on focus states
   - Better visual feedback for interactive elements

### Medium Priority
5. **Responsive Design**
   - Mobile-first approach
   - Tablet breakpoints
   - Collapsible navigation for mobile

6. **Loading & Empty States**
   - Skeleton loaders
   - Empty state illustrations
   - Error state components

7. **Theme System**
   - CSS variable-based theming
   - Light mode support
   - Consistent color application

### Low Priority
8. **Animations**
   - Page transition animations
   - Scroll-triggered reveals
   - Confirmation animations

---

## 📐 Design Reference & Inspiration

### Target Aesthetic
- **Modern fintech / DeFi dashboards**
- **Clean, professional, trustworthy**
- **Subtle glassmorphism**
- **Dark mode with vibrant accents**

### Comparable Projects
- Endaoment (onchain philanthropy)
- StellarExpert (blockchain explorer)
- DeFi Llama (analytics dashboard)
- Stripe Dashboard (politech reference)

---

## 🔧 Development Commands

```bash
# Install dependencies
npm install
cd apps/web && npm install

# Run development server
npm run dev
# → http://localhost:3000

# Build for production
npm run build

# Build smart contracts
npm run contract:build
```

---

## 📝 Key Files to Know

| File | Purpose |
|------|---------|
| `apps/web/src/app/page.tsx` | Main dashboard UI (394 lines, all-in-one) |
| `apps/web/src/app/globals.css` | Design tokens & global styles |
| `apps/web/src/lib/stellar.ts` | Stellar SDK config & TypeScript types |
| `contracts/daf_factory/src/lib.rs` | Factory smart contract |
| `contracts/daf_fund/src/lib.rs` | Core DAF smart contract |

---

## 🚀 Next Steps for Design System Implementation

1. **Audit current inline styles** — Identify patterns to extract
2. **Create component inventory** — List all UI elements
3. **Design token refinement** — Expand color/spacing tokens
4. **Build component library** — Implement reusable components
5. **Refactor page.tsx** — Decompose into smaller components
6. **Add Storybook** — Document components (optional)

---

*Last updated: 2026-08-29*
*Project stage: MVP / Pre-launch*

