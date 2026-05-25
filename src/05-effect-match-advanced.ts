/**
 * APPROACH 5: Effect v4 — Match with Effect data types
 *
 * Effect v4 beta brings some API changes:
 *   - `Either` is gone; replaced by `Result` (tags: "Success" | "Failure")
 *   - `Option` remains unchanged (tags: "Some" | "None")
 *   - `Cause` is now a struct with a `failures` array, not a tagged union
 *     — use Cause.match() helper instead of Match.tag on Cause directly
 *
 * This file demonstrates matching all three, plus Match inside Effect.gen.
 */

import { Match, Option, Result, Cause, Effect } from "effect";

// ─── 1. Matching Option<A> ─────────────────────────────────────────────────

type User = { id: number; name: string; role: "admin" | "user" };

/**
 * Option uses _tag: "Some" | "None" in v4 — Match.tag works directly.
 */
function greetUser(maybeUser: Option.Option<User>): string {
  return Match.value(maybeUser).pipe(
    Match.tag("Some", ({ value: user }) =>
      user.role === "admin" ? `Hello, Admin ${user.name}!` : `Hello, ${user.name}!`,
    ),
    Match.tag("None", () => "Hello, guest!"),
    Match.exhaustive,
  );
}

// ─── 2. Matching Result<A, E> (replaces Either in Effect v4) ───────────────

type ParseError = { _tag: "ParseError"; input: string; expected: string };
type ValidationError = { _tag: "ValidationError"; field: string; message: string };
type AppError = ParseError | ValidationError;

/**
 * Result uses _tag: "Success" | "Failure" in v4.
 * `Result.succeed(value)` → { _tag: "Success", value }
 * `Result.fail(error)`    → { _tag: "Failure", failure }
 */
function formatResult(result: Result.Result<User, AppError>): string {
  return Match.value(result).pipe(
    Match.tag("Success", ({ success: user }) => `User ${user.id}: ${user.name}`),
    Match.tag("Failure", ({ failure: err }) =>
      Match.value(err).pipe(
        Match.tag(
          "ParseError",
          ({ input, expected }) => `Parse failed — got "${input}", expected ${expected}`,
        ),
        Match.tag(
          "ValidationError",
          ({ field, message }) => `Validation failed on "${field}": ${message}`,
        ),
        Match.exhaustive,
      ),
    ),
    Match.exhaustive,
  );
}

// ─── 3. Matching Cause<E> reasons ─────────────────────────────────────────

/**
 * In Effect v4, Cause has been redesigned from a recursive tree to a flat
 * structure: { _id: "Cause", failures: Array<Reason> }
 *
 * Each `Reason` is a tagged union: { _tag: "Fail" | "Die" | "Interrupt" }
 * These map perfectly to Match.tag.
 *
 * Utility predicates (Cause.hasFails, Cause.hasDies) let you check the
 * overall cause, while Cause.toJSON().failures lets you match each reason.
 */
type CauseReason =
  | { _tag: "Fail"; error: string }
  | { _tag: "Die"; defect: unknown }
  | { _tag: "Interrupt" };

const describeReason = Match.type<CauseReason>().pipe(
  Match.tag("Fail", ({ error }) => `expected error: "${error}"`),
  Match.tag("Die", ({ defect }) => `unexpected defect: ${String(defect)}`),
  Match.tag("Interrupt", () => "interrupted"),
  Match.exhaustive,
);

function describeCause(cause: Cause.Cause<string>): string {
  const json = (cause as unknown as { toJSON(): { failures: CauseReason[] } }).toJSON();
  if (json.failures.length === 0) return "no error";
  return json.failures.map(describeReason).join(", ");
}

// ─── 4. Match inside Effect.gen pipeline ───────────────────────────────────

/**
 * Match matchers compiled with .exhaustive are plain functions — they
 * compose naturally inside Effect.gen. If a handler returns an Effect,
 * yield it to get the inner value.
 */
type SizedShape =
  | { _tag: "Small"; area: number }
  | { _tag: "Medium"; area: number }
  | { _tag: "Large"; area: number };

const labelShape = Match.type<SizedShape>().pipe(
  Match.tag("Small", ({ area }) => Effect.succeed(`small (${area.toFixed(1)})`)),
  Match.tag("Medium", ({ area }) => Effect.succeed(`medium (${area.toFixed(1)})`)),
  Match.tag("Large", ({ area }) => Effect.succeed(`large (${area.toFixed(1)})`)),
  Match.exhaustive,
);

const program = Effect.gen(function* () {
  const shapes: SizedShape[] = [
    { _tag: "Small", area: 4.2 },
    { _tag: "Medium", area: 55.0 },
    { _tag: "Large", area: 312.8 },
  ];
  const labels = yield* Effect.all(shapes.map(labelShape));
  return labels;
});

// ─── Demo ───────────────────────────────────────────────────────────────────

console.log("=== Effect Match (advanced) ===");

const userOptions: Option.Option<User>[] = [
  Option.some({ id: 1, name: "Alice", role: "admin" }),
  Option.some({ id: 2, name: "Bob", role: "user" }),
  Option.none(),
];
userOptions.forEach((u) => console.log(greetUser(u)));

console.log();

const results: Result.Result<User, AppError>[] = [
  Result.succeed({ id: 3, name: "Carol", role: "user" }),
  Result.fail({ _tag: "ParseError", input: "abc", expected: "number" }),
  Result.fail({ _tag: "ValidationError", field: "email", message: "invalid format" }),
];
results.forEach((r) => console.log(formatResult(r)));

console.log();

const causes: Cause.Cause<string>[] = [
  Cause.empty,
  Cause.fail("something went wrong"),
  Cause.die(new TypeError("unexpected null")),
  // v4: Cause.combine merges two causes into one flat list of failures
  Cause.combine(Cause.fail("first error"), Cause.fail("second error")),
];
causes.forEach((c) => console.log(describeCause(c)));

console.log();

const shapeLabels = Effect.runSync(program);
shapeLabels.forEach((label) => console.log(`Shape is ${label}`));
