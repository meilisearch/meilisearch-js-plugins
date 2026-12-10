import { describe, test, expect, vi } from 'vitest'
import {
  adaptSearchResult,
  adaptSearchResults,
} from '../search-response-adapter.js'
import { instantMeiliSearch } from '../../../index.js'
import type {
  InstantMeiliSearchConfig,
  MeilisearchMultiSearchResult,
} from '../../../types/index.js'

const baseResponse: MeilisearchMultiSearchResult = {
  indexUid: 'products',
  hits: [
    {
      id: '1',
      title: 'Mechanical Keyboard',
    },
  ],
  query: 'keyboard',
  processingTimeMs: 4,
  hitsPerPage: 20,
  page: 0,
  totalPages: 1,
  totalHits: 1,
  facetDistribution: {},
  facetStats: {},
  pagination: {
    hitsPerPage: 20,
    page: 0,
    finite: true,
  },
}

const baseConfig: InstantMeiliSearchConfig = {
  placeholderSearch: true,
  keepZeroFacets: false,
  clientAgents: [],
  finitePagination: true,
}

describe('transformSearchResult in search-response-adapter', () => {
  test('should return adapted result unchanged when transformSearchResult is not provided', () => {
    const rawWithCustomField = {
      ...baseResponse,
      userData: [{ redirect: 'https://example.com/keyboards' }],
    } as MeilisearchMultiSearchResult

    const adaptedResult = adaptSearchResult(rawWithCustomField, {}, baseConfig)

    expect('userData' in adaptedResult).toBe(false)
    expect(adaptedResult.index).toBe('products')
    expect(adaptedResult.hits).toHaveLength(1)
  })

  test('should allow forwarding custom fields such as userData from rawResult', () => {
    const userData = [{ redirect: 'https://example.com/keyboards' }]
    const rawWithUserData = {
      ...baseResponse,
      userData,
    } as MeilisearchMultiSearchResult

    const adaptedResult = adaptSearchResult(
      rawWithUserData,
      {},
      {
        ...baseConfig,
        transformSearchResult(adapted, raw) {
          if ('userData' in raw) {
            return { ...adapted, userData: raw.userData }
          }
          return adapted
        },
      }
    )

    expect(adaptedResult.userData).toEqual(userData)
    expect(adaptedResult.userData).toBe(userData)
    expect(adaptedResult.index).toBe('products')
  })

  test('should pass both adaptedResult (with _meilisearch metadata) and rawResult to transformSearchResult', () => {
    const rawWithMetadata: MeilisearchMultiSearchResult = {
      ...baseResponse,
      metadata: {
        queryUid: '0199a41a-8186-70b3-b6e1-90e8cb582f35',
        indexUid: 'products',
        primaryKey: 'id',
      },
    }

    const transformSearchResult = vi.fn((adapted, _raw) => adapted)

    adaptSearchResult(
      rawWithMetadata,
      {},
      {
        ...baseConfig,
        transformSearchResult,
      }
    )

    expect(transformSearchResult).toHaveBeenCalledTimes(1)
    const [adaptedArg, rawArg] = transformSearchResult.mock.calls[0]
    expect(adaptedArg._meilisearch?.metadata.queryUid).toBe(
      '0199a41a-8186-70b3-b6e1-90e8cb582f35'
    )
    expect(rawArg).toBe(rawWithMetadata)
  })

  test('should apply transformSearchResult per result in adaptSearchResults', () => {
    const redirectPayload = [{ redirect: '/collections/sale' }]
    const rawResults = [
      { ...baseResponse, indexUid: 'products', userData: redirectPayload },
      { ...baseResponse, indexUid: 'articles' },
    ] as MeilisearchMultiSearchResult[]

    const transformSearchResult = vi.fn((adapted, raw) => {
      if ('userData' in raw) {
        return { ...adapted, userData: raw.userData }
      }
      return adapted
    })

    const { results } = adaptSearchResults(
      rawResults,
      {},
      {
        ...baseConfig,
        transformSearchResult,
      }
    )

    expect(transformSearchResult).toHaveBeenCalledTimes(2)
    expect(results).toHaveLength(2)
    expect(results[0].userData).toEqual(redirectPayload)
    expect('userData' in results[1]).toBe(false)
  })

  test('should run transformSearchResult during searchClient.search with custom httpClient', async () => {
    const userData = [{ banner: 'winter-sale' }]
    const httpClient = vi.fn(() =>
      Promise.resolve({
        results: [
          {
            indexUid: 'products',
            hits: [{ id: '1', title: 'Mechanical Keyboard' }],
            query: 'keyboard',
            processingTimeMs: 2,
            hitsPerPage: 20,
            page: 1,
            totalPages: 1,
            totalHits: 1,
            facetDistribution: {},
            facetStats: {},
            userData,
          },
        ],
      })
    )

    const { searchClient } = instantMeiliSearch(
      'http://localhost:7700',
      'masterKey',
      {
        httpClient,
        transformSearchResult(adaptedResult, rawResult) {
          if ('userData' in rawResult) {
            return { ...adaptedResult, userData: rawResult.userData }
          }
          return adaptedResult
        },
      }
    )

    const response = await searchClient.search([
      {
        indexName: 'products',
        params: {
          query: 'keyboard',
        },
      },
    ])

    expect(response.results).toHaveLength(1)
    expect(response.results[0].userData).toEqual(userData)
  })

  test('should preserve backend hits in rawResult when non-finite pagination trims extra hit', () => {
    const rawWithExtraHit: MeilisearchMultiSearchResult = {
      ...baseResponse,
      hits: [
        { id: '1', title: 'Mechanical Keyboard' },
        { id: '2', title: 'Ergonomic Mouse' },
      ],
      hitsPerPage: 1,
      pagination: {
        hitsPerPage: 1,
        page: 0,
        finite: false,
      },
    }

    let rawHitsCount = 0
    const adaptedResult = adaptSearchResult(
      rawWithExtraHit,
      {},
      {
        ...baseConfig,
        finitePagination: false,
        transformSearchResult(adapted, raw) {
          rawHitsCount = raw.hits.length
          return adapted
        },
      }
    )

    expect(adaptedResult.hits).toHaveLength(1)
    expect(rawHitsCount).toBe(2)
    expect(rawWithExtraHit.hits).toHaveLength(2)
  })
})
