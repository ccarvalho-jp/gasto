import { ApiError, isApiError } from './errors';
import { isMockMode, mockRequest } from './mock';

/** URL base da API. Sobrescreva com EXPO_PUBLIC_API_URL (veja .env.example). */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000/api').replace(
  /\/+$/,
  '',
);

/** Modo de mock: `true` (sempre) ou `auto` (só quando a API está fora do ar). */
export const MOCK_MODE = process.env.EXPO_PUBLIC_USE_MOCK ?? 'false';

export { ApiError, isApiError };

let authToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

/** Chamado pelo provider de sessão para deslogar quando a API responde 401. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    params.append(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

interface ApiErrorBody {
  error?: { code?: string; message?: string; details?: unknown };
}

function parseError(body: unknown, status: number): ApiError {
  const parsed = body as ApiErrorBody | null;
  const code = parsed?.error?.code ?? 'ERRO_DESCONHECIDO';
  const message = parsed?.error?.message ?? 'Algo deu errado. Tente novamente.';
  return new ApiError(code, message, status, parsed?.error?.details ?? null);
}

const NETWORK_MESSAGE = 'Não foi possível falar com o servidor. Verifique sua conexão.';

/**
 * Requisição autenticada ao backend. Em modo mock devolve dados de exemplo
 * determinísticos (src/api/mock.ts) sem tocar a rede.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, signal } = options;

  if (isMockMode()) {
    return mockRequest<T>(method, path, { body, query });
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (MOCK_MODE === 'auto') {
      return mockRequest<T>(method, path, { body, query });
    }
    if (isApiError(error)) throw error;
    throw new ApiError('FALHA_DE_REDE', NETWORK_MESSAGE, 0, error);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401) unauthorizedHandler?.();
    throw parseError(payload, response.status);
  }

  return payload as T;
}
