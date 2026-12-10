import { describe, afterEach, test, expect, vi } from 'vitest'
import type { Movies } from './assets/utils.js'
import {
  instantMeiliSearch,
  type MeilisearchMultiSearchParams,
} from '../src/index.js'
import { Meilisearch } from 'meilisearch'
import pkg from '../package.json' with { type: 'json' }

export const searchResponse = {
  hits: [],
  query: '',
  offset: 0,
  limit: 0,
  processingTimeMs: 0,
  estimatedTotalHits: 0,
  exhaustiveNbHits: false,
}

vi.mock(import('meilisearch'), { spy: true })

function getMeiliSearchMultiSearchSpy(meiliSearch: Meilisearch) {
  return vi
    .spyOn(meiliSearch, 'multiSearch')
    .mockImplementation(function (request) {
      const response = request.queries.map(
        (req: MeilisearchMultiSearchParams) => ({
          ...searchResponse,
          indexUid: req.indexUid,
        })
      )

      return {
        results: response,
      } as any
    })
}

describe('Cached search tests', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  test('the same search parameters twice', async () => {
    const searchParameters = {
      indexName: 'movies',
      params: {
        query: '',
      },
    }
    const { searchClient, meiliSearchInstance } = instantMeiliSearch(
      'http://localhost:7700'
    )
    const mockedMultiSearch = getMeiliSearchMultiSearchSpy(meiliSearchInstance)

    await searchClient.search<Movies>([searchParameters])
    await searchClient.search<Movies>([searchParameters])

    expect(Meilisearch).toHaveBeenCalledWith({
      host: 'http://localhost:7700',
      apiKey: '',
      clientAgents: [`Meilisearch instant-meilisearch (v${pkg.version})`],
    })
    expect(mockedMultiSearch).toHaveBeenCalledTimes(1)
  })

  test('two different search parameters', async () => {
    const searchParameters1 = {
      indexName: 'movies',
      params: {
        query: '',
      },
    }

    const searchParameters2 = {
      indexName: 'movies',
      params: {
        query: 'other query',
      },
    }
    const { searchClient, meiliSearchInstance } = instantMeiliSearch(
      'http://localhost:7700'
    )
    const mockedMultiSearch = getMeiliSearchMultiSearchSpy(meiliSearchInstance)

    await searchClient.search<Movies>([searchParameters1])
    await searchClient.search<Movies>([searchParameters2])

    expect(Meilisearch).toHaveBeenCalledWith({
      host: 'http://localhost:7700',
      apiKey: '',
      clientAgents: [`Meilisearch instant-meilisearch (v${pkg.version})`],
    })
    expect(mockedMultiSearch).toHaveBeenCalledTimes(2)
  })

  test('two identical and one different search parameters', async () => {
    const searchParameters1 = {
      indexName: 'movies',
      params: {
        query: '',
      },
    }

    const searchParameters2 = {
      indexName: 'movies',
      params: {
        query: 'other query',
      },
    }
    const { searchClient, meiliSearchInstance } = instantMeiliSearch(
      'http://localhost:7700'
    )
    const mockedMultiSearch = getMeiliSearchMultiSearchSpy(meiliSearchInstance)

    await searchClient.search<Movies>([searchParameters1])
    await searchClient.search<Movies>([searchParameters2])
    await searchClient.search<Movies>([searchParameters1])

    expect(Meilisearch).toHaveBeenCalledWith({
      host: 'http://localhost:7700',
      apiKey: '',
      clientAgents: [`Meilisearch instant-meilisearch (v${pkg.version})`],
    })
    expect(mockedMultiSearch).toHaveBeenCalledTimes(2)
  })

  test('two same and two different search parameter', async () => {
    const searchParameters1 = {
      indexName: 'movies',
      params: {
        query: '',
      },
    }

    const searchParameters2 = {
      indexName: 'movies',
      params: {
        query: 'other query',
      },
    }
    const { searchClient, meiliSearchInstance } = instantMeiliSearch(
      'http://localhost:7700'
    )
    const mockedMultiSearch = getMeiliSearchMultiSearchSpy(meiliSearchInstance)

    await searchClient.search<Movies>([searchParameters1])
    await searchClient.search<Movies>([searchParameters2])
    await searchClient.search<Movies>([searchParameters1])
    await searchClient.search<Movies>([searchParameters2])

    expect(Meilisearch).toHaveBeenCalledWith({
      host: 'http://localhost:7700',
      apiKey: '',
      clientAgents: [`Meilisearch instant-meilisearch (v${pkg.version})`],
    })
    expect(mockedMultiSearch).toHaveBeenCalledTimes(2)
  })

  test('Multiple search parameters on different index uids', async () => {
    const searchParameters1 = [
      {
        indexName: 'movies',
        params: {
          query: '',
        },
      },
      {
        indexName: 'game',
        params: {
          query: '',
        },
      },
    ]

    const searchParameters2 = {
      indexName: 'movies',
      params: {
        query: 'other query',
      },
    }
    const { searchClient, meiliSearchInstance } = instantMeiliSearch(
      'http://localhost:7700'
    )
    const mockedMultiSearch = getMeiliSearchMultiSearchSpy(meiliSearchInstance)

    await searchClient.search<Movies>(searchParameters1)
    await searchClient.search<Movies>([searchParameters2])
    await searchClient.search<Movies>(searchParameters1)
    await searchClient.search<Movies>([searchParameters2])

    expect(Meilisearch).toHaveBeenCalledWith({
      host: 'http://localhost:7700',
      apiKey: '',
      clientAgents: [`Meilisearch instant-meilisearch (v${pkg.version})`],
    })

    expect(mockedMultiSearch).toHaveBeenCalledTimes(2)
  })
})

describe('Initial facet distribution requests', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  const genres = { Action: 3, Comedy: 2 }

  // Answers the facet-only query (no `q`) with every genre, a search with one.
  function respond(request: { queries: MeilisearchMultiSearchParams[] }) {
    const results = request.queries.map((query) => ({
      ...searchResponse,
      indexUid: query.indexUid,
      facetDistribution: { genres: query.q ? { Action: 1 } : genres },
    }))
    return { results } as any
  }

  function mockMultiSearch(meiliSearch: Meilisearch) {
    return vi
      .spyOn(meiliSearch, 'multiSearch')
      .mockImplementation((request) => Promise.resolve(respond(request)))
  }

  // Resolves once every pending promise callback has run
  function later() {
    return new Promise((resolve) => setTimeout(resolve))
  }

  function queriesPerRequest(multiSearch: ReturnType<typeof mockMultiSearch>) {
    return multiSearch.mock.calls.map(([request]) =>
      request.queries.map(
        (query: MeilisearchMultiSearchParams) => query.q ?? ''
      )
    )
  }

  function search(query: string, indexName = 'movies') {
    return [{ indexName, params: { query, facets: ['genres'] } }]
  }

  test.each([
    {
      keepZeroFacets: false,
      indexName: 'movies',
      requests: [['ariel'], ['alien']],
    },
    {
      keepZeroFacets: true,
      indexName: 'movies',
      requests: [['ariel', ''], ['alien']],
    },
    {
      keepZeroFacets: true,
      indexName: 'constructor',
      requests: [['ariel', ''], ['alien']],
    },
  ])(
    'two searches on $indexName with keepZeroFacets $keepZeroFacets',
    async ({ keepZeroFacets, indexName, requests }) => {
      const { searchClient, meiliSearchInstance } = instantMeiliSearch(
        'http://localhost:7700',
        '',
        { keepZeroFacets }
      )
      const multiSearch = mockMultiSearch(meiliSearchInstance)

      await searchClient.search(search('ariel', indexName))
      await searchClient.search(search('alien', indexName))

      expect(queriesPerRequest(multiSearch)).toEqual(requests)
    }
  )

  test('concurrent searches share one initial facet distribution request', async () => {
    const { searchClient, meiliSearchInstance } = instantMeiliSearch(
      'http://localhost:7700',
      '',
      { keepZeroFacets: true }
    )
    const multiSearch = mockMultiSearch(meiliSearchInstance)

    const [, response] = await Promise.all([
      searchClient.search(search('a')),
      searchClient.search(search('al')),
    ])

    expect(queriesPerRequest(multiSearch)).toEqual([['a', ''], ['al']])
    expect(response.results[0].facets).toEqual({
      genres: { Action: 1, Comedy: 0 },
    })
  })

  test.each([
    { failedSearchAnswers: 'first', failedDelay: 0, otherDelay: 1 },
    { failedSearchAnswers: 'last', failedDelay: 1, otherDelay: 0 },
  ])(
    'a search requests the initial facet distribution again when the concurrent search that requested it failed, answering $failedSearchAnswers',
    async ({ failedDelay, otherDelay }) => {
      const { searchClient, meiliSearchInstance } = instantMeiliSearch(
        'http://localhost:7700',
        '',
        { keepZeroFacets: true }
      )
      const multiSearch = mockMultiSearch(meiliSearchInstance)
      multiSearch
        .mockImplementationOnce(async () => {
          if (failedDelay) await later()
          throw new Error('Network error')
        })
        .mockImplementationOnce(async (request) => {
          if (otherDelay) await later()
          return respond(request)
        })
      vi.spyOn(console, 'error').mockImplementation(() => {})

      const [first, second] = await Promise.allSettled([
        searchClient.search(search('a')),
        searchClient.search(search('al')),
      ])

      expect(first.status).toBe('rejected')
      expect(queriesPerRequest(multiSearch)).toEqual([['a', ''], ['al'], ['']])
      expect(
        second.status === 'fulfilled' && second.value.results[0].facets
      ).toEqual({
        genres: { Action: 1, Comedy: 0 },
      })
    }
  )

  test('concurrent searches share one request again of a failed initial facet distribution', async () => {
    const { searchClient, meiliSearchInstance } = instantMeiliSearch(
      'http://localhost:7700',
      '',
      { keepZeroFacets: true }
    )
    const multiSearch = mockMultiSearch(meiliSearchInstance)
    multiSearch.mockImplementationOnce(async () => {
      await later()
      throw new Error('Network error')
    })
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const [, second, third] = await Promise.allSettled([
      searchClient.search(search('a')),
      searchClient.search(search('al')),
      searchClient.search(search('ali')),
    ])

    expect(queriesPerRequest(multiSearch)).toEqual([
      ['a', ''],
      ['al'],
      ['ali'],
      [''],
    ])
    for (const response of [second, third]) {
      expect(
        response.status === 'fulfilled' && response.value.results[0].facets
      ).toEqual({ genres: { Action: 1, Comedy: 0 } })
    }
  })

  test('a failed initial facet distribution request is made again with the next search', async () => {
    const { searchClient, meiliSearchInstance } = instantMeiliSearch(
      'http://localhost:7700',
      '',
      { keepZeroFacets: true }
    )
    const multiSearch = mockMultiSearch(meiliSearchInstance)
    multiSearch.mockRejectedValueOnce(new Error('Network error'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    await expect(searchClient.search(search('ariel'))).rejects.toThrow(
      'Network error'
    )
    await searchClient.search(search('ariel'))

    expect(queriesPerRequest(multiSearch)).toEqual([
      ['ariel', ''],
      ['ariel', ''],
    ])
  })
})

test.each([{ finitePagination: false }, { finitePagination: true }])(
  'the initial facet distribution request asks for no hits with finitePagination $finitePagination',
  async ({ finitePagination }) => {
    const { searchClient, meiliSearchInstance } = instantMeiliSearch(
      'http://localhost:7700',
      '',
      { keepZeroFacets: true, finitePagination }
    )
    const multiSearch = getMeiliSearchMultiSearchSpy(meiliSearchInstance)

    await searchClient.search([
      { indexName: 'movies', params: { query: 'ariel', hitsPerPage: 20 } },
    ])

    const [, facetQuery] = multiSearch.mock.calls[0][0].queries
    expect(facetQuery.limit ?? facetQuery.hitsPerPage).toBe(0)
  }
)
