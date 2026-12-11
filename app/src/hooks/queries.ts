import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/api/endpoints';
import type { CorrigirCategoriaBody, RegraBody, TransacoesQuery } from '@/api/types';

export const queryKeys = {
  me: ['me'] as const,
  bancos: ['bancos'] as const,
  conexoes: ['conexoes'] as const,
  contas: ['contas'] as const,
  categorias: ['categorias'] as const,
  regras: ['regras'] as const,
  dashboard: (mes: string) => ['dashboard', mes] as const,
  transacoes: (params: TransacoesQuery) => ['transacoes', params] as const,
  orcamentos: (mes: string) => ['orcamentos', mes] as const,
  transacao: (id: number) => ['transacao', id] as const,
};

export function useDashboard(mes: string) {
  return useQuery({
    queryKey: queryKeys.dashboard(mes),
    queryFn: () => api.dashboard(mes),
  });
}

export function useTransacoes(params: TransacoesQuery) {
  return useQuery({
    queryKey: queryKeys.transacoes(params),
    queryFn: () => api.transacoes(params),
  });
}

/** Lista paginada com rolagem infinita (per_page = 20). */
export function useTransacoesInfinite(params: Omit<TransacoesQuery, 'page'>) {
  return useInfiniteQuery({
    queryKey: queryKeys.transacoes(params),
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api.transacoes({ ...params, page: pageParam }),
    getNextPageParam: (lastPage) => {
      const loaded = lastPage.meta.page * lastPage.meta.per_page;
      return loaded < lastPage.meta.total ? lastPage.meta.page + 1 : undefined;
    },
  });
}

export function useTransacao(id: number) {
  return useQuery({
    queryKey: queryKeys.transacao(id),
    queryFn: () => api.transacao(id),
    enabled: Number.isFinite(id),
  });
}

export function useOrcamentos(mes: string) {
  return useQuery({
    queryKey: queryKeys.orcamentos(mes),
    queryFn: () => api.orcamentos(mes),
  });
}

export function useContas() {
  return useQuery({ queryKey: queryKeys.contas, queryFn: () => api.contas() });
}

export function useBancos() {
  return useQuery({ queryKey: queryKeys.bancos, queryFn: () => api.bancos() });
}

export function useConexoes() {
  return useQuery({ queryKey: queryKeys.conexoes, queryFn: () => api.conexoes() });
}

export function useCategorias() {
  return useQuery({ queryKey: queryKeys.categorias, queryFn: () => api.categorias() });
}

export function useRegras() {
  return useQuery({ queryKey: queryKeys.regras, queryFn: () => api.regras() });
}

function useInvalidateTransacoes() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['transacoes'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['orcamentos'] });
  };
}

export function useCorrigirCategoria() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateTransacoes();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: CorrigirCategoriaBody }) =>
      api.corrigirCategoria(id, body),
    onSuccess: (transacao) => {
      queryClient.setQueryData(queryKeys.transacao(transacao.id), transacao);
      invalidate();
      void queryClient.invalidateQueries({ queryKey: ['regras'] });
    },
  });
}

export function useIgnorarTransacao() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateTransacoes();
  return useMutation({
    mutationFn: ({ id, ignorada }: { id: number; ignorada: boolean }) => api.ignorar(id, ignorada),
    onSuccess: (transacao) => {
      queryClient.setQueryData(queryKeys.transacao(transacao.id), transacao);
      invalidate();
    },
  });
}

export function useDefinirOrcamentoGeral() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateTransacoes();
  return useMutation({
    mutationFn: ({ mes, limite }: { mes: string; limite: number }) =>
      api.definirOrcamentoGeral(mes, limite),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.orcamentos(variables.mes) });
      invalidate();
    },
  });
}

export function useDefinirOrcamentoCategoria() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateTransacoes();
  return useMutation({
    mutationFn: ({
      mes,
      categoriaId,
      limite,
    }: {
      mes: string;
      categoriaId: number;
      limite: number;
    }) => api.definirOrcamentoCategoria(mes, categoriaId, limite),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.orcamentos(variables.mes) });
      invalidate();
    },
  });
}

export function useRemoverOrcamentoCategoria() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateTransacoes();
  return useMutation({
    mutationFn: ({ mes, categoriaId }: { mes: string; categoriaId: number }) =>
      api.removerOrcamentoCategoria(mes, categoriaId),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.orcamentos(variables.mes) });
      invalidate();
    },
  });
}

export function useConectarBanco() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bancoCodigo: string) => api.conectar(bancoCodigo),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.conexoes });
      void queryClient.invalidateQueries({ queryKey: queryKeys.contas });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDesconectarBanco() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.desconectar(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.conexoes });
      void queryClient.invalidateQueries({ queryKey: queryKeys.contas });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useSincronizarBanco() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.sincronizar(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.conexoes });
      void queryClient.invalidateQueries({ queryKey: queryKeys.contas });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['transacoes'] });
    },
  });
}

export function useUpdateRenda() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (renda: number | null) => api.updateRenda(renda),
    onSuccess: (me) => {
      queryClient.setQueryData(queryKeys.me, me);
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useCriarRegra() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: RegraBody) => api.criarRegra(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.regras });
      void queryClient.invalidateQueries({ queryKey: ['transacoes'] });
    },
  });
}

export function useRemoverRegra() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.removerRegra(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.regras });
    },
  });
}
