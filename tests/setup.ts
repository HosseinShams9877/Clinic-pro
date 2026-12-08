/**
 * tests/setup.ts — the single vitest setup file (vitest.config.ts setupFiles).
 *
 * Registers @testing-library/jest-dom matchers on the expect object so
 * component tests can assert `toBeInTheDocument()` and friends. Everything
 * else (globals like `describe`/`it`/`expect`) comes from vitest's
 * `globals: true` setting.
 *
 * Database (loan feature, 2026-11-18): set BEFORE any module imports, so
 * the Prisma singleton (which reads DATABASE_URL at construction) resolves
 * to the throwaway test database (prisma/test.db) rather than the dev
 * database. Tests that persist truncate their tables; the file is gitignored
 * alongside the dev db. This only runs under vitest, never in the app.
 */
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "file:./test.db";

import "@testing-library/jest-dom/vitest";

// Newer Node versions ship an experimental global `localStorage` that, without
// --localstorage-file, shadows (or leaves undefined) the jsdom one. Provide a
// plain in-memory Storage whenever the global is unusable so component tests
// that persist client-side behave the same on every Node version.
if (typeof globalThis.localStorage?.clear !== "function") {
  const store = new Map<string, string>();
  const memory = {
    get length() { return store.size; },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(String(key)) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    removeItem: (key: string) => { store.delete(String(key)); },
    setItem: (key: string, value: string) => { store.set(String(key), String(value)); },
  };
  Object.defineProperty(globalThis, "localStorage", { value: memory, configurable: true, writable: true });
}
