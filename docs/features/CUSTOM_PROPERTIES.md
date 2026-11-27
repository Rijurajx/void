# CUSTOM PROPERTIES & DYNAMIC SCHEMAS SPECIFICATION — VOID

## 1. Architectural Strategy: The Hybrid Relational Model

Traditional data modeling faces a dilemma:
- **Pure Relational (DDL alterations)**: High schema rigidity, requires database migrations for user fields.
- **Pure EAV (Entity-Attribute-Value)**: Terrible query latency, requires N joins for N fields, breaks sorting and composite filtering.
- **Pure JSONB Document**: Fast reads, but sacrifices foreign key referential integrity, makes validation difficult, and loses schema history.

**VOID implements the Hybrid Relational Model**:

```mermaid
flowchart LR
    DEF["custom_field_definitions\n(Metadata, Key, Type, Validation, Scopes)"]
    OPT["custom_field_options\n(Select Options, Labels, Colors)"]
    DEF --> OPT

    subgraph Storage ["Hybrid Storage Layer"]
        CORE["Core Table Row (e.g. projects)\n(Strongly typed columns: id, name, status, dates)"]
        JSONB["custom_field_values (JSONB Column)\nKey-Value snapshot for O(1) projection"]
        REL["entity_relationships Table\nStrict Foreign Keys for Entity References"]
    end

    DEF -.->|Validates on Write| JSONB
    DEF -.->|Generates Foreign Keys| REL
```

### 1.1 Components of the Hybrid Architecture
1. **Schema Registry (`custom_field_definitions`)**: Stores field metadata, machine-readable keys, target entity type, validation schemas, and default values.
2. **Denormalized JSONB Storage (`custom_field_values`)**: Stored directly on the entity row (`projects`, `competitions`, `tasks`). Allows O(1) projection in list and detail views without multi-table joins.
3. **GIN & Expression Indexing**: A PostgreSQL GIN index on `custom_field_values` enables sub-millisecond filtering on key existence and value equality. B-tree expression indexes are provisioned for hot numeric and date fields.
4. **Relational Junction for Entity Links**: When a custom property references another entity (e.g., `project_relation`, `user_reference`), a row is simultaneously created in an explicit relation table (`entity_relationships`) to guarantee referential integrity and prevent dangling references.

---

## 2. Supported Data Types & Validation Rules

| Property Type | Storage Format | Validation Rules |
| :--- | :--- | :--- |
| `short_text` | `string` | Min/max length, regex pattern |
| `long_text` | `string` | Max length |
| `number` | `numeric` | Min, max, decimal precision |
| `currency` | `{"amount": numeric, "currency": "USD"}` | Non-negative, ISO 4217 currency code |
| `boolean` | `boolean` | True / False |
| `select` | `string` (option_id) | Must exist in `custom_field_options` |
| `multi_select` | `string[]` (option_ids) | Set of valid option IDs |
| `date` | `string` (YYYY-MM-DD) | ISO 8601 date, min/max date bounds |
| `datetime` | `string` (ISO 8601 UTC) | Valid timestamp |
| `url` | `string` | Valid HTTP/HTTPS URI scheme |
| `user_ref` | `UUID` (user_id) | Must reference active workspace member |
| `entity_ref` | `{"type": string, "id": UUID}` | Verified via `entity_relationships` |
| `formula` | Computed | Evaluated safely via sandboxed expression parser |
| `rollup` | Computed | Aggregated sum, count, or average over relations |

---

## 3. Safe Formula Evaluation Engine

To support computed fields (e.g., `remaining_budget = total_grant - spent_amount`, or `risk_score = impact * likelihood`) without exposing the server to code-execution vulnerabilities:
1. **Sandboxed Parser**: The formula engine uses an AST-based expression parser (`simpleeval` in Python) that supports only arithmetic, logical operators, and a whitelist of math functions (`min`, `max`, `round`, `ceil`, `floor`).
2. **No Arbitrary Code Execution**: Zero access to OS calls, imports, reflection, or raw Python built-ins.
3. **Cycle Detection**: Formula dependency graphs are evaluated with topological sorting; cyclic references immediately throw validation errors.

---

## 4. Schema Evolution & Soft Deprecation

- **Renaming**: Modifying a field's display label does not alter its immutable `field_key`. Existing JSONB records remain valid.
- **Archival**: When a user removes a custom field, the definition is marked `is_archived = TRUE`. Historical data in existing entity rows is retained, allowing full recovery if restored.
- **Exporting**: Custom properties are projected dynamically into JSON, CSV, and Markdown exports alongside core attributes.
