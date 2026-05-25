/**
 * APPROACH 6: Effect v4 — Data.TaggedEnum + Match
 *
 * `Data.TaggedEnum` generates a full ADT (Algebraic Data Type). The call to
 * `Data.taggedEnum<T>()` returns a Proxy with three sets of members:
 *
 *   Constructors:   ShapeCtors.Circle({ radius: 5 })
 *   Type guard:     ShapeCtors.$is("Circle")  → (x) => boolean
 *   Pattern match:  ShapeCtors.$match({ Circle: fn, Rectangle: fn, … })
 *
 * `$match` is a compact built-in exhaustive matcher provided by taggedEnum.
 * `Match.tag` from the Match module is an alternative with more combinators
 * (when, not, orElse, option, etc.).
 */

import { Data, Match } from "effect";

// ─── Define an ADT ─────────────────────────────────────────────────────────

type Shape = Data.TaggedEnum<{
  Circle: { radius: number };
  Rectangle: { width: number; height: number };
  Triangle: { base: number; height: number };
}>;

// taggedEnum returns a Proxy — destructure constructors + special $is/$match
const ShapeCtors = Data.taggedEnum<Shape>();
const { Circle, Rectangle, Triangle, $is, $match } = ShapeCtors;

// ─── Option A: $match — built-in exhaustive matcher ────────────────────────

/**
 * $match takes an object keyed by every tag in the union.
 * TypeScript reports a type error if any key is missing → exhaustive.
 * Each handler receives the narrowed variant type as its argument.
 */
const area = $match({
  Circle: ({ radius }) => Math.PI * radius ** 2,
  Rectangle: ({ width, height }) => width * height,
  Triangle: ({ base, height }) => 0.5 * base * height,
});

// ─── Option B: Match.tag — richer combinator API ───────────────────────────

/**
 * Match.tag from the Match module gives you the full pipeline API:
 * .when, .not, .option, .orElse, etc. Use it when you need guards or
 * to compose match steps with other Effect utilities.
 */
const perimeter = Match.type<Shape>().pipe(
  Match.tag("Circle", ({ radius }) => 2 * Math.PI * radius),
  Match.tag("Rectangle", ({ width, height }) => 2 * (width + height)),
  Match.tag("Triangle", ({ base, height }) => {
    const hypotenuse = Math.sqrt(base ** 2 + height ** 2);
    return base + height + hypotenuse;
  }),
  Match.exhaustive,
);

// ─── $is — type guard factory ──────────────────────────────────────────────

/**
 * $is("Tag") returns a proper boolean predicate usable in filter/find.
 * TypeScript narrows the type in the filtered array.
 */
function largestCircle(shapes: Shape[]): Shape | undefined {
  const isCircle = $is("Circle");
  return shapes
    .filter(isCircle) // type narrowed to Circle
    .sort((a, b) => b.radius - a.radius)[0];
}

// ─── Another ADT: payment methods ──────────────────────────────────────────

type Payment = Data.TaggedEnum<{
  Card: { last4: string; brand: "visa" | "mc" | "amex" };
  BankTransfer: { accountNumber: string; bankCode: string };
  Crypto: { currency: "BTC" | "ETH" | "USDC"; walletAddress: string };
  Cash: {};
}>;

const PaymentCtors = Data.taggedEnum<Payment>();
const { Card, BankTransfer, Crypto, Cash, $match: matchPayment, $is: isPaymentType } = PaymentCtors;

const describePayment = matchPayment({
  Card: ({ brand, last4 }) => `${brand.toUpperCase()} ****${last4}`,
  BankTransfer: ({ accountNumber }) => `Bank transfer to ${accountNumber}`,
  Crypto: ({ currency, walletAddress }) => `${currency} to ${walletAddress.slice(0, 8)}…`,
  Cash: () => "Cash payment",
});

const paymentFee = matchPayment({
  Card: ({ brand }) => (brand === "amex" ? 0.035 : 0.029),
  BankTransfer: () => 0.01,
  Crypto: () => 0.005,
  Cash: () => 0,
});

// ─── Demo ───────────────────────────────────────────────────────────────────

console.log("=== Data.TaggedEnum + Match ===");

const shapes: Shape[] = [
  Circle({ radius: 5 }),
  Rectangle({ width: 4, height: 6 }),
  Triangle({ base: 3, height: 4 }),
  Circle({ radius: 10 }),
  Circle({ radius: 2 }),
];

shapes.forEach((s) =>
  console.log(`${s._tag}: area=${area(s).toFixed(2)}  perimeter=${perimeter(s).toFixed(2)}`),
);

console.log();

const biggest = largestCircle(shapes);
// largestCircle returns Shape | undefined; use $is to narrow to the Circle variant
if (biggest && $is("Circle")(biggest)) console.log(`Largest circle radius: ${biggest.radius}`);

console.log();

// Demonstrate $is in a filter context
const circles = shapes.filter($is("Circle"));
console.log(
  `Found ${circles.length} circles with radii: ${circles.map((c) => c.radius).join(", ")}`,
);

console.log();

const payments: Payment[] = [
  Card({ last4: "4242", brand: "visa" }),
  BankTransfer({ accountNumber: "DE89370400440532013000", bankCode: "COBADEFFXXX" }),
  Crypto({ currency: "ETH", walletAddress: "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045" }),
  Cash(),
];

payments.forEach((p) =>
  console.log(`${describePayment(p)}  fee=${(paymentFee(p) * 100).toFixed(1)}%`),
);

console.log();

// Show $is can be used standalone
const digitalPayments = payments.filter(
  (p) => isPaymentType("Card")(p) || isPaymentType("Crypto")(p),
);
console.log(`Digital payments: ${digitalPayments.map(describePayment).join(", ")}`);
