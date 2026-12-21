# azh-ts-toolkit

A tiny, dependency-free TypeScript toolkit for validating and coercing single values, with primitive type guards as the foundation. Zero runtime dependencies, ships as TypeScript source, runs on Node ≥ 26 (native type stripping).

## Install

```sh
pnpm add github:aliaksandrZh/azh-ts-toolkit
```

The package ships TypeScript source; run your project with a TS-capable loader (e.g. `tsx`) or a bundler (Vite, esbuild) — plain `node` does not execute TS from `node_modules`.

## Usage

The package exposes three entry points: `azh-ts-toolkit/utils`, `azh-ts-toolkit/validation`, and the root `azh-ts-toolkit` (everything from both).

### utils — primitive guards and types

```ts
import { isPrimitive, isNoneEmptyPrimitive } from "azh-ts-toolkit/utils";

isPrimitive(null);          // true
isPrimitive("42");          // true
isPrimitive({});            // false
isNoneEmptyPrimitive("");   // false (empty string is not non-empty)
isNoneEmptyPrimitive(0);    // true
```

Types: `Primitive` (`string | number | boolean | null | undefined`), `NonEmptyPrimitive`, and `Brand<T, TBrand>` for nominal typing.

### validation — check and coerce single values

```ts
import { validate } from "azh-ts-toolkit/validation";

validate("42", "port").asNumber().positive(); // 42
validate("true").asBool();                    // true
validate("dev", "env").asEnum(["dev", "prod"] as const); // "dev"
```

- Coercion, not type-checking: `"42"` → `42`, `"true"` → `true`.
- Failed checks throw `Error` with the label in the message.
- `nonEmpty()` rejects missing values (`null`, `undefined`) and empty strings.
- `asNumber()` returns `{ positive, negative }` for chained range checks.
- `asEnum(choices)` narrows the result to the literal union of `choices`.

### validation — never throw

`validateSafe` mirrors `validate` but returns `null` on any failed step instead of throwing:

```ts
import { validateSafe } from "azh-ts-toolkit/validation";

validateSafe("abc").asNumber().positive(); // null
validateSafe("-1").asNumber().positive();  // null
validateSafe("1").asNumber().positive();   // 1
```

### validation — extract from records

`read` looks up a key in a record and hands it to validation. It decides presence via `required()` or `default()`, and labels failures with the key:

```ts
import { read } from "azh-ts-toolkit/validation";

const config = { port: "8080", env: "dev" };

read(config, "port").required().asNumber().positive(); // 8080
read(config, "host").required();                       // throws: Missing required value: host
read(config, "retries").default(3).asNumber().positive(); // 3 (fallback validated too)
```

## API reference

| Entry point | Exports |
| --- | --- |
| `azh-ts-toolkit/utils` | `isPrimitive`, `isNoneEmptyPrimitive`, types `Brand`, `Primitive`, `NonEmptyPrimitive` |
| `azh-ts-toolkit/validation` | `read`, `validate`, `validateSafe`, types `Readable`, `Validator`, `SafeValidator`, `NumberValidator`, `SafeNumberValidator` |
| `azh-ts-toolkit` | everything from both |

## Development

```sh
pnpm install
pnpm typecheck   # tsc --noEmit
pnpm test        # vitest run
pnpm test:watch
```

Requires Node ≥ 26 and pnpm 12.
