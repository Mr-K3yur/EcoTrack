# 🌱 EcoTrack — Personal Carbon Footprint Tracker

A smart, dynamic web application that helps individuals **understand, track, and reduce their carbon footprint** through simple actions and personalized insights.

![EcoTrack](https://img.shields.io/badge/EcoTrack-Carbon%20Tracker-10B981?style=for-the-badge)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

---

## 🎯 Chosen Vertical

**Sustainability & Carbon Footprint Reduction**

> *"Design a solution that helps individuals understand, track, and reduce their carbon footprint through simple actions and personalized insights."*

EcoTrack addresses this challenge by providing a comprehensive, gamified experience that transforms abstract carbon data into tangible, actionable steps — making sustainability personal and engaging.

---

## 🧠 Approach & Logic

### Design Philosophy

1. **Make the invisible visible** — Carbon emissions are abstract. EcoTrack uses vivid visualizations, real-time calculations, and relatable equivalents (e.g., "That's like driving 50 km") to make emissions tangible.

2. **Personalization over generalization** — Instead of generic tips, the Insights Engine analyzes the user's *actual patterns* and generates contextually relevant recommendations.

3. **Gamification drives habit change** — Research shows gamification increases engagement by up to 48%. EcoTrack uses badges, levels, streaks, and points to make sustainable choices rewarding.

4. **Zero friction logging** — Quick-tap activity cards with pre-calculated emission factors remove the burden of manual research. Log an activity in 3 taps.

### Technical Architecture

```
EcoTrack (Single Page Application)
├── index.html          — Semantic HTML5 structure (7 sections)
├── styles/
│   └── main.css        — Design system (CSS custom properties)
└── js/
    ├── data.js         — Emission factors database (~50 activities)
    ├── storage.js      — LocalStorage abstraction layer
    ├── charts.js       — Canvas-based animated charts
    ├── insights.js     — Rule-based recommendation engine
    ├── gemini.js       — Gemini AI integration & context building
    ├── achievements.js — Gamification system (badges, levels)
    └── app.js          — Main controller & UI rendering
```

**Key Architectural Decisions:**
- **Vanilla JS (no frameworks)** — Zero dependencies, instant loading, maximum portability
- **Module pattern (IIFE)** — Clean encapsulation without build tools
- **LocalStorage persistence** — No backend needed, privacy-first, works offline
- **Canvas-based charts** — Custom animated visualizations without chart libraries
- **CSS Custom Properties** — Centralized design tokens for consistency

### Carbon Data Sources

Emission factors are sourced from:
- **EPA** (US Environmental Protection Agency)
- **DEFRA** (UK Department for Environment, Food & Rural Affairs)
- **IEA** (International Energy Agency)
- **Our World in Data** (University of Oxford)

Values are simplified to kg CO₂e per unit for practical use.

---

## 🚀 How the Solution Works

### 1. 📊 Interactive Dashboard
- **Real-time stats**: Today, weekly, monthly, and yearly emission estimates
- **Animated donut chart**: Category breakdown (Transport, Food, Energy, Shopping, Waste)
- **30-day trend line**: Smooth bezier curves showing emission trajectory
- **Global comparison**: Your footprint vs. national and global averages
- **"Did You Know?"**: Rotating environmental facts for education

### 2. ➕ Activity Logger
- **~50 pre-defined activities** across 5 categories with accurate CO₂ factors
- **Category-filtered views** for quick access
- **Real-time CO₂ preview** as you enter quantities
- **Date and note support** for detailed tracking
- **Quick-log cards** — click an activity, enter quantity, done

### 3. 💡 Personalized Insights & AI EcoCoach
The insights section uses a dual approach: a rule-based engine and a powerful **Gemini AI integration**:

- **🤖 AI EcoCoach**: An interactive chat interface powered by the Gemini 2.0 API. Ask questions about your carbon footprint and get highly personalized advice based on your actual logged data.
- **Pattern Detection**: Identifies your highest-impact categories and activities.
- **Smart Swaps**: Suggests lower-emission alternatives (e.g., "Switch from beef to chicken to save 4.79 kg per meal").
- **Trend Analysis**: Week-over-week comparison with improvement/regression alerts.
- **"What If" Scenarios**: Calculates impact of hypothetical changes (e.g., "Bike to work 3 days/week → save 624 kg/year").

### 4. 🎯 Goal Setting & Progress
- **Flexible goals**: Weekly, monthly, or yearly reduction targets
- **Category-specific**: Set goals per category or across all emissions
- **Visual progress bars**: Real-time tracking with overshoot alerts
- **Multiple goals**: Track several objectives simultaneously

### 5. 🏆 Achievements & Gamification
- **17 badges** across 5 categories (Starter, Streak, Explorer, Eco, Milestone)
- **8-tier level system**: Seedling → Sprout → Sapling → Tree → Grove → Forest → Rainforest → Earth Guardian
- **Points system**: Earn points from logging (max 5/day), badges, and streaks
- **Streak tracking**: Consecutive day logging counter with visual indicator
- **Progress visualization**: Level bar shows progress to next tier

### 6. 📋 Activity History
- **Full log with filters**: Category, date range
- **Individual entry deletion**
- **Running totals** for filtered views

### 7. ⚙️ Settings & Data Management
- **Profile**: Name and region (affects comparison benchmarks)
- **Data export/import**: Full JSON backup and restore
- **Sample data**: One-click 30-day demo dataset
- **Data clearing**: Complete reset option

---

## 💎 Design & UX Highlights

- **Dark theme** with emerald green accents — easy on the eyes, eco-themed
- **Glassmorphism cards** — `backdrop-filter: blur()` for depth
- **Micro-animations** — Animated chart drawing, toast slide-ins, hover transforms
- **Responsive layout** — Sidebar collapses on mobile, grid adapts to screen width
- **Accessible** — ARIA labels, keyboard navigation, `prefers-reduced-motion` support
- **Print-friendly** — Sidebar hidden, clean layout for printing

---

## ⚠️ Assumptions Made

1. **Emission factors are simplified averages** — Real-world values vary by region, energy grid mix, vehicle model, etc. For production use, factors would need regional calibration.

2. **Food serving = ~250g** — Standard serving size assumption for meal emission calculations.

3. **Yearly estimate extrapolation** — Based on daily average of tracked days, projected to 365 days. Accuracy improves with more data.

4. **Single-user application** — Designed for individual use. No multi-user authentication.

5. **Data stored locally** — All data persists in the browser's localStorage (~5-10 MB limit). No cloud sync.

6. **Offline-capable** — Core features work without internet. The Gemini AI EcoCoach requires an active internet connection to communicate with the API.

7. **API Keys** — The Gemini API key is currently embedded client-side for demonstration purposes. In a production environment, this would be proxied through a secure backend server.

---

## 🛠️ How to Run Locally

1. **Clone the repository**:
   ```bash
   git clone https://github.com/<your-username>/<repo-name>.git
   cd <repo-name>
   ```

2. **Open in browser**:
   - Simply open `index.html` in any modern browser
   - Or use a local server:
     ```bash
     # Python
     python -m http.server 8000
     
     # Node.js
     npx serve .
     ```

3. **Load sample data** (optional):
   - Navigate to **Settings** → Click **Load Samples**
   - This adds 30 days of realistic demo data

---

## 📁 Project Structure

```
.
├── index.html              # Main HTML (semantic, accessible)
├── README.md               # This file
├── styles/
│   └── main.css            # Complete design system (~700 lines)
└── js/
    ├── data.js             # Carbon emission factors & calculations
    ├── storage.js          # LocalStorage CRUD abstraction
    ├── gemini.js           # Google Gemini AI integration
    ├── charts.js           # Canvas-based animated charts
    ├── insights.js         # Personalized recommendation engine
    ├── achievements.js     # Gamification (badges, levels, streaks)
    └── app.js              # Main controller & UI rendering
```

**Total size**: < 100 KB (excluding fonts loaded from CDN)

---

## ✅ Evaluation Criteria Alignment

| Criteria | Implementation |
|----------|---------------|
| **Code Quality** | Modular IIFE pattern, consistent naming, JSDoc comments, CSS custom properties, logical separation of concerns. |
| **Security** | `sanitizeHTML()` utility prevents XSS attacks via `innerHTML`, data import schema validation, crypto-based ID generation. *(Note: API key is client-side for demo only).* |
| **Efficiency** | Zero dependencies, in-memory localStorage caching, data-hash checking to prevent unnecessary chart re-renders, debounced resize events. |
| **Testing** | Built-in sample data generator for functional testing, data export/import for state verification, URL hash-based routing for deep linking and browser history navigation. |
| **Accessibility** | Skip navigation link, ARIA labels for Canvas elements, `role="status"` for AI chat and toast notifications, keyboard-accessible modals (Escape key support), reduced motion support, semantic HTML. |
| **Problem Statement Alignment** | Directly addresses "understand, track, and reduce" by utilizing the **Gemini API** for highly personalized insights, a gamified progression system, and real-time visual tracking. |

---

## 📜 License

MIT License — Built for the Challenge.
