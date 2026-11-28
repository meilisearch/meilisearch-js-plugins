---
'@meilisearch/instant-meilisearch': patch
---

Keep the `filter` set in `meiliSearchParams` when adding geo search filters, and stop adding a new geo filter to it on every search.
