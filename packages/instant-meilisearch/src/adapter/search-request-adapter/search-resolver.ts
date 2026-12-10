import type {
  Meilisearch,
  SearchCacheInterface,
  MeilisearchMultiSearchParams,
  MeilisearchMultiSearchResult,
  PaginationState,
} from '../../types/index.js'

/** @param {ResponseCacher} cache */
export function SearchResolver(
  client: Meilisearch,
  cache: SearchCacheInterface
) {
  async function send(
    queries: MeilisearchMultiSearchParams[],
    instantSearchPagination: PaginationState[]
  ): Promise<MeilisearchMultiSearchResult[]> {
    const searchResponses = await client.multiSearch({ queries })

    return searchResponses.results.map((response, index) => ({
      ...response,
      // TODO: should be removed at one point
      pagination: instantSearchPagination[index] || {},
    }))
  }

  return {
    /**
     * Resolves `searchQueries`, from the cache when it has them, and
     * `uncachedQueries` in the same request. The results of `uncachedQueries`
     * follow those of `searchQueries`, and only the latter are cached.
     */
    multiSearch: async function (
      searchQueries: MeilisearchMultiSearchParams[],
      instantSearchPagination: PaginationState[],
      uncachedQueries: MeilisearchMultiSearchParams[] = []
    ): Promise<MeilisearchMultiSearchResult[]> {
      const key = cache.formatKey([searchQueries])

      const cachedResponse = cache.getEntry<MeilisearchMultiSearchResult[]>(key)

      // Check if specific request is already cached with its associated search response.
      if (cachedResponse) {
        if (uncachedQueries.length === 0) return cachedResponse
        return [...cachedResponse, ...(await send(uncachedQueries, []))]
      }

      const responseWithPagination = await send(
        [...searchQueries, ...uncachedQueries],
        instantSearchPagination
      )
      // Cache response
      cache.setEntry<MeilisearchMultiSearchResult[]>(
        key,
        responseWithPagination.slice(0, searchQueries.length)
      )

      return responseWithPagination
    },
  }
}
