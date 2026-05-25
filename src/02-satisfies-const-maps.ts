/**
 * APPROACH 2: Exhaustive record / lookup table + `satisfies`
 *
 * Instead of a switch, map every union member to a value or function in a
 * plain object. TypeScript's `satisfies` operator (TS 4.9+) verifies that
 * every key in the union is present without widening the type, giving you
 * exhaustion checking at the definition site rather than at every call site.
 *
 * Best for: mapping a union to static data, labels, configs, or simple
 * transformations where all branches have the same shape.
 */

// ─── Domain ────────────────────────────────────────────────────────────────

type Status = "idle" | "loading" | "success" | "error";

// ─── Exhaustive record with `satisfies` ────────────────────────────────────

/**
 * `satisfies Record<Status, …>` guarantees every Status key is present.
 * Adding a new Status without updating this object is a compile error.
 * The `as const` preserves literal types on the values.
 */
const statusLabel = {
  idle: "Waiting…",
  loading: "Loading…",
  success: "Done!",
  error: "Something went wrong",
} as const satisfies Record<Status, string>;

const statusColor = {
  idle: "#888",
  loading: "#06b",
  success: "#080",
  error: "#c00",
} as const satisfies Record<Status, string>;

// ─── With function values ───────────────────────────────────────────────────

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const methodHasBody = {
  GET: false,
  POST: true,
  PUT: true,
  PATCH: true,
  DELETE: false,
} as const satisfies Record<HttpMethod, boolean>;

// A handler map — each function must accept the same argument type
type ApiRequest = { method: HttpMethod; path: string; body?: unknown };

const methodHandler = {
  GET: (req: ApiRequest) => `Fetching ${req.path}`,
  POST: (req: ApiRequest) => `Creating resource at ${req.path}`,
  PUT: (req: ApiRequest) => `Replacing resource at ${req.path}`,
  PATCH: (req: ApiRequest) => `Patching resource at ${req.path}`,
  DELETE: (req: ApiRequest) => `Deleting ${req.path}`,
} as const satisfies Record<HttpMethod, (req: ApiRequest) => string>;

function handleRequest(req: ApiRequest): string {
  return methodHandler[req.method](req);
}

// ─── Demo ───────────────────────────────────────────────────────────────────

console.log("=== satisfies + lookup table ===");

const statuses: Status[] = ["idle", "loading", "success", "error"];
for (const s of statuses) {
  console.log(`${s}: label="${statusLabel[s]}"  color="${statusColor[s]}"`);
}

console.log();
const requests: ApiRequest[] = [
  { method: "GET", path: "/users" },
  { method: "POST", path: "/users", body: { name: "Alice" } },
  { method: "DELETE", path: "/users/42" },
];
for (const req of requests) {
  console.log(`hasBody=${methodHasBody[req.method]}  action="${handleRequest(req)}"`);
}
