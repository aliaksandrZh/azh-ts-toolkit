# Separate value validation from record extraction

The validation package previously exposed only key-first lookups (`getConfig(key, options)`), welding record lookup into the validation core and making the package config-specific. We decided on two layers: a core `validate(value)` that validates and coerces a single value with no knowledge of records, and a thin `read(record, key)` extraction layer on top that handles lookup and presence (`required`/`default`) and delegates to the core with the key as label. Presence semantics (missing, required, defaults) are extraction concerns; coercion and constraints are value concerns.

## Considered Options

- **Key-first single layer** (the original API, renamed): rejected because the key→record lookup stays inside the validation core, which is exactly the coupling we wanted gone.
- **Schema-first shape validation** (zod-lite style): rejected as out of scope — a different library with error aggregation and field descriptors; revisit only if a real caller needs whole-shape parsing.
- **`getEnv` helper**: dropped. `read(process.env, key)` is already the one-line adapter.

## Consequences

- Values can be validated anywhere (function arguments, API payloads), not just configs.
- Presence/default logic can only be expressed through `read`; a bare `validate` call always has a value in hand.
- Failures throw; safe validation is a separate entry point, not a chainable mode.
