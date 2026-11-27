# ADR 0001: Hybrid Relational Architecture for Dynamic Custom Properties

## Status
Accepted

## Context
The platform requires flexible, user-defined custom properties across projects, competitions, and tasks (text, numbers, dates, formulas, rollups, entity relations). We evaluated three architectural approaches:
1. Pure Entity-Attribute-Value (EAV): Normalized `entity_attributes` and `attribute_values` tables.
2. Pure JSONB Document Store: Storing all entity properties in a single schemaless JSONB blob.
3. Hybrid Relational Model: Normalized field definitions + denormalized JSONB attribute cache on core rows + dedicated relational junction tables for entity references.

## Decision
We adopt the **Hybrid Relational Model**:
- Field definitions and validation rules are strictly maintained in `custom_field_definitions` and `custom_field_options`.
- Primitive values (strings, numbers, booleans, dates) are validated on write and cached in a `custom_field_values` JSONB column on the parent entity table (`projects`, `competitions`, `tasks`), indexed via PostgreSQL GIN indexes.
- Entity-to-entity relations (`project_relation`, `user_reference`) write to an explicit `entity_relationships` relational table to preserve foreign key constraints and cascade rules.

## Consequences
- **Positive**: Sub-millisecond read latency without N-table joins for list/detail projections. Preserves relational integrity for entity references. Allows expression indexing on hot query fields.
- **Negative**: Requires application-level synchronization between JSONB cache and relational junction tables upon write mutations.
