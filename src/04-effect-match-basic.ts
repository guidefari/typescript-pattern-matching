/**
 * APPROACH 4: Effect v4 — Match module (basic)
 *
 * Effect ships a `Match` module that provides type-safe, exhaustive pattern
 * matching. It is designed to integrate naturally with Effect's data types
 * (Option, Either, Exit, Cause, etc.) but works with any discriminated union.
 *
 * Two entry points:
 *   Match.type<T>()      — build a matcher for a type (no value yet)
 *   Match.value(v)       — build a matcher around a concrete value
 *
 * Termination:
 *   .exhaustive()        — compile error if branches don't cover the type
 *   .orElse(fn)          — non-exhaustive, adds a catch-all
 *   .option              — returns Option<A> (Some if matched, None otherwise)
 *
 * Pattern predicates:
 *   .when(guard, fn)     — match when a type guard / predicate is true
 *   .with(pattern, fn)   — structural pattern (uses Effect's Schema-like patterns)
 *   .tag(tag, fn)        — match on `_tag` field (Effect convention)
 *   .not(pattern, fn)    — match when pattern does NOT match
 */

import { Match, Option } from "effect";

// ─── Domain ────────────────────────────────────────────────────────────────

type Shape =
  | { readonly _tag: "Circle"; readonly radius: number }
  | { readonly _tag: "Rectangle"; readonly width: number; readonly height: number }
  | { readonly _tag: "Triangle"; readonly base: number; readonly height: number };

type Result<A> =
  | { readonly _tag: "Ok"; readonly value: A }
  | { readonly _tag: "Err"; readonly error: string };

// ─── Example 1: Match.type — reusable matcher ──────────────────────────────

/**
 * Match.type<T>() creates a matcher that can be called as a function.
 * The shape is never bound at definition time — you pass the value when
 * you call the compiled matcher.
 */
const getArea = Match.type<Shape>().pipe(
  Match.tag("Circle", ({ radius }) => Math.PI * radius ** 2),
  Match.tag("Rectangle", ({ width, height }) => width * height),
  Match.tag("Triangle", ({ base, height }) => 0.5 * base * height),
  Match.exhaustive, // property, not a call
);

// getArea is now a plain function: (shape: Shape) => number
const shapes: Shape[] = [
  { _tag: "Circle", radius: 5 },
  { _tag: "Rectangle", width: 4, height: 6 },
  { _tag: "Triangle", base: 3, height: 8 },
];

// ─── Example 2: Match.value — inline matching ──────────────────────────────

function describeResult<A>(result: Result<A>): string {
  return Match.value(result).pipe(
    Match.tag("Ok", ({ value }) => `Success: ${JSON.stringify(value)}`),
    Match.tag("Err", ({ error }) => `Failure: ${error}`),
    Match.exhaustive,
  );
}

// ─── Example 3: Match.when — predicate-based matching ─────────────────────

/**
 * Match.when accepts any type guard or boolean predicate. TypeScript
 * narrows the type inside the handler based on the guard's return type.
 */
// Numeric range predicates can't be proven exhaustive statically, so use
// orElse as the final branch instead of exhaustive
const classifyNumber = Match.type<number>().pipe(
  Match.when(
    (n) => n < 0,
    (n) => `${n} is negative`,
  ),
  Match.when(
    (n) => n === 0,
    () => "zero",
  ),
  Match.orElse((n) => `${n} is positive`),
);

// ─── Example 4: Match.not — inverse matching ───────────────────────────────

type Color = "red" | "green" | "blue" | "yellow";

/**
 * Match.not(pattern, handler) matches everything EXCEPT the given pattern.
 * This is useful when you want to handle the "everything else" case with a
 * specific handler before falling through to orElse.
 */
// After the when() narrows away "blue" | "green", the remaining type is
// "red" | "yellow" — Match.not("blue") would reference a type no longer present.
// Use a second when() or orElse() for the remaining warm colors instead.
const isWarm = Match.type<Color>().pipe(
  Match.when(
    (c) => c === "blue" || c === "green",
    () => false,
  ),
  Match.orElse(() => true), // remaining: "red" | "yellow" → warm
);

// ─── Example 5: .option — safe matching without exhaustion ─────────────────

/**
 * .option returns Option.Some(result) if a branch matched, Option.None
 * otherwise. Useful when you only care about a subset of cases.
 */
const extractRadius = (shape: Shape): Option.Option<number> =>
  Match.value(shape).pipe(
    Match.tag("Circle", ({ radius }) => radius),
    Match.option,
  );

// ─── Demo ───────────────────────────────────────────────────────────────────

console.log("=== Effect Match (basic) ===");

shapes.forEach((s) => console.log(`${s._tag}: area=${getArea(s).toFixed(2)}`));

console.log();

const results: Result<unknown>[] = [
  { _tag: "Ok", value: { id: 1, name: "Alice" } },
  { _tag: "Err", error: "Not found" },
];
results.forEach((r) => console.log(describeResult(r)));

console.log();

[-3, 0, 7].forEach((n) => console.log(classifyNumber(n)));

console.log();

const colors: Color[] = ["red", "green", "blue", "yellow"];
colors.forEach((c) => console.log(`${c} is warm: ${isWarm(c)}`));

console.log();

shapes.forEach((s) => {
  const r = extractRadius(s);
  console.log(`${s._tag}: ${Option.isSome(r) ? `radius=${r.value}` : "no radius"}`);
});
