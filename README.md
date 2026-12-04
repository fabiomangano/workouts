# Workouts

**A mobile-first, offline-first application for workout planning, tracking and execution.**

Workouts is a Progressive Web Application designed to simplify training management, combining workout planning, exercise configuration, session tracking and training history in a single experience.

The application is built around three core principles: **offline availability, data reliability and usability**.

## Screenshots

## Screenshots

<p align="center">
  <img src="docs/screenshots/dashboard.PNG" width="30%" alt="Getting Started" />
  <img src="docs/screenshots/exercise_catalog.png" width="30%" alt="Exercise Catalog" />
  <img src="docs/screenshots/exercise_detail.PNG" width="30%" alt="Exercise Detail" />
</p>

<p align="center">
  <sub>Getting Started · Exercise Catalog · Exercise Detail</sub>
</p>

<p align="center">
  <img src="docs/screenshots/workout_session.PNG" width="30%" alt="Workout Session" />
  <img src="docs/screenshots/reume_workout.PNG" width="30%" alt="Resume Workout" />
  <img src="docs/screenshots/sessions_history.PNG" width="30%" alt="Sessions History" />
</p>

<p align="center">
  <sub>Workout Session · Resume Workout · Sessions History</sub>
</p>

## Features

### Workout Planning

- Creation and management of personalized workout plans.
- Multi-step workout plan creation wizard.
- Weekly workout scheduling.
- Exercise configuration with customizable sets, repetitions, weights and recovery times.

### Exercise Library

- Built-in catalog of over 200 exercises.
- Support for strength, mobility, stretching and breathing exercises.
- Custom exercises with configurable tracking parameters.
- Exercise images and instructional videos.

### Workout Sessions

- Guided workout execution.
- Configurable exercise and recovery timers.
- Persistent session state.
- Support for unilateral and bilateral exercises.
- Session summaries and workout history.

### Data Management

- Local data persistence through IndexedDB.
- Versioned database and exercise catalog migrations.
- ZIP-based backup and restore.
- Backward compatibility with supported backup formats.

### Progressive Web Application

- Installable mobile experience.
- Offline availability after initial application loading and caching.
- Dedicated standalone navigation.
- Controlled application updates.
- iOS standalone layout and safe-area support.

## Architecture

Workouts is implemented as a **client-side, local-first application**, without requiring a backend or remote services for its core functionality.

The architecture separates presentation, application operations, domain logic and persistence.

```mermaid
flowchart TD
    A[React UI] --> B[Pages and Features]
    B --> C[Local Application APIs]
    B --> D[Domain Logic]
    C --> D
    C --> E[Persistence Layer]
    E --> F[(IndexedDB)]
    G[Service Worker] --> H[Application Assets]
    H --> A
```

### Project Structure

```text
src/
├── apis/          # Application operations and transactions
├── components/    # Shared UI and layout components
├── constants/     # Domain constants
├── data/          # Built-in exercise catalog
├── db/            # Database schema and persistence
├── domain/        # Business rules and domain logic
├── features/      # Feature-specific implementations
├── hooks/         # Reusable React logic
├── pages/         # Application views
├── schemas/       # Data validation schemas
├── styles/        # Design tokens and global styles
└── utils/         # Shared utilities
```

## Engineering Decisions

### Local-first Architecture

**Offline availability is a primary architectural requirement**, rather than an additional feature.

Application data, settings and user-provided exercise images are stored locally using IndexedDB. Application assets are precached through a service worker, enabling core functionality without network connectivity.

External instructional videos and their remote previews require an internet connection.

This approach eliminates backend dependencies for core workflows while introducing specific challenges around data durability, migrations and application updates.

### Data Integrity and Versioning

The application maintains independent versions for:

- Application releases.
- Database schema.
- Built-in exercise catalog.
- Backup format.

Database operations involving multiple entities are performed within transactions to preserve consistency.

Exercise catalog migrations use stable identifiers and incremental updates, preserving references from existing workout plans and historical sessions.

Historical workout sessions retain exercise snapshots, allowing training history to remain meaningful as the exercise catalog evolves.

### Session and Timer Management

Workout timers use **absolute deadlines rather than relying exclusively on interval-based counters**.

This allows timer state to be reconstructed after application suspension or backgrounding.

Timer transitions are handled through domain logic and persisted using revision-based state management.

### PWA Update Lifecycle

Application updates are explicitly controlled to avoid interrupting active workouts or unfinished workout plan configurations.

```mermaid
flowchart TD
    A[New version available] --> B{Protected activity active?}
    B -->|Yes| C[Defer update prompt]
    C --> B
    B -->|No| D[Notify user]
    D -->|Later| E[Postpone update]
    D -->|Update now| F{Other app windows open?}
    F -->|Yes| G[Wait for closure]
    G --> F
    F -->|No| H[Activate new service worker]
    H --> I[Reload application]
```

The update strategy addresses:

- Active workout sessions.
- Unsaved workout plan drafts.
- Multiple application windows.
- Service worker activation.
- Preservation of locally stored data.

### Backup and Recovery

The backup system exports application data and local images into a versioned ZIP archive.

During restoration, data structures, entity references and image contents are validated before replacing existing data.

Restore operations and required catalog migrations are performed transactionally, preventing partial database replacement in case of failure.

### Design System

The interface follows a mobile-first approach with reusable components and semantic design tokens.

The design system defines shared conventions for:

- Color and typography.
- Spacing and component geometry.
- Interaction states.
- Navigation and layout.
- Mobile safe areas.
- Reduced-motion preferences.

## Technology Stack

| Area               | Technologies             |
| ------------------ | ------------------------ |
| Frontend           | React, TypeScript        |
| Routing            | React Router             |
| Build Tooling      | Vite                     |
| Styling            | Tailwind CSS             |
| UI Components      | Radix UI, Lucide         |
| Animations         | Motion                   |
| Data Visualization | Recharts                 |
| Persistence        | IndexedDB, Dexie         |
| Validation         | Zod                      |
| Backup             | JSZip                    |
| PWA                | Vite Plugin PWA, Workbox |
| Testing            | Vitest, Playwright       |
| Code Quality       | ESLint, TypeScript       |

## Testing and Quality

The testing strategy focuses on **domain correctness, data integrity and browser compatibility**.

Automated tests cover:

- Domain rules and state transitions.
- Database initialization and migrations.
- Transaction rollback.
- Backup validation and restoration.
- Workout plan creation flows.
- PWA update scenarios.
- Offline application reopening.

Browser-based tests run against Chromium and WebKit.

Device-specific validation, including iPhone standalone behavior, is covered by dedicated manual verification procedures.

## Getting Started

### Prerequisites

The production build has been verified using:

- Node.js 22.22.2
- npm 10.9.7

### Installation

```bash
git clone https://github.com/fabiomangano/workouts.git
cd workouts
npm ci
npm run dev
```

### Development Commands

| Command                         | Description                         |
| ------------------------------- | ----------------------------------- |
| `npm run dev`                   | Start the development server        |
| `npm run build`                 | Type-check and build for production |
| `npm run preview`               | Preview the production build        |
| `npm run lint`                  | Run ESLint                          |
| `npm test`                      | Run automated browser-based tests   |
| `npm run test:watch`            | Run tests in watch mode             |
| `npm run test:install-browsers` | Install Chromium and WebKit         |

### Browser Integration Tests

```bash
npm run build
node --test --test-concurrency=1 tests/*.browser.mjs
```

## Technical Documentation

- [Architecture and development conventions](AGENTS.md)
- [Exercise catalog migration and rollback](docs/builtin-exercise-catalog-phase-3.md)
- [Multi-type exercise implementation report](docs/multi-type-exercises-phase-10.md)
- [iPhone validation checklist](docs/multi-type-exercises-iphone-checklist.md)

## Author

**Fabio Mangano — Frontend Technical Lead & Software Engineer**

[GitHub](https://github.com/fabiomangano) · [LinkedIn](https://linkedin.com/in/fabiomangano)
