/**
 * APPROACH 1: assertNever — the foundational TypeScript pattern
 *
 * TypeScript narrows union types as you handle each branch. After all
 * valid cases are handled, the remaining type is `never`. Passing that
 * value to a function typed as `(x: never) => never` forces a compile
 * error if any branch was missed.
 *
 * This works with plain TypeScript — no libraries required.
 */

// ─── Domain ────────────────────────────────────────────────────────────────

type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "rectangle"; width: number; height: number }
  | { kind: "triangle"; base: number; height: number };

// ─── The helper ────────────────────────────────────────────────────────────

/**
 * assertNever is called in the `default` (or final `else`) branch.
 * Because every valid union member has been narrowed away, TypeScript
 * infers `x` as `never` at that point. If you add a new union member
 * without handling it, the narrowing fails and the compiler reports an
 * error here — at compile time, not runtime.
 */
function assertNever(x: never, message?: string): never {
  throw new Error(message ?? `Unhandled case: ${JSON.stringify(x)}`);
}

// ─── Usage with switch ──────────────────────────────────────────────────────

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      return Math.PI * shape.radius ** 2;
    case "rectangle":
      return shape.width * shape.height;
    case "triangle":
      return 0.5 * shape.base * shape.height;
    default:
      // Compile error if a new `kind` is added to Shape without a case here.
      return assertNever(shape);
  }
}

// ─── Usage with if/else chain ───────────────────────────────────────────────

function describe(shape: Shape): string {
  if (shape.kind === "circle") {
    return `Circle with radius ${shape.radius}`;
  } else if (shape.kind === "rectangle") {
    return `Rectangle ${shape.width}×${shape.height}`;
  } else if (shape.kind === "triangle") {
    return `Triangle base=${shape.base} height=${shape.height}`;
  } else {
    return assertNever(shape);
  }
}

// ─── Demo ───────────────────────────────────────────────────────────────────

const shapes: Shape[] = [
  { kind: "circle", radius: 5 },
  { kind: "rectangle", width: 4, height: 6 },
  { kind: "triangle", base: 3, height: 8 },
];

console.log("=== assertNever pattern ===");
for (const s of shapes) {
  console.log(`area=${area(s).toFixed(2)}  desc="${describe(s)}"`);
}
