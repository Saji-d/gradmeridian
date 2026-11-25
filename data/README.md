# Curated data

`seeds/` contains verified country, university, programme and scholarship snapshots plus IELTS format, resource and external mock references. Top-level `verifiedOn` records the snapshot review date. Dataset items carry an identifier and link evidence to the facts it supports where available. Dates, prerequisites and access restrictions can change.

`sources/sources.json` records reviewed source IDs, owners, trust classes, permission decisions and refresh guidance. Registry coverage does not imply automatic permission. Read the access notes before updating a record.

Preserve nulls, scope notes, programme-dependent deadlines and previous verification history. A scholarship's destination code may refer to a country outside the seed country catalog or to a region. A cycle can be unknown. Never invent a cycle, deadline, conversion, funding figure or matching result. Keep personal information and copyrighted full content out of seeds.

Run `python3 -m workers` to validate the checked-in data offline. See [data sources](../docs/DATA_SOURCES.md) and [collection pipeline](../docs/DATA_COLLECTION_PIPELINE.md).
