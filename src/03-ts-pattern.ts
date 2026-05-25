/**
 * APPROACH 3: ts-pattern
 *
 * ts-pattern is a dedicated pattern matching library for TypeScript.
 * It supports deep structural patterns, guards, wildcards, and exhaustion
 * checking — much closer to ML-style pattern matching than a switch statement.
 *
 * Key API:
 *   match(value)
 *     .with(pattern, handler)   — structural pattern (nested objects, arrays)
 *     .when(guard, handler)     — boolean predicate
 *     .otherwise(handler)       — catch-all (non-exhaustive)
 *     .exhaustive()             — compile error if any case is unhandled
 *     .run()                    — execute and return result
 */

import { match, P } from "ts-pattern";

// ─── Domain ────────────────────────────────────────────────────────────────

type NetworkState =
  | { status: "idle" }
  | { status: "loading"; progress: number }
  | { status: "success"; data: { users: string[] } }
  | { status: "error"; code: number; message: string };

type Expr =
  | { type: "num"; value: number }
  | { type: "add"; left: Expr; right: Expr }
  | { type: "mul"; left: Expr; right: Expr }
  | { type: "neg"; operand: Expr };

// ─── Example 1: discriminated union — exhaustive ────────────────────────────

function renderState(state: NetworkState): string {
  // .exhaustive() makes the compiler verify all union members are covered.
  return match(state)
    .with({ status: "idle" }, () => "Ready")
    .with({ status: "loading" }, ({ progress }) => `Loading ${progress}%`)
    .with({ status: "success" }, ({ data }) => `Got ${data.users.length} users`)
    .with({ status: "error" }, ({ code, message }) => `Error ${code}: ${message}`)
    .exhaustive();
}

// ─── Example 2: nested / recursive patterns ────────────────────────────────

function evaluate(expr: Expr): number {
  return match(expr)
    .with({ type: "num" }, ({ value }) => value)
    .with({ type: "add" }, ({ left, right }) => evaluate(left) + evaluate(right))
    .with({ type: "mul" }, ({ left, right }) => evaluate(left) * evaluate(right))
    .with({ type: "neg" }, ({ operand }) => -evaluate(operand))
    .exhaustive();
}

// ─── Example 3: P.union, P.when, wildcards ─────────────────────────────────

type Role = "admin" | "editor" | "viewer" | "guest";

function permissions(role: Role): string[] {
  return (
    match(role)
      // P.union matches any of the given literals
      .with(P.union("admin", "editor"), (r) =>
        r === "admin" ? ["read", "write", "delete", "admin"] : ["read", "write"],
      )
      .with("viewer", () => ["read"])
      .with("guest", () => [])
      .exhaustive()
  );
}

// ─── Example 4: matching tuples — state machine transition ─────────────────

type TrafficLight = "red" | "yellow" | "green";

function nextLight(current: TrafficLight, emergencyMode: boolean): TrafficLight {
  // Cast needed: ts-pattern widens string literals to string without explicit type
  return match<[TrafficLight, boolean], TrafficLight>([current, emergencyMode])
    .with([P.any, true], () => "red") // emergency → always red
    .with(["red", false], () => "green")
    .with(["green", false], () => "yellow")
    .with(["yellow", false], () => "red")
    .exhaustive();
}

// ─── Example 5: P.when — numeric guards ────────────────────────────────────

function classify(n: number): string {
  // P.when guards can't be proven exhaustive by the type system, so we use
  // .otherwise as the final fallback instead of .exhaustive()
  return match(n)
    .with(
      P.when((x) => x < 0),
      () => "negative",
    )
    .with(0, () => "zero")
    .with(
      P.when((x) => x > 0 && x <= 10),
      () => "small positive",
    )
    .otherwise(() => "large positive");
}

// ─── Demo ───────────────────────────────────────────────────────────────────

console.log("=== ts-pattern ===");

const states: NetworkState[] = [
  { status: "idle" },
  { status: "loading", progress: 42 },
  { status: "success", data: { users: ["Alice", "Bob"] } },
  { status: "error", code: 503, message: "Service unavailable" },
];
states.forEach((s) => console.log(renderState(s)));

console.log();

const expr: Expr = {
  type: "add",
  left: { type: "mul", left: { type: "num", value: 3 }, right: { type: "num", value: 4 } },
  right: { type: "neg", operand: { type: "num", value: 2 } },
};
console.log(`(3 * 4) + (-2) = ${evaluate(expr)}`);

console.log();

const roles: Role[] = ["admin", "editor", "viewer", "guest"];
roles.forEach((r) => console.log(`${r}: [${permissions(r).join(", ")}]`));

console.log();

const sequence: TrafficLight[] = ["red", "green", "yellow", "red"];
sequence.forEach((light) => console.log(`${light} → ${nextLight(light, false)}`));

console.log();

[-5, 0, 7, 42].forEach((n) => console.log(`classify(${n}) = ${classify(n)}`));
