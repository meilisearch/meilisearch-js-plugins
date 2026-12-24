import { describe, test, expect } from 'vitest'
import { fetchMeilisearchResults } from '../fetchMeilisearchResults.js'
import { meilisearchAutocompleteClient } from '../../client/index.js'

/** Client answering with one hit, whose first word is wrapped in the tags. */
const searchClient = meilisearchAutocompleteClient({
  url: 'http://localhost:7700',
  apiKey: 'masterKey',
  options: {
    httpClient: (_url, init) => {
      const { queries } = JSON.parse(init?.body as string)
      const { highlightPreTag, highlightPostTag } = queries[0]
      const title = `${highlightPreTag}Star${highlightPostTag} Wars`
      return Promise.resolve({
        results: [
          {
            indexUid: 'movies',
            query: 'Star',
            hits: [{ id: 1, title: 'Star Wars', _formatted: { title } }],
            limit: 6,
            offset: 0,
            estimatedTotalHits: 1,
            processingTimeMs: 0,
          },
        ],
      })
    },
  },
})

describe('highlight tags', () => {
  test.each([
    ['**', '**'],
    ['[b]', '[/b]'],
    ['(', ')'],
    ['$', '$'],
    ['<em class="a+b">', '</em>'],
  ])('reads %s and %s as plain text', async (pre, post) => {
    const results = await fetchMeilisearchResults({
      searchClient,
      queries: [
        {
          indexName: 'movies',
          query: 'Star',
          params: { highlightPreTag: pre, highlightPostTag: post },
        },
      ],
    })

    expect(results[0].hits[0]._highlightResult?.title).toEqual({
      value: `${pre}Star${post} Wars`,
      fullyHighlighted: false,
      matchLevel: 'full',
      matchedWords: ['Star'],
    })
  })
})
