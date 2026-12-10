---
'@meilisearch/instant-meilisearch': patch
---

Request the initial facet distribution only when `keepZeroFacets` is true, in the same `multiSearch` request as the first search on an index, and once for concurrent searches.
