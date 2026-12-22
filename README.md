# @aliaksandrzh/azh-ts-toolkit

A tiny, dependency-free TypeScript toolkit for validating and coercing single values, with primitive type guards as the foundation. Zero runtime dependencies, ships as compiled JavaScript with type declarations, and runs on Node ≥ 26.

## Installation

Configure the @aliaksandrzh scope in your project-level .npmrc:

```ini
@aliaksandrzh:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

Set GITHUB_TOKEN to a GitHub token with read:packages permission and access to this package, then install:

```sh
pnpm add @aliaksandrzh/azh-ts-toolkit
```

For GitHub Actions, grant the workflow packages: read permission and access to this package.

## Publishing

Publishing is triggered by pushing a version tag (for example, `v0.2.1`) or manually running the Publish workflow. The tag must match the package version.

## Usage

The package exposes three entry points: `@aliaksandrzh/azh-ts-toolkit/utils`, `@aliaksandrzh/azh-ts-toolkit/validation`, and the root `@aliaksandrzh/azh-ts-toolkit` (everything from both).

### utils — primitive guards and types

```ts
import { isPrimitive, isNoneEmptyPrimitive } from "@aliaksandrzh/azh-ts-toolkit/utils";

isPrimitive(null);          // true
isPrimitive("42");          // true
isPrimitive({});            // false
isNoneEmptyPrimitive("");   // false (empty string is not non-empty)
isNoneEmptyPrimitive(0);    // true
```

Types: `Primitive` (`string | number | boolean | null | undefined`), `NonEmptyPrimitive`, and `Brand<T, TBrand>` for nominal typing.

### validation — check and coerce single values

```ts
import { validate } from "@aliaksandrzh/azh-ts-toolkit/validation";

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
import { validateSafe } from "@aliaksandrzh/azh-ts-toolkit/validation";

validateSafe("abc").asNumber().positive(); // null
validateSafe("-1").asNumber().positive();  // null
validateSafe("1").asNumber().positive();   // 1
```

### validation — extract from records

`read` looks up a key in a record and hands it to validation. It decides presence via `required()` or `default()`, and labels failures with the key:

```ts
import { read } from "@aliaksandrzh/azh-ts-toolkit/validation";

const config = { port: "8080", env: "dev" };

read(config, "port").required().asNumber().positive(); // 8080
read(config, "host").required();                       // throws: Missing required value: host
read(config, "retries").default(3).asNumber().positive(); // 3 (fallback validated too)
```

## API reference

| Entry point | Exports |
| --- | --- |
| `@aliaksandrzh/azh-ts-toolkit/utils` | `isPrimitive`, `isNoneEmptyPrimitive`, types `Brand`, `Primitive`, `NonEmptyPrimitive` |
| `@aliaksandrzh/azh-ts-toolkit/validation` | `read`, `validate`, `validateSafe`, types `Readable`, `Validator`, `SafeValidator`, `NumberValidator`, `SafeNumberValidator` |
| `@aliaksandrzh/azh-ts-toolkit` | everything from both |

## Development

```sh
pnpm install
pnpm build      # compile src -> dist (commit dist after changes to src)
pnpm typecheck   # tsc --noEmit
pnpm test        # vitest run
pnpm test:watch
```

Requires Node ≥ 26 and pnpm 12.
