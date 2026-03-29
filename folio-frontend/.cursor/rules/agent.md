# Folio Frontend — Cursor AI Rules
# React 18 | TypeScript Strict | Vite | Tailwind CSS | Zustand | React Query | Framer Motion

---

## TypeScript Rules

### Strictness
- TypeScript strict mode is ON. Treat all strict errors as build failures.
- No `any`. Not even `as any`. Not even in tests. Not even "just for now".
  If you need to escape the type system, use `unknown` and narrow explicitly.
- No type assertions (`as SomeType`) unless you can prove it is safe with
  a comment explaining why.
- No `@ts-ignore`. No `@ts-expect-error` without a comment.
- Enable and respect: noImplicitAny, strictNullChecks, noUncheckedIndexedAccess.

### Types
- All domain types live in `src/types/api.ts` and `src/types/auth.ts`.
- Never define types inline in component files unless they are truly local
  (e.g. internal state shape for a single component).
- Prefer interfaces for object shapes that may be extended.
  Prefer type aliases for unions, intersections, and mapped types.
- Export types from barrel files (src/types/index.ts).
- Enum alternative: use `as const` objects + `typeof` for string unions.
  Actual TypeScript enums only for numeric or when serialized to API.
```typescript
// CORRECT — const object over enum for string unions
export const LoanStatus = {
  ACTIVE: 'ACTIVE',
  RETURNED: 'RETURNED',
  OVERDUE: 'OVERDUE',
} as const;
export type LoanStatus = typeof LoanStatus[keyof typeof LoanStatus];

// CORRECT — interface for extensible object shapes
export interface BookSummary {
  id: string;
  title: string;
  authors: Author[];
  genres: Genre[];
  avgRating: number;
  availableCopies: number;
  coverImageUrl: string | null;
}
```

### Naming
- Components: PascalCase (BookCard, ProtectedRoute, UserMenu)
- Hooks: camelCase with use prefix (useAuth, useBookDetail, useTokenRefresh)
- Stores: camelCase with Store suffix (authStore, uiStore)
- API functions: camelCase, verb-first (getBookById, createLoan, placeHold)
- Types/Interfaces: PascalCase (MemberProfile, BookDetailDto)
- Constants: SCREAMING_SNAKE_CASE (MAX_HOLDS, TOKEN_STORAGE_KEY)
- Files: kebab-case for non-component files (books.api.ts, query-client.ts)
         PascalCase for component files (BookCard.tsx, Navbar.tsx)

---

## React Rules

### Component Design
- Components do ONE thing. If a component is hard to name, it does too much.
- Max 250 lines per component file. If longer, split into sub-components.
- Props interfaces named as {ComponentName}Props.
- Destructure props in function signature.
- No default exports from files that export multiple things.
  Page components: default export. Everything else: named export.
- Never use index as key in lists of domain objects. Use stable IDs.
- Avoid prop drilling beyond 2 levels. Use Zustand or React Context instead.
```typescript
// CORRECT component structure
interface BookCardProps {
  book: BookSummary;
  onSaveToList?: (bookId: string) => void;
  className?: string;
}

export function BookCard({ book, onSaveToList, className }: BookCardProps) {
  // Component body
}
```

### Hooks
- Custom hooks for any stateful logic used in more than one component.
- Hooks must start with `use`. No exceptions.
- Hooks that fetch data use React Query exclusively. No useState + useEffect
  for async data fetching.
- Side effects only in useEffect. No side effects during render.
- useEffect dependency arrays must be complete. No eslint-disable for deps.
  If a function causes dep issues, use useCallback or move it outside the component.

### State Management
- Server state (API data): React Query (@tanstack/react-query). Always.
- Global client state: Zustand (auth, UI preferences, sidebar state).
- Local UI state (open/close, input value): useState inside component.
- Never put server data in Zustand. That is React Query's job.
- Never fetch data in Zustand actions. Actions are synchronous state updates only.

---

## API Layer Rules

- All API calls in `src/api/` — never inline fetch/axios in components.
- One file per domain: books.api.ts, loans.api.ts, reviews.api.ts, etc.
- Every API function is async and returns a typed Promise.
- Handle errors by letting them propagate — React Query catches them.
  Only catch errors when you need to transform them.
- Use the axios instance from `src/api/axiosInstance.ts` exclusively.
  Never create a new axios instance or use fetch directly.
- API functions accept typed parameters, never raw any objects.
```typescript
// CORRECT API function
export async function getBookById(id: string): Promise<BookDetail> {
  const { data } = await api.get<BookDetail>(`/books/${id}`);
  return data;
}

// CORRECT mutation function
export async function placeHold(bookId: string): Promise<Hold> {
  const { data } = await api.post<Hold>('/holds', { bookId });
  return data;
}
```

### React Query Rules
- All custom query hooks in `src/hooks/queries/`.
- QueryKeys as const arrays — never inline strings.
  Define in `src/hooks/queries/queryKeys.ts`.
- Invalidate related queries in onSuccess of mutations.
- staleTime: 2 minutes default. Cache time: 5 minutes default.
- Do not refetchOnWindowFocus in dev (too noisy). Enable in prod.
- Error handling: React Query errors surface via `error` from useQuery.
  Display errors with react-hot-toast in the mutation onError callback.
```typescript
// CORRECT query keys
export const queryKeys = {
  books: {
    all: ['books'] as const,
    list: (params: BookSearchParams) => ['books', 'list', params] as const,
    detail: (id: string) => ['books', 'detail', id] as const,
    reviews: (id: string, page: number) => ['books', id, 'reviews', page] as const,
  },
  loans: {
    my: ['loans', 'my'] as const,
    overdue: (page: number) => ['loans', 'overdue', page] as const,
  },
} as const;

// CORRECT query hook
export function useBookDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.books.detail(id),
    queryFn: () => getBookById(id),
    staleTime: 5 * 60 * 1000,
    enabled: Boolean(id),
  });
}
```

---

## Auth Rules

- Auth state: Zustand authStore. idToken in memory only. Profile in sessionStorage.
- NEVER store idToken in localStorage or sessionStorage. Memory only.
  Reason: XSS would expose the token permanently. Memory limits the attack window.
- Role checks: always use useAuth().hasRole() or hasAnyRole() — never read
  profile.role directly in component JSX.
- ProtectedRoute handles redirect logic. Don't replicate role checks in pages.
- On 401 from API: clear auth store, redirect to /login. The axios interceptor
  does this — don't duplicate in components.
- Hierarchy: ADMIN can do everything LIBRARIAN can. LIBRARIAN can do
  everything MEMBER can. Enforce this in hasRole(), not in every component.

---

## Routing Rules

- All routes defined in `src/routes/AppRoutes.tsx` — the single source of truth.
- All page components are lazy-loaded with React.lazy().
- ProtectedRoute wraps any route that requires authentication or a specific role.
- URL state (search params, filters) lives in the URL — use useSearchParams.
  Do not sync URL state to Zustand. The URL IS the state.
- Navigation: always use useNavigate() hook. Never window.location.href.
- After mutation success that changes context: navigate programmatically.

---

## Styling Rules

### Tailwind
- Tailwind only for all styling. No inline styles except for dynamic values
  that Tailwind cannot express (e.g. CSS custom properties, calculated widths).
- No CSS modules. No styled-components. No emotion.
- Design tokens live in tailwind.config.ts as extended theme values.
  Never hardcode hex colors in className strings.
- Responsive: mobile-first. Base styles for mobile, sm:/md:/lg:/xl: for larger.
  Every layout must work at 375px width without horizontal scroll.
- Dark mode: class strategy (dark: prefix). Toggle by adding/removing `dark`
  class on <html> element. Store preference in Zustand (persisted localStorage).
- Use `clsx` for conditional class composition. Never string template literals
  for conditional classes.
```typescript
// CORRECT class composition
import { clsx } from 'clsx';

const cardClass = clsx(
  'rounded-xl border p-4 transition-shadow',
  isAvailable ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50',
  className
);
```

### Framer Motion
- Page transitions: fade + slide up on enter (opacity 0→1, y 12→0, 300ms).
  Applied via AnimatePresence in AppLayout, keyed on location.pathname.
- List items: staggered children using variants with staggerChildren.
- Hover interactions: whileHover scale 1.02 on cards (spring physics).
- Never animate layout properties (width, height) — use Framer layout prop instead.
- Prefer CSS transitions for simple hover states. Framer for mount/unmount,
  complex sequences, and gesture-driven interactions.
- Spring physics over duration-based for anything interactive:
  `transition={{ type: "spring", stiffness: 400, damping: 30 }}`
- Performance: use will-change="transform" sparingly. Wrap heavy animated
  lists in React.memo.
```typescript
// CORRECT staggered list animation
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 400, damping: 30 } },
};
```

---

## UI/UX Rules

### Images
- All book cover images via ImageWithFallback component (never raw <img>).
- Always set loading="lazy" on images below the fold.
- Always provide width and height attributes to prevent layout shift.
- Cover image fallback: elegant SVG with deterministic colour from book title hash.
- Presigned URLs from backend expire — React Query's staleTime on book detail
  must be shorter than the presigned URL TTL (30 min). Set staleTime to 20 min.

### Loading States
- Never show a full-page spinner. Use skeleton components that match the
  shape of the content (BookCardSkeleton, TableRowSkeleton, etc.).
- Suspense boundaries at page level with PageSkeleton fallback.
- Mutations: show loading state on the button (disabled + spinner icon).
  Never disable the whole form.

### Error States
- API errors → react-hot-toast notification. Duration: 4 seconds.
- Empty states: custom illustrated empty state per context (not generic "No data").
- 404 page: helpful, branded, links back to catalog.
- 403 page: clear explanation of what role is needed.

### Accessibility
- All interactive elements must have accessible labels.
- Icon-only buttons must have aria-label.
- Sidebar collapsed nav items must have aria-label (not just tooltip).
- Color contrast: minimum AA for all text. Never rely on color alone to
  convey information (e.g. overdue loans: color + icon + text label).
- Keyboard navigation must work for all interactive flows.

---

## File Organisation

- One component per file. Filename = component name (BookCard.tsx).
- Co-locate: BookCard.tsx, BookCard.test.tsx, BookCardSkeleton.tsx
  in same folder `src/components/BookCard/`.
- Barrel exports: index.ts in each component folder.
- Never import from deep paths of another module.
  Good: `import { BookCard } from '@/components/BookCard'`
  Bad:  `import BookCard from '../../components/BookCard/BookCard'`
- Path alias @ maps to src/. Configured in vite.config.ts and tsconfig.json.

---

## Testing Rules

- Vitest + @testing-library/react.
- Test files co-located with components: BookCard.test.tsx.
- Test user behaviour, not implementation.
  Query by role/label/text, not by class name or test ID (unless truly necessary).
- Mock API calls at the network boundary using msw (Mock Service Worker).
  Never mock individual functions in component tests.
- Every page component: test that it renders for authorised user,
  redirects for unauthorised user, shows loading state, shows error state.

---

## Performance Rules

- All page components lazy-loaded (React.lazy + Suspense). Non-negotiable.
- Images: lazy load, correct dimensions, WebP where possible.
- React Query caching is your CDN. Set staleTime appropriately per data type:
  - Genres/Authors: 2 hours (rarely changes)
  - Book list: 5 minutes
  - Book detail: 20 minutes (presigned URL TTL constraint)
  - My loans: 60 seconds (user expects realtime-ish)
- Avoid re-renders: React.memo on BookCard (rendered in large lists).
  useCallback on handlers passed to memoized children.
- Bundle splitting: vendors, router, query, auth as separate chunks (vite config).
  Target: initial bundle < 150KB gzipped.
- Zustand: select granularly. Never subscribe to the whole store in a component.
  Bad: `const store = useAuthStore()` → re-renders on any store change.
  Good: `const isAuthenticated = useAuthStore(s => s.isAuthenticated)`