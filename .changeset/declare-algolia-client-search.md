---
'@meilisearch/instant-meilisearch': patch
---

Declare `@algolia/client-search` as a dependency, since the published types import it. Projects with version 5, or without the package, no longer get type errors from it.
