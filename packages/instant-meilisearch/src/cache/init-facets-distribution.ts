import type {
  FacetDistribution,
  SearchContext,
  MeilisearchMultiSearchParams,
  MeilisearchMultiSearchResult,
} from '../types/index.js'
import { MeiliParamsCreator } from '../adapter/index.js'

export function getParametersWithoutFilters(
  searchContext: SearchContext
): MeilisearchMultiSearchParams {
  const defaultSearchContext = {
    ...searchContext,
    // placeholdersearch true to ensure a request is made
    placeholderSearch: true,
    // query set to empty to ensure retrieving the default facetdistribution
    query: '',
    // only the facet distribution is read
    pagination: { ...searchContext.pagination, hitsPerPage: 0 },
  }
  const meilisearchParams = MeiliParamsCreator(defaultSearchContext)
  meilisearchParams.addFacets()
  meilisearchParams.addPagination()

  return meilisearchParams.getParams()
}

export function fillMissingFacets(
  initialFacetDistribution: Record<string, FacetDistribution>,
  meilisearchResults: MeilisearchMultiSearchResult[]
) {
  for (const searchResult of meilisearchResults) {
    initialFacetDistribution[searchResult.indexUid] = {
      ...(searchResult.facetDistribution || {}),
      ...(initialFacetDistribution[searchResult.indexUid] || {}),
    }
  }
  return initialFacetDistribution
}
