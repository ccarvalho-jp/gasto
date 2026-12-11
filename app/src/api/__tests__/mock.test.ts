import { beforeEach, describe, expect, it } from '@jest/globals';

import { currentMonthKey } from '@/lib/format';

import { mockRequest, resetMockState } from '../mock';
import type { Dashboard, Me, Paginated, SyncResumo, Transacao } from '../types';

const mes = currentMonthKey();

describe('mock (dados de exemplo determinísticos)', () => {
  beforeEach(() => {
    resetMockState();
  });

  it('dashboard calcula saldo = renda - gastos e ignora transferências (RN7/RN2)', async () => {
    const dashboard = await mockRequest<Dashboard>('GET', '/dashboard', { query: { mes } });
    expect(dashboard.renda_informada).toBe(true);
    expect(dashboard.saldo_disponivel_centavos).toBe(
      (dashboard.renda_mensal_centavos ?? 0) - dashboard.gastos_centavos,
    );

    const transferencias = await mockRequest<Paginated<Transacao>>('GET', '/transacoes', {
      query: { mes, ignorada: 'true' },
    });
    // o par de transferência própria fica fora dos totais
    expect(transferencias.data.length).toBeGreaterThanOrEqual(2);
  });

  it('dashboard marca alerta estourado quando o gasto passa do limite (RN6)', async () => {
    const dashboard = await mockRequest<Dashboard>('GET', '/dashboard', { query: { mes } });
    const estourado = dashboard.alertas.find((alerta) => alerta.nivel === 'estourado');
    expect(estourado).toBeTruthy();
  });

  it('esconde o saldo quando a renda não é informada (RN7)', async () => {
    await mockRequest<Me>('PUT', '/me/renda', { body: { renda_mensal_centavos: null } });
    const dashboard = await mockRequest<Dashboard>('GET', '/dashboard', { query: { mes } });
    expect(dashboard.renda_informada).toBe(false);
    expect(dashboard.saldo_disponivel_centavos).toBeNull();
  });

  it('corrigir categoria marca origem usuário e cria regra opcional (RN4)', async () => {
    const lista = await mockRequest<Paginated<Transacao>>('GET', '/transacoes', {
      query: { mes, busca: 'PADARIA' },
    });
    const alvo = lista.data[0];
    expect(alvo).toBeTruthy();

    const corrigida = await mockRequest<Transacao>('PATCH', `/transacoes/${alvo.id}/categoria`, {
      body: { categoria_id: 2, criar_regra: true },
    });
    expect(corrigida.categoria_origem).toBe('usuario');
    expect(corrigida.categoria?.id).toBe(2);
  });

  it('sincronizar a mesma janela retorna só duplicadas (RN1)', async () => {
    const resumo = await mockRequest<SyncResumo>('POST', '/conexoes/1/sincronizar', { body: {} });
    expect(resumo.recebidas).toBe(resumo.novas + resumo.duplicadas + resumo.erros);
    expect(resumo.novas).toBe(0);
    expect(resumo.duplicadas).toBeGreaterThan(0);
  });

  it('pagina a lista de transações em 20 por página', async () => {
    const paginas = await Promise.all([
      mockRequest<Paginated<Transacao>>('GET', '/transacoes', { query: { page: 1 } }),
      mockRequest<Paginated<Transacao>>('GET', '/transacoes', { query: { page: 2 } }),
    ]);
    expect(paginas[0].meta.per_page).toBe(20);
    expect(paginas[0].data.length).toBeLessThanOrEqual(20);
    expect(paginas[1].meta.page).toBe(2);
  });
});
