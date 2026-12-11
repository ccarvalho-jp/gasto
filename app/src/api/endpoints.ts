import { request } from './client';
import type {
  AuthResponse,
  Banco,
  Categoria,
  Conexao,
  Conta,
  CorrigirCategoriaBody,
  Dashboard,
  Me,
  Orcamento,
  Paginated,
  Regra,
  RegraBody,
  SyncResumo,
  Transacao,
  TransacoesQuery,
} from './types';

function toQuery(params: TransacoesQuery): Record<string, string | number | boolean | undefined> {
  const query: Record<string, string | number | boolean | undefined> = {};
  if (params.mes) query.mes = params.mes;
  if (params.tipo) query.tipo = params.tipo;
  if (params.categoria_id != null) query.categoria_id = params.categoria_id;
  if (params.conta_id != null) query.conta_id = params.conta_id;
  if (params.ignorada != null) query.ignorada = params.ignorada;
  if (params.busca) query.busca = params.busca;
  if (params.page != null) query.page = params.page;
  return query;
}

/** Resolve endpoints que envelopam listas em `{ data: T[] }`. */
async function list<T>(
  path: string,
  query?: Record<string, string | number | boolean | undefined>,
): Promise<T[]> {
  const res = await request<{ data: T[] }>(path, { query });
  return res.data;
}

export const api = {
  register: (body: { nome: string; email: string; senha: string; senha_confirmation: string }) =>
    request<AuthResponse>('/register', { method: 'POST', body }),

  login: (body: { email: string; senha: string }) =>
    request<AuthResponse>('/login', { method: 'POST', body }),

  logout: () => request<void>('/logout', { method: 'POST' }),

  me: () => request<Me>('/me'),

  updateRenda: (renda_mensal_centavos: number | null) =>
    request<Me>('/me/renda', { method: 'PUT', body: { renda_mensal_centavos } }),

  bancos: () => list<Banco>('/bancos'),

  conexoes: () => list<Conexao>('/conexoes'),

  conectar: (banco_codigo: string) =>
    request<Conexao>('/conexoes', { method: 'POST', body: { banco_codigo } }),

  desconectar: (id: number) => request<Conexao>(`/conexoes/${id}`, { method: 'DELETE' }),

  sincronizar: (id: number, desde?: string) =>
    request<SyncResumo>(`/conexoes/${id}/sincronizar`, {
      method: 'POST',
      body: desde ? { desde } : {},
    }),

  contas: () => list<Conta>('/contas'),

  transacoes: (params: TransacoesQuery = {}) =>
    request<Paginated<Transacao>>('/transacoes', { query: toQuery(params) }),

  transacao: (id: number) => request<Transacao>(`/transacoes/${id}`),

  corrigirCategoria: (id: number, body: CorrigirCategoriaBody) =>
    request<Transacao>(`/transacoes/${id}/categoria`, { method: 'PATCH', body }),

  ignorar: (id: number, ignorada: boolean) =>
    request<Transacao>(`/transacoes/${id}/ignorar`, { method: 'PATCH', body: { ignorada } }),

  categorias: () => list<Categoria>('/categorias'),

  regras: () => list<Regra>('/regras'),

  criarRegra: (body: RegraBody) => request<Regra>('/regras', { method: 'POST', body }),

  atualizarRegra: (id: number, body: Partial<RegraBody>) =>
    request<Regra>(`/regras/${id}`, { method: 'PATCH', body }),

  removerRegra: (id: number) => request<void>(`/regras/${id}`, { method: 'DELETE' }),

  orcamentos: (mes: string) => list<Orcamento>('/orcamentos', { mes }),

  definirOrcamentoGeral: (mes: string, limite_centavos: number) =>
    request<Orcamento>(`/orcamentos/${mes}/geral`, { method: 'PUT', body: { limite_centavos } }),

  definirOrcamentoCategoria: (mes: string, categoriaId: number, limite_centavos: number) =>
    request<Orcamento>(`/orcamentos/${mes}/categorias/${categoriaId}`, {
      method: 'PUT',
      body: { limite_centavos },
    }),

  removerOrcamentoCategoria: (mes: string, categoriaId: number) =>
    request<void>(`/orcamentos/${mes}/categorias/${categoriaId}`, { method: 'DELETE' }),

  dashboard: (mes: string) => request<Dashboard>('/dashboard', { query: { mes } }),
};

export type Api = typeof api;
