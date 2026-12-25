import type { FetchOptions, ResponseType } from "ofetch"
import { FetchError, ofetch } from "ofetch"

export type ClientFetchOptions = FetchOptions
export type CreateClientGlobalOptions = Parameters<typeof ofetch.create>[1]
export type ResponseErrorConfig<TError = unknown> = FetchError<TError>

export interface DataShape {
  body?: unknown
  path?: Record<string, unknown>
  query?: Record<string, unknown>
  headers?: Record<string, unknown>
}

/**
 * OpenAPI parameter serialization metadata emitted by `@kubb/plugin-client` whenever a parameter
 * specifies `style`, `explode`, `allowReserved`, or `contentType`.
 */
export interface ParameterStyle {
  style?: string
  explode?: boolean
  allowReserved?: boolean
  contentType?: string
}

export interface ParameterStyles {
  path?: Record<string, ParameterStyle>
  query?: Record<string, ParameterStyle>
  header?: Record<string, ParameterStyle>
  cookie?: Record<string, ParameterStyle>
  body?: Record<string, ParameterStyle>
}

export interface RequestConfig {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS"
  url: string
  baseURL?: string
  path?: Record<string, unknown>
  query?: Record<string, unknown>
  body?: unknown
  headers?: HeadersInit | Record<string, unknown>
  cookies?: Record<string, unknown>
  contentType?: string | { request?: string; response?: string }
  // `@kubb/plugin-client` emits `styles` whenever OpenAPI defines serialization
  // metadata (e.g. Huma writes `explode: false` on query params by default,
  // even for scalars). Accepted here so generated clients type-check cleanly;
  // ofetch handles default request serialization.
  styles?: ParameterStyles
  security?: unknown
  auth?: unknown
  signal?: AbortSignal
  timeout?: number
  retry?: number
  throwOnError?: boolean
  options?: ClientFetchOptions
}

type SuccessOf<T> = {
  [K in keyof T]: `${K & (string | number)}` extends `2${string}` ? T[K] : never
}[keyof T]

type ErrorOf<T> = {
  [K in keyof T]: `${K & (string | number)}` extends `4${string}` | `5${string}` ? T[K] : never
}[keyof T]

export interface SuccessResult<TData> {
  data: TData
  error: undefined
  status: number
  headers: Headers
  response: Response
}

export interface FailureResult<TError> {
  data: undefined
  error: TError
  status?: number
  headers?: Headers
  response?: Response
}

export type RequestResult<
  TResponses,
  ThrowOnError extends boolean = true,
> = ThrowOnError extends true
  ? SuccessResult<SuccessOf<TResponses>>
  : | SuccessResult<SuccessOf<TResponses>>
    | FailureResult<
        [ErrorOf<TResponses>] extends [never] ? unknown : FetchError<ErrorOf<TResponses>> | Error
      >

type Unwrapped<T, ThrowOnError extends boolean> = ThrowOnError extends true
  ? T extends { data: infer TData }
    ? TData
    : never
  : T

export type UnwrappedResult<TResponses, ThrowOnError extends boolean = true> = Unwrapped<
  RequestResult<TResponses, ThrowOnError>,
  ThrowOnError
>

export type Unwrappable<T extends { data: unknown; error: unknown }> = Promise<T> & {
  unwrap: () => Promise<Extract<T, { error: undefined }>["data"]>
}

export type ClientFn = <TResponses, ThrowOnError extends boolean = true>(
  config: RequestConfig,
) => Promise<RequestResult<TResponses, ThrowOnError>>

export type Options<T extends DataShape = DataShape, ThrowOnError extends boolean = true> = Omit<
  T,
  "headers"
> & {
  baseURL?: string
  headers?: HeadersInit | T["headers"]
  // See `RequestConfig.styles`: kept for type compatibility with generated operations.
  styles?: ParameterStyles
  signal?: AbortSignal
  timeout?: number
  retry?: number
  throwOnError?: ThrowOnError
  client?: ClientFn
  options?: ClientFetchOptions
}

export const resolveThrowOnError = <ThrowOnError extends boolean>(
  throwOnError: ThrowOnError | undefined,
  fallback: boolean,
): ThrowOnError => (throwOnError ?? fallback) as ThrowOnError

export const unwrapResult = async <
  T extends { data: unknown; error: unknown },
  ThrowOnError extends boolean,
>(
  promise: Promise<T>,
  throwOnError: ThrowOnError,
): Promise<Unwrapped<T, ThrowOnError>> => {
  const result = await promise
  return (throwOnError ? result.data : result) as Unwrapped<T, ThrowOnError>
}

export const withUnwrap = <T extends { data: unknown; error: unknown }>(
  promise: Promise<T>,
): Unwrappable<T> => {
  const unwrappable = promise as Unwrappable<T>
  unwrappable.unwrap = async () => {
    const result = await promise
    if (result.error !== undefined) {
      throw result.error instanceof Error
        ? result.error
        : new Error(getApiErrorMessage(result.error))
    }
    return result.data
  }
  return unwrappable
}

export const buildPath = (template: string, params?: Record<string, unknown>): string => {
  if (!params) return template
  return template.replaceAll(/\{([^}]+)\}/g, (_, key: string) => {
    const value = params[key]
    const serialized =
      typeof value === "string" || typeof value === "number" || typeof value === "boolean"
        ? String(value)
        : ""
    return encodeURIComponent(serialized)
  })
}

const buildFetchOptions = (config: RequestConfig): ClientFetchOptions => {
  const fetchOptions: ClientFetchOptions = {
    ...config.options,
    method: config.method,
    query: config.query,
    body: config.body as BodyInit | Record<string, unknown> | null | undefined,
    headers: config.headers as HeadersInit | undefined,
    retry: config.retry ?? 0,
  }

  // WHY: passing baseURL: undefined to ofetch overrides the instance default baseURL
  if (config.baseURL !== undefined) {
    fetchOptions.baseURL = config.baseURL
  }

  if (config.signal !== undefined) {
    fetchOptions.signal = config.signal
  }

  if (config.timeout !== undefined) {
    fetchOptions.timeout = config.timeout
  }

  return fetchOptions
}

const executeRequest = async <TResponses, ThrowOnError extends boolean = true>(
  instance: typeof ofetch,
  config: RequestConfig,
): Promise<RequestResult<TResponses, ThrowOnError>> => {
  const url = buildPath(config.url, config.path)
  const fetchOptions = buildFetchOptions(config)

  if (config.throwOnError === false) {
    try {
      const response = await instance.raw<SuccessOf<TResponses>, ResponseType>(url, fetchOptions)
      const result: SuccessResult<SuccessOf<TResponses>> = {
        data: response._data as SuccessOf<TResponses>,
        error: undefined,
        status: response.status,
        headers: response.headers,
        response,
      }
      return result
    } catch (error) {
      const fetchError = isApiError(error) ? error : undefined
      const result: FailureResult<unknown> = {
        data: undefined,
        error,
        status: fetchError?.statusCode,
        headers: fetchError?.response?.headers,
        response: fetchError?.response,
      }
      return result as RequestResult<TResponses, ThrowOnError>
    }
  }

  const response = await instance.raw<SuccessOf<TResponses>, ResponseType>(url, fetchOptions)
  const result: SuccessResult<SuccessOf<TResponses>> = {
    data: response._data as SuccessOf<TResponses>,
    error: undefined,
    status: response.status,
    headers: response.headers,
    response,
  }
  return result
}

let defaultInstance = ofetch.create({ retry: 0 })

export const configureClient = (
  options: ClientFetchOptions,
  globalOptions?: CreateClientGlobalOptions,
): void => {
  defaultInstance = ofetch.create({ retry: 0, ...options }, globalOptions)
}

export const createClient = (
  options?: ClientFetchOptions,
  globalOptions?: CreateClientGlobalOptions,
): ClientFn => {
  const instance = ofetch.create({ retry: 0, ...options }, globalOptions)
  return <TResponses, ThrowOnError extends boolean = true>(config: RequestConfig) =>
    executeRequest<TResponses, ThrowOnError>(instance, config)
}

export const client: ClientFn = <TResponses, ThrowOnError extends boolean = true>(
  config: RequestConfig,
) => executeRequest<TResponses, ThrowOnError>(defaultInstance, config)

export const isApiError = (error: unknown): error is FetchError => error instanceof FetchError

export const getApiErrorStatus = (error: unknown): number | undefined =>
  isApiError(error) ? error.statusCode : undefined

export const getApiErrorMessage = (error: unknown, fallback = "Request failed"): string => {
  if (isApiError(error)) {
    const data = error.data as { message?: unknown } | undefined
    if (typeof data?.message === "string" && data.message.length > 0) {
      return data.message
    }
    if (error.statusMessage && error.statusMessage.length > 0) {
      return error.statusMessage
    }
  }

  if (error instanceof Error && error.message.length > 0) {
    return error.message
  }

  return fallback
}
