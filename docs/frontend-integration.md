# Frontend Integration Guide

## Purpose

The Sports Activity Locator client is a React single-page application using React Router. This guide explains the shared application shell, reusable UI components, and integration boundaries for the three-person team.

## Project structure

```text
client/src/
├── components/
│   ├── Layout.jsx
│   ├── Navigation.jsx
│   ├── PageHeader.jsx
│   ├── LoadingMessage.jsx
│   ├── ErrorMessage.jsx
│   └── EmptyState.jsx
├── pages/
│   ├── HomePage.jsx
│   ├── LoginPage.jsx
│   ├── LocationsPage.jsx
│   ├── LocationDetailPage.jsx
│   ├── FavouritesPage.jsx
│   ├── AdminPage.jsx
│   └── NotFoundPage.jsx
├── services/
│   └── api.js
├── App.jsx
├── main.jsx
└── index.css
```

## Application shell and routing

- `main.jsx` mounts the React application inside `BrowserRouter`.
- `App.jsx` defines routes.
- `Layout.jsx` displays the shared navigation, page content through `<Outlet />`, and footer.
- `Navigation.jsx` uses `NavLink` for internal navigation and active-link styling.
- `index.css` contains shared layout and component styles.

| Path | Page |
| --- | --- |
| `/` | `HomePage` |
| `/login` | `LoginPage` |
| `/locations` | `LocationsPage` |
| `/locations/:locationId` | `LocationDetailPage` |
| `/favourites` | `FavouritesPage` |
| `/admin` | `AdminPage` |
| `*` | `NotFoundPage` |

Use React Router's `Link` or `NavLink` for internal navigation rather than a normal anchor that reloads the page. The `locationId` route parameter can be accessed using `useParams()`.

## Reusable UI components

Import components from `client/src/components/`. They are presentation-only and do not fetch data or manage authentication.

### PageHeader

Use for consistent page headings and optional descriptions.

```jsx
import PageHeader from "../components/PageHeader.jsx";

<PageHeader
    title="Locations"
    description="Browse available sports centres."
/>
```

Props:
- `title`: required string
- `description`: optional string

### LoadingMessage

Use while an asynchronous operation is pending.

```jsx
import LoadingMessage from "../components/LoadingMessage.jsx";

<LoadingMessage message="Loading locations..." />
```

Prop: `message`, optional string; defaults to `Loading...`.

### ErrorMessage

Use to present an error returned by a feature's own logic.

```jsx
import ErrorMessage from "../components/ErrorMessage.jsx";

<ErrorMessage message="Unable to retrieve locations." />
```

Prop: `message`, optional string; defaults to `Something went wrong.`.

### EmptyState

Use when a request succeeds but there is nothing to display.

```jsx
import EmptyState from "../components/EmptyState.jsx";

<EmptyState
    title="No results"
    message="Try changing your search criteria."
/>
```

Props: `title` and `message`, both optional strings.

## Feature ownership and integration boundaries

### Member 1: Locations, activities, data and maps

Owns LCSD data preprocessing, location/event models and APIs, location listing, search/filter/sort, and map components. Member 1 may reuse the shared page and status components. Avoid changing the shared navigation without coordination.

### Member 2: Authentication and user features

Owns login/logout, user identity and authorization, favourites, comments, and related APIs and interfaces. The navigation currently reserves a separate authentication area with a placeholder Login link. Member 2 should provide a single agreed authentication-state interface for integration; do not implement a second authentication system in `Navigation.jsx`.

### Member 3: Application shell, administration and integration

Owns shared navigation/layout, admin event/user management interfaces, responsive styling, theme integration, and final location-detail composition. Admin APIs and access checks must be coordinated with Member 2's authorization implementation and Member 1's event schema.

## API access

The client has a shared helper at `client/src/services/api.js`. Use the agreed API contract before adding feature-specific calls. During development, the Vite proxy forwards `/api` to the Express server. Avoid hard-coding server URLs inside individual page components.

Do not put credentials or secrets into frontend source files. Browser requests requiring sessions must use the agreed authentication and cookie configuration.

## Styling conventions

- Prefer the existing shared CSS classes for navigation, layout, headings and status messages.
- Keep pages responsive and avoid fixed widths that cause horizontal scrolling.
- Use `PageHeader` for page headings.
- Show `LoadingMessage`, `ErrorMessage`, or `EmptyState` according to actual feature state, not as permanent placeholders.
- Shared UI components validate their props using `prop-types`.
- Coordinate changes to `index.css`, `App.jsx`, `Layout.jsx`, and `Navigation.jsx` to avoid merge conflicts.

## Development commands

From the repository root:

```bash
npm ci --prefix client
npm run dev --prefix client
```

The Vite client normally uses port `5173`.

Production build:

```bash
npm run build --prefix client
```

The Express server is developed separately under `server/` and normally uses port `5000`.

## Before opening a pull request

- [ ] Branch is based on the latest `main`.
- [ ] Internal navigation uses React Router.
- [ ] Existing routes still render.
- [ ] Browser Back/Forward and direct route refresh work in development.
- [ ] Responsive layout tested at narrow and wide viewport sizes.
- [ ] Loading, error and empty states are handled where applicable.
- [ ] `npm run build --prefix client` succeeds.
- [ ] No `.env`, `node_modules`, or generated `dist` files are committed.
- [ ] Any shared API/schema or component-contract changes are documented and reviewed.
