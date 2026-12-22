import { expect, it } from 'vite-plus/test'

import {
  buildPath,
  client,
  configureClient,
  createClient,
  getApiErrorMessage,
  getApiErrorStatus,
  isApiError,
  unwrapResult,
  withUnwrap,
} from './client'

interface User {
  id: string
  name: string
}

interface GetUserResponses {
  200: User
  404: { message: string }
}

const createMockFetch = (
  handler: (url: string, init?: RequestInit) => Response | Promise<Response>,
) => {
  const calls: { url: string; init?: RequestInit }[] = []
  const mockFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    calls.push({ url, init })
    return handler(url, init)
  }
  return { mockFetch, calls }
}

it('buildPath interpolates and URL-encodes template parameters', () => {
  expect(buildPath('/users/{id}/posts/{slug}', { id: 42, slug: 'hello world' })).toBe(
    '/users/42/posts/hello%20world',
  )
  expect(buildPath('/users')).toBe('/users')
})

it('createClient returns structured Kubb RequestResult and preserves configured baseURL', async () => {
  const { mockFetch, calls } = createMockFetch(() =>
    Response.json({ id: '1', name: 'Alice' }, { status: 200 }),
  )

  const apiClient = createClient(
    { baseURL: 'https://api.example.com' },
    { fetch: mockFetch as typeof globalThis.fetch },
  )

  const result = await apiClient<GetUserResponses>({
    method: 'GET',
    url: '/users/{id}',
    path: { id: '1' },
    query: { include: 'roles' },
  })

  expect(result.status).toBe(200)
  expect(result.data).toEqual({ id: '1', name: 'Alice' })
  expect(result.error).toBeUndefined()
  expect(calls.length).toBe(1)
  expect(calls[0].url).toBe('https://api.example.com/users/1?include=roles')

  const unwrapped = await unwrapResult(
    apiClient<GetUserResponses>({ method: 'GET', url: '/users/{id}', path: { id: '1' } }),
    true,
  )
  expect(unwrapped).toEqual({ id: '1', name: 'Alice' })

  const viaWithUnwrap = await withUnwrap(
    apiClient<GetUserResponses>({ method: 'GET', url: '/users/{id}', path: { id: '1' } }),
  ).unwrap()
  expect(viaWithUnwrap).toEqual({ id: '1', name: 'Alice' })
})

it('client supports throwOnError: false and error helpers normalize FetchError', async () => {
  const { mockFetch } = createMockFetch(() =>
    Response.json({ message: 'User not found' }, { status: 404, statusText: 'Not Found' }),
  )

  configureClient(
    { baseURL: 'https://api.example.com' },
    { fetch: mockFetch as typeof globalThis.fetch },
  )

  const result = await client<GetUserResponses, false>({
    method: 'GET',
    url: '/users/{id}',
    path: { id: '999' },
    throwOnError: false,
  })

  expect(result.data).toBeUndefined()
  expect(result.status).toBe(404)
  expect(isApiError(result.error)).toBe(true)
  expect(getApiErrorStatus(result.error)).toBe(404)
  expect(getApiErrorMessage(result.error)).toBe('User not found')
})

it('client throws FetchError by default on non-2xx responses', async () => {
  const { mockFetch } = createMockFetch(() =>
    Response.json({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' }),
  )

  const apiClient = createClient(
    { baseURL: 'https://api.example.com' },
    { fetch: mockFetch as typeof globalThis.fetch },
  )

  await expect(
    apiClient<GetUserResponses>({
      method: 'GET',
      url: '/users/{id}',
      path: { id: '1' },
    }),
  ).rejects.toSatisfy((error: unknown) => {
    return isApiError(error) && getApiErrorStatus(error) === 401
  })
})
