# Missing means undefined only; empty values are a value-layer concern

In the old config API, `required()` threw and `default()` fell back on anything falsy — an empty string or null counted as "missing". We decided missing is *only* undefined: `required()` throws and `default()` falls back exclusively when the value is absent from the source. Null and empty strings are present-but-bad values, rejected at the value layer by the `nonEmpty` check rather than silently treated as absent.

## Considered Options

- **Empty-means-missing** (the old behavior): rejected because it conflates "not provided" with "provided as empty", which are different facts a caller may need to distinguish.

## Consequences

- `default(8080)` on a `""` value no longer yields 8080; the value reaches the parser chain and fails there unless `nonEmpty` is used.
- A caller who wants the old behavior composes it explicitly: `nonEmpty` check plus their own fallback.
