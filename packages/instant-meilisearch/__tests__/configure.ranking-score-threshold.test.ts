import { describe, beforeAll, test, expect } from 'vitest'
import type { AlgoliaMultipleQueriesQuery } from '../src/types/index.js'
import {
  searchClient,
  dataset,
  type Movies,
  meilisearchClient,
} from './assets/utils.js'

function searchWithParams(params: Record<string, unknown>) {
  return searchClient.search<Movies>([
    {
      indexName: 'movies',
      params: params as AlgoliaMultipleQueriesQuery['params'],
    },
  ])
}

describe('rankingScoreThreshold provided as an InstantSearch search parameter', () => {
  beforeAll(async () => {
    await meilisearchClient.deleteIndex('movies').waitTask()
    await meilisearchClient.index('movies').addDocuments(dataset).waitTask()
  })

  test('hits below the threshold are excluded', async () => {
    const withoutThreshold = await searchWithParams({ query: 'night' })
    const withThreshold = await searchWithParams({
      query: 'night',
      rankingScoreThreshold: 0.9,
    })

    expect(withoutThreshold.results[0].hits.length).toBeGreaterThan(1)
    expect(withThreshold.results[0].hits.map((hit) => hit.title)).toEqual([
      'Judgment Night',
    ])
  })
})
