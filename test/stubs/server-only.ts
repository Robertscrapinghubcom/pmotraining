/**
 * Test stub for the `server-only` marker package.
 *
 * Its real entrypoint throws by design — Next.js swaps it for a no-op via the
 * "react-server" export condition, which Vitest does not apply. Aliasing to
 * this empty module lets server modules be imported under test. The package's
 * own `empty.js` is not reachable as a subpath export, hence a local stub.
 */
export {};
