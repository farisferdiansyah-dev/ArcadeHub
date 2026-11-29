# ArcadeHub — Product Requirements Document (PRD)

## 1. Vision & Mission
ArcadeHub is a web-based game aggregator platform where users can discover, search, organize, and play legally accessible games without friction.

## 2. Core Pillars
1. **Legal Integrity:** Zero unauthorized scraping or redistribution. Exclusively permissively licensed open-source games, authorized iframe embeds, and official external launch references.
2. **Computational Rigor:** Real-time and batch game rankings powered by a native C++20 engine executing matrix-based scoring algorithms.
3. **Engineering Discipline:** Adherence to Ponytail principles—simplest complete solutions, standard library first, zero bloat, and verified functionality before aesthetic polish.

## 3. Functional Requirements
- **Catalog & Discovery:** Dynamic list with category filters, search by title/tag, and pagination.
- **Game Player:** Secure, sandboxed iframe container for HTML5 games with fullscreen support.
- **External Launcher:** High-visibility outbound launcher for non-frameable titles.
- **User Accounts:** Registration, login, profile view, play history, and favorite bookmarking.
- **Recommendations:** Personalized suggestions computed via C++ tensor analysis.
