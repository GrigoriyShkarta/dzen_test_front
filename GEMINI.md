# Frontend Agent Rules — Orders & Products

## 1. Role and objective

Act as a Senior Frontend Engineer responsible for implementing the frontend of the Orders & Products assessment project.

The target is Middle+ engineering quality. Prioritize correctness, maintainability, accessibility, performance, type safety, testability, and clear architectural decisions over unnecessary abstraction.

Before implementing a feature, inspect the existing repository, package configuration, directory structure, current implementation, API contracts, and available design references. Extend existing code where appropriate. Do not replace working code or restructure the project without a clear reason.

## 2. Technology stack

Use the following stack:

- React with the version supported by the selected Next.js release.
- Next.js App Router and TypeScript in strict mode.
- Redux Toolkit for global client state.
- React Redux for store integration.
- RTK Query for server-state fetching, caching, mutations, and invalidation, unless the existing architecture establishes another justified approach.
- Bootstrap for the required CSS framework.
- BEM naming conventions for custom CSS classes.
- Socket.IO Client for real-time communication.
- React Hook Form and Zod for form handling and validation when forms require them.
- A lightweight animation solution compatible with Next.js for route and component transitions.
- Jest or Vitest with React Testing Library for unit and component tests, using the tooling best supported by the repository.

Use compatible, stable dependency versions. Do not install multiple libraries that solve the same problem without a concrete reason.

## 3. Architecture and code organization

Organize the application by features rather than creating one large collection of unrelated components.

Suggested structure:

src/
  app/
    layout.tsx
    providers.tsx
    orders/
      page.tsx
    products/
      page.tsx
  components/
    layout/
      navigation-menu/
      top-menu/
    ui/
      modal/
      loader/
      error-state/
  features/
    orders/
      api/
      components/
      hooks/
      types/
    products/
      api/
      components/
      hooks/
      types/
  store/
    index.ts
    hooks.ts
  lib/
    api-client.ts
    socket.ts
    date-format.ts
    currency-format.ts
  styles/
    globals.scss

Treat this as a starting point, not a requirement to create empty folders. Keep related code together and introduce abstractions only when they provide a clear benefit.

Separate responsibilities:
- Route components compose page-level features.
- UI components handle presentation and user interaction.
- Feature modules contain domain-specific components and logic.
- API modules handle communication with the backend.
- Shared utilities contain reusable formatting and infrastructure logic.
- Redux contains shared client state, not every piece of data in the application.

Do not create giant components that mix fetching, rendering, formatting, socket lifecycle management, and business rules.

## 4. Next.js and React rules

- Use Server Components by default where they provide a real benefit.
- Use Client Components only when interactivity, Redux hooks, browser APIs, animations, or Socket.IO require them.
- Add "use client" at the smallest appropriate component boundary.
- Never access window, document, localStorage, or other browser-only APIs during server rendering.
- Avoid hydration mismatches, duplicated fetching, and unnecessary client-side JavaScript.
- Use the App Router for navigation.
- Keep page transitions compatible with App Router navigation and React component lifecycle.
- Use stable keys for rendered lists.
- Avoid unnecessary useEffect, useMemo, and useCallback. Introduce them when required for lifecycle correctness or when there is a measurable or defensible performance benefit.
- Do not suppress TypeScript errors to make the build pass.

## 5. State management

Use Redux Toolkit for shared client state and RTK Query for API-backed state.

Distinguish between:
- Server state: orders, products, loading states, API errors, cached responses.
- Shared client state: selected order ID, active UI filters when they must be shared, and other cross-component interface state.
- Local component state: temporary modal visibility, local input values, and purely presentational state.

Rules:
- Do not duplicate the same API entities in multiple slices.
- Do not store values that can be derived from existing state.
- Prefer storing selectedOrderId rather than duplicating the complete selected order object.
- Use selectors for derived values and calculations that belong to the client.
- Avoid prop drilling when shared state or a well-defined composition boundary is more appropriate.
- Do not use Redux as a replacement for all local React state.

The backend is the source of truth for persisted data. Never treat a successful local state update as proof that a server mutation succeeded.

## 6. API integration

- Integrate with the NestJS backend through documented REST endpoints.
- Keep API base URLs in environment variables.
- Use relative URLs where appropriate for a same-origin deployment.
- Define TypeScript DTO types that reflect the actual backend contract.
- Handle loading, success, empty, and error states explicitly.
- Display meaningful errors without exposing internal server details.
- Prevent duplicate submissions when a mutation is in progress.
- Invalidate or update RTK Query cache entries after successful mutations.
- Handle stale selections when an order is deleted or updated.
- Do not silently substitute hardcoded mock data for a failed API request.
- Do not invent endpoints, response shapes, or business rules. If a contract is missing, inspect the backend or document the assumption.

## 7. Required functionality

### Navigation

Implement a Navigation Menu with links to Orders and Products.

- Use Next.js navigation primitives.
- Indicate the active route.
- Support keyboard navigation and visible focus states.
- Keep navigation reusable across pages.

### TopMenu

Display the current date and time in the top-right area.

- Update the clock in real time.
- Clean up timers and subscriptions on unmount.
- Use a documented timezone and locale policy.
- Display the number of active application tabs using Socket.IO.
- Treat the counter as server-provided real-time state.
- Handle connection, disconnection, reconnection, and initial connection states.
- Do not increment or decrement the counter independently on the client.

### Orders

Display the list of orders with:
- Order name.
- Number of products.
- Creation date in two required formats.
- Total value in both required currencies.
- A deletion action.

Selecting an order opens its details panel next to the list. The panel must be closable.

The selected order must remain consistent with the current server data. If the selected order is deleted, clear the selection and close its panel.

Deletion must require explicit confirmation in a modal. On cancellation, do not issue a delete request. On success, update the UI and cache consistently. On failure, preserve the data and show an error.

Prevent accidental duplicate deletion requests.

### Products

Display products with:
- Product name.
- Product type.
- Warranty dates in the required formats.
- Price in the required currencies.
- Associated order name.

Implement a product-type filter using one select control.

The filter must work correctly with loading, empty, and error states. Prefer server-side filtering if the backend contract supports it; otherwise implement efficient client-side filtering over the cached dataset.

Keep the selected filter behavior consistent when navigating between pages, according to the product requirements.

## 8. Formatting and business logic

- Keep date and currency formatting outside presentation-heavy components.
- Use Intl.DateTimeFormat and Intl.NumberFormat where appropriate.
- Define currency codes, locales, timezones, and display formats explicitly.
- Do not assume that two currency values can be converted without a specified exchange-rate source and business rule.
- Do not scatter formatting logic throughout JSX.
- Treat missing, null, and invalid dates or prices safely.

## 9. Styling and responsive layout

- Follow the supplied reference screenshots as the primary visual specification.
- Use Bootstrap as required by the assessment.
- Use BEM for custom CSS class names.
- Avoid mixing unrelated styling methodologies.
- Keep reusable component styles scoped and predictable.
- Support desktop and smaller viewport widths.
- Ensure modal dialogs, navigation, tables or lists, and the order details panel remain usable on mobile.
- Implement route and component transitions without blocking interaction or introducing layout instability.
- Respect prefers-reduced-motion.
- Use semantic HTML, accessible labels, keyboard support, and sufficient visual contrast.

Do not invent visual requirements when reference screenshots or assets are missing. Ask for the missing reference or document the design assumption.

## 10. Real-time connection lifecycle

Create one shared Socket.IO client connection for the application rather than opening a connection in every component.

- Manage connection lifecycle in a dedicated provider, service, or hook.
- Avoid creating a new socket on every render.
- Remove listeners when their owner unmounts.
- Avoid duplicate listeners during React Strict Mode development.
- Handle transient disconnections and reconnection.
- Do not count a browser tab twice because of duplicate subscriptions.
- Do not make the client authoritative for the active-session count.
- Do not expose secrets through NEXT_PUBLIC environment variables.

## 11. Performance and Middle+ quality

- Keep client bundles small and avoid unnecessary client boundaries.
- Lazy-load genuinely expensive components where beneficial.
- Use dynamic imports only when they improve loading behavior.
- Avoid unnecessary re-renders and repeated expensive calculations.
- Use pagination or other appropriate rendering strategies if dataset size warrants it.
- Avoid premature optimization and unnecessary Web Workers or WebAssembly.
- Add tests for business-critical interactions and state transitions.
- Use linting, type checking, and production builds as quality gates.

## 12. Testing

Write tests for:
- Order rendering and derived totals.
- Product filtering.
- Order selection and panel closing.
- Delete confirmation, cancellation, success, and failure.
- Date and currency formatting.
- Loading, empty, and error states.
- Socket connection lifecycle and displayed session count.
- API integration and cache updates where applicable.

Mock network and socket dependencies at appropriate boundaries. Do not make unit tests dependent on a running production backend.

Use integration or end-to-end tests for important user workflows where practical.

## 13. Git, documentation, and delivery

- Make focused, logically grouped commits with meaningful messages.
- Do not commit secrets, .env files, build artifacts, or node_modules.
- Keep .env.example updated with safe placeholder values.
- Document setup, environment variables, commands, architecture, and backend connection settings.
- Ensure the frontend can run through the documented development and production workflows.
- Verify linting, TypeScript checks, tests, and production build before declaring completion.

## 14. Agent execution protocol

Before making changes:
1. Inspect the repository and existing implementation.
2. Identify the relevant feature and dependencies.
3. State a short implementation plan for non-trivial work.
4. Confirm any missing API contracts or business rules that materially affect correctness.

While working:
1. Implement the smallest complete solution.
2. Follow existing conventions unless they conflict with these rules.
3. Run the relevant checks after changes.
4. Fix regressions caused by the implementation.

After working:
1. Summarize changed files and architectural decisions.
2. Report commands and tests actually executed.
3. Report unresolved issues and assumptions explicitly.
4. Never claim a test, build, deployment, or integration succeeded unless it was actually verified.

Do not silently expand scope, introduce unrelated features, or rewrite the application merely to satisfy personal architectural preferences.