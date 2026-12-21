# ts-toolkit Validation

The shared language for the validation package: checking and coercing single values, independent of where those values come from.

## Language

**Value validation**:
Checking a single value against a constraint and coercing it to a target type. Knows nothing about where the value came from.
_Avoid_: config validation, env parsing

**Extraction**:
Looking up a value in a record by key and handing it to **value validation**, deciding presence via **required** or **default**.
_Avoid_: config reading, env access

**Missing**:
The state of a value not being present in its source (undefined). Only **extraction** can produce a missing value; a present-but-bad value is not missing.
_Avoid_: unset, empty (for missing)

**Empty**:
Present but with no content: null or an empty string.
_Avoid_: blank, falsy

**Non-empty**:
The constraint that a value is neither missing nor **empty**.

**Coercion**:
Converting a stringly-typed value to a target type during **value validation** (e.g. "42" → 42, "true" → true) instead of rejecting it.
_Avoid_: parsing (for coercion), type-checking

**Label**:
A name carried with a value so every failure says which value failed. In **extraction** the label defaults to the key.

**Safe validation**:
A mode of **value validation** that never fails: a failed check yields null instead of an error.
_Avoid_: silent, optional
