import { describe, test, expect, vi } from 'vitest'
import { Meilisearch } from 'meilisearch'
import { SearchResolver } from '../search-resolver.js'
import { SearchCache } from '../../../cache/index.js'
import type {
  MeilisearchMultiSearchParams,
  PaginationState,
} from '../../../types/index.js'

const pagination: PaginationState = { finite: false, hitsPerPage: 20, page: 0 }

function mockedClient() {
  const client = new Meilisearch({ host: 'http://localhost:7700' })
  const multiSearch = vi
    .spyOn(client, 'multiSearch')
    .mockImplementation(function ({ queries }) {
      const results = queries.map((query: MeilisearchMultiSearchParams) => ({
        indexUid: query.indexUid,
        query: query.q,
        hits: [],
      }))
      return Promise.resolve({ results } as any)
    })
  return { client, multiSearch }
}

describe('Search resolver', () => {
  test('sends only the uncached queries when the search queries are cached', async () => {
    const { client, multiSearch } = mockedClient()
    const resolver = SearchResolver(client, SearchCache())
    const search = { indexUid: 'movies', q: 'ariel' }
    const facets = { indexUid: 'movies', facets: ['genres'] }

    await resolver.multiSearch([search], [pagination])
    const results = await resolver.multiSearch([search], [pagination], [facets])

    expect(multiSearch.mock.calls.map(([{ queries }]) => queries)).toEqual([
      [search],
      [facets],
    ])
    expect(results.map(({ query }) => query)).toEqual(['ariel', undefined])
    expect(results[0].pagination).toEqual(pagination)
  })

  test('caches the search queries without the uncached queries', async () => {
    const { client, multiSearch } = mockedClient()
    const resolver = SearchResolver(client, SearchCache())
    const search = { indexUid: 'movies', q: 'ariel' }
    const facets = { indexUid: 'movies', facets: ['genres'] }

    await resolver.multiSearch([search], [pagination], [facets])
    const results = await resolver.multiSearch([search], [pagination])

    expect(multiSearch).toHaveBeenCalledTimes(1)
    expect(results.map(({ query }) => query)).toEqual(['ariel'])
  })
})
