import { Meilisearch } from 'meilisearch'
import type {
  InstantMeiliSearchOptions,
  AlgoliaMultipleQueriesQuery,
  SearchContext,
  FacetDistribution,
  PaginationState,
  MeilisearchConfig,
  AlgoliaSearchForFacetValuesRequests,
  AlgoliaSearchForFacetValuesResponse,
  InstantMeiliSearchObject,
  ApiKeyCallback,
  MeilisearchSearchResponse,
  MeilisearchMultiSearchParams,
} from '../types/index.js'
import {
  getApiKey,
  getInstantMeilisearchConfig,
  validateInstantMeiliSearchParams,
} from './config/index.js'
import {
  adaptSearchResults,
  adaptSearchParams,
  SearchResolver,
} from '../adapter/index.js'
import {
  createSearchContext,
  createFacetSearchContext,
} from '../contexts/index.js'
import {
  SearchCache,
  getParametersWithoutFilters,
  fillMissingFacets,
} from '../cache/index.js'
import { removeDuplicate } from '../utils/index.js'
import { constructClientAgents } from './agents.js'

/**
 * Instantiate SearchClient required by instantsearch.js.
 *
 * @param {string} hostUrl
 * @param {string | ApiKeyCallback} [apiKey=''] Default is `''`
 * @param {InstantMeiliSearchOptions} [instantMeiliSearchOptions={}] Default is
 *   `{}`
 * @returns {InstantMeiliSearchObject}
 */
export function instantMeiliSearch(
  hostUrl: string,
  apiKey: string | ApiKeyCallback = '',
  instantMeiliSearchOptions: InstantMeiliSearchOptions = {}
): InstantMeiliSearchObject {
  // Validate parameters
  validateInstantMeiliSearchParams(hostUrl, apiKey, instantMeiliSearchOptions)

  // Resolve possible function to get apiKey
  apiKey = getApiKey(apiKey)

  const clientAgents = constructClientAgents(
    instantMeiliSearchOptions.clientAgents
  )

  const meilisearchConfig: MeilisearchConfig = {
    host: hostUrl,
    apiKey,
    clientAgents,
  }

  if (instantMeiliSearchOptions.httpClient !== undefined) {
    meilisearchConfig.httpClient = instantMeiliSearchOptions.httpClient
  }

  if (instantMeiliSearchOptions.requestInit !== undefined) {
    meilisearchConfig.requestInit = instantMeiliSearchOptions.requestInit
  }

  const meilisearchClient = new Meilisearch(meilisearchConfig)

  const searchCache = SearchCache()
  // create search resolver with included cache
  const searchResolver = SearchResolver(meilisearchClient, searchCache)

  // The facet distribution of each index without filters, used to fill the
  // missing facet values when `keepZeroFacets` is true. Without a prototype,
  // so that index names such as `constructor` are not taken for entries.
  let initialFacetDistribution: Record<string, FacetDistribution> =
    Object.create(null)
  const pendingFacetDistributions = new Map<string, Promise<void>>()

  // Shares a request for the facet distributions of these indexes until it settles
  function shareFacetDistributions(
    indexUids: string[],
    response: Promise<void>
  ): Promise<void> {
    const settle = () => {
      for (const indexUid of indexUids) {
        pendingFacetDistributions.delete(indexUid)
      }
    }
    response.then(settle, settle)
    for (const indexUid of indexUids) {
      pendingFacetDistributions.set(indexUid, response)
    }
    return response
  }

  const instantMeilisearchConfig = getInstantMeilisearchConfig(
    instantMeiliSearchOptions
  )

  return {
    meiliSearchInstance: meilisearchClient,
    setMeiliSearchParams: (params): void => {
      const { meiliSearchParams } = instantMeiliSearchOptions

      instantMeiliSearchOptions.meiliSearchParams =
        meiliSearchParams === undefined
          ? params
          : {
              ...meiliSearchParams,
              ...params,
              indexesOverrides: {
                ...(meiliSearchParams.indexesOverrides || {}),
                ...(params.indexesOverrides || {}),
              },
            }
    },
    searchClient: {
      clearCache: () => searchCache.clearCache(),
      /**
       * @param {readonlyAlgoliaMultipleQueriesQuery[]} instantSearchRequests
       * @returns {Array}
       */
      search: async function <T = Record<string, any>>(
        instantSearchRequests: readonly AlgoliaMultipleQueriesQuery[]
      ): Promise<{ results: Array<MeilisearchSearchResponse<T>> }> {
        try {
          const meilisearchRequests = []
          const instantSearchPagination: PaginationState[] = []
          const initialFacetDistributionsRequests = []

          for (const searchRequest of instantSearchRequests) {
            const searchContext: SearchContext = createSearchContext(
              searchRequest,
              instantMeiliSearchOptions
            )

            // Adapt the search parameters provided by instantsearch to
            // search parameters that are compliant with Meilisearch
            const meilisearchSearchQuery = adaptSearchParams(searchContext)
            meilisearchRequests.push(meilisearchSearchQuery)

            if (instantMeilisearchConfig.keepZeroFacets) {
              // Create a parameter without any filters to be able to store the default facet distribution
              initialFacetDistributionsRequests.push(
                getParametersWithoutFilters(searchContext)
              )
            }

            // Keep information about the pagination parameters of instantsearch as
            // they are needed to adapt the search response of Meilisearch
            instantSearchPagination.push(searchContext.pagination)
          }

          // Request the default facet distribution of each index once, with
          // the first search on it, and keep those concurrent searches requested
          const facetDistributionRequests: MeilisearchMultiSearchParams[] = []
          const concurrentFacetDistributions: Array<{
            request: MeilisearchMultiSearchParams
            response: Promise<void>
          }> = []
          for (const request of initialFacetDistributionsRequests.filter(
            removeDuplicate('indexUid')
          )) {
            const response = pendingFacetDistributions.get(request.indexUid)
            if (response) {
              concurrentFacetDistributions.push({ request, response })
            } else if (!(request.indexUid in initialFacetDistribution)) {
              facetDistributionRequests.push(request)
            }
          }

          // Search request to Meilisearch happens here
          const searchResponse = searchResolver.multiSearch(
            meilisearchRequests,
            instantSearchPagination, // Create issue on pagination
            facetDistributionRequests
          )

          if (facetDistributionRequests.length > 0) {
            void shareFacetDistributions(
              facetDistributionRequests.map(({ indexUid }) => indexUid),
              searchResponse.then((results) => {
                for (const result of results.slice(
                  meilisearchRequests.length
                )) {
                  initialFacetDistribution[result.indexUid] =
                    result.facetDistribution || {}
                }
              })
            )
          }

          const meilisearchResults = (await searchResponse).slice(
            0,
            meilisearchRequests.length
          )

          if (instantMeilisearchConfig.keepZeroFacets) {
            // Wait for the default facet distributions concurrent searches
            // requested, and request again those whose search failed, once
            await Promise.all(
              concurrentFacetDistributions.map(({ request, response }) =>
                response.catch(() => {
                  if (request.indexUid in initialFacetDistribution) return
                  return (
                    pendingFacetDistributions.get(request.indexUid) ??
                    shareFacetDistributions(
                      [request.indexUid],
                      meilisearchClient
                        .multiSearch({ queries: [request] })
                        .then(({ results: [result] }) => {
                          initialFacetDistribution[request.indexUid] =
                            result.facetDistribution || {}
                        })
                    )
                  )
                })
              )
            )

            initialFacetDistribution = fillMissingFacets(
              initialFacetDistribution,
              meilisearchResults
            )
          }

          const instantSearchResponse = adaptSearchResults<T>(
            meilisearchResults,
            initialFacetDistribution,
            instantMeilisearchConfig
          )

          return instantSearchResponse
        } catch (e: any) {
          console.error(e)
          throw new Error(e?.message ?? String(e), { cause: e })
        }
      },
      searchForFacetValues: async function (
        requests: AlgoliaSearchForFacetValuesRequests
      ): Promise<AlgoliaSearchForFacetValuesResponse[]> {
        const results = []
        for (const request of requests) {
          const searchContext: SearchContext = createFacetSearchContext(
            request,
            instantMeiliSearchOptions
          )

          const meilisearchSearchQuery = adaptSearchParams(searchContext)

          const meilisearchRequest: any = {
            ...meilisearchSearchQuery,
            facetQuery: request.params.facetQuery,
            facetName: request.params.facetName,
          }

          delete meilisearchRequest.indexUid

          const meilisearchResponse = await meilisearchClient
            .index(searchContext.indexUid)
            .searchForFacetValues(meilisearchRequest)

          const facetHits = meilisearchResponse.facetHits.map((facetHit) => ({
            ...facetHit,
            // not currently supported
            highlighted: facetHit.value,
          }))

          const result = {
            facetHits,
            exhaustiveFacetsCount: false,
            processingTimeMS: meilisearchResponse.processingTimeMs,
          }

          results.push(result)
        }

        return results
      },
    },
  }
}
