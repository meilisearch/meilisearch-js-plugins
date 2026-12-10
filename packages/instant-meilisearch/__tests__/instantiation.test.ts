import { describe, test, expect } from 'vitest'
import { instantMeiliSearch } from '../src/index.js'

describe('InstantMeiliSearch instantiation', () => {
  test('instantiation with required params returns InstantMeiliSearchInstance', () => {
    const searchClient = instantMeiliSearch(
      'http://localhost:7700',
      'masterKey'
    )

    expect(searchClient).toBeTruthy()
  })

  test('instantiation with function as apiKey returns InstantMeiliSearchInstance', () => {
    const searchClient = instantMeiliSearch('http://localhost:7700', () => {
      return 'masterKey'
    })

    expect(searchClient).toBeTruthy()
  })

  test('instantiation without hostUrl throws error', () => {
    expect(() => {
      // @ts-expect-error
      instantMeiliSearch(undefined, 'masterKey')
    }).toThrow(TypeError)
  })

  test('instantiation without apiKey as function or string throws error', () => {
    expect(() => {
      // @ts-expect-error
      instantMeiliSearch('http://localhost:7700', 123)
    }).toThrow(TypeError)
  })

  test('instantiation with function that does not return string as apiKey throws error', () => {
    expect(() => {
      // @ts-expect-error
      instantMeiliSearch('http://localhost:7700', () => {
        return 123
      })
    }).toThrow(TypeError)
  })

  test('instantiation with custom request config with correct type', () => {
    const searchClient = instantMeiliSearch('http://localhost:7700', '', {
      requestInit: {},
    })

    expect(searchClient).toBeTruthy()
  })

  test('instantiation with custom request config set to undefined', () => {
    const searchClient = instantMeiliSearch('http://localhost:7700', '', {
      requestInit: undefined,
    })

    expect(searchClient).toBeTruthy()
  })

  test('instantiation with custom request config set to a string', () => {
    expect(() => {
      instantMeiliSearch('http://localhost:7700', '', {
        // @ts-expect-error
        requestInit: '',
      })
    }).toThrow('Provided requestInit should be an object')
  })

  test('instantiation with custom HTTP client with correct type', () => {
    const searchClient = instantMeiliSearch('http://localhost:7700', '', {
      httpClient: async () => {
        return new Promise((resolve) => {
          resolve({})
        })
      },
    })

    expect(searchClient).toBeTruthy()
  })

  test('instantiation with custom HTTP client set to undefined', () => {
    const searchClient = instantMeiliSearch('http://localhost:7700', '', {
      httpClient: undefined,
    })

    expect(searchClient).toBeTruthy()
  })

  test('instantiation with custom HTTP client set to a string', () => {
    expect(() => {
      instantMeiliSearch('http://localhost:7700', '', {
        // @ts-expect-error
        httpClient: 'wrong type',
      })
    }).toThrow('Provided custom httpClient should be a function')
  })

  test('instantiation with transformSearchResult callback with correct type', () => {
    const searchClient = instantMeiliSearch('http://localhost:7700', '', {
      transformSearchResult: (adaptedResult) => adaptedResult,
    })

    expect(searchClient).toBeTruthy()
  })

  test('instantiation with transformSearchResult set to undefined', () => {
    const searchClient = instantMeiliSearch('http://localhost:7700', '', {
      transformSearchResult: undefined,
    })

    expect(searchClient).toBeTruthy()
  })

  test('instantiation with transformSearchResult set to a non-function throws error', () => {
    expect(() => {
      instantMeiliSearch('http://localhost:7700', '', {
        // @ts-expect-error
        transformSearchResult: 'wrong type',
      })
    }).toThrow('Provided transformSearchResult should be a function')
  })
})
