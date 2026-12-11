/**
 * MODO MOCK — fallback de desenvolvimento (nunca usado em produção).
 *
 * Ativado apenas quando `EXPO_PUBLIC_USE_MOCK=true` (sempre) ou `"auto"`
 * (somente quando a API está inacessível). Devolve dados de exemplo
 * determinísticos para permitir verificar todas as telas sem backend.
 *
 * O estado é mantido em memória durante a sessão, então correções de categoria,
 * edição de orçamento e conectar/desconectar banco têm efeito visível na UI.
 */
import { addMonths, currentMonthKey } from '@/lib/format';

import { MOCK_MODE } from './client';
import { ApiError } from './errors';
import type {
  AlertaNivel,
  Banco,
  Categoria,
  CategoriaRef,
  Conexao,
  Conta,
  CorrigirCategoriaBody,
  Dashboard,
  DashboardAlerta,
  DashboardCategoria,
  Me,
  Orcamento,
  Paginated,
  Regra,
  RegraBody,
  SyncResumo,
  Transacao,
  TransacaoTipo,
  TransacoesQuery,
} from './types';

export function isMockMode(): boolean {
  return MOCK_MODE === 'true';
}

const PER_PAGE = 20;

const CATEGORIAS: Categoria[] = [
  { id: 1, slug: 'mercado', nome: 'Mercado', icone: 'shopping-cart', cor: '#3F6B4E', is_sistema: false, ordem: 1 },
  { id: 2, slug: 'delivery', nome: 'Delivery e restaurantes', icone: 'coffee', cor: '#9A5B00', is_sistema: false, ordem: 2 },
  { id: 3, slug: 'transporte', nome: 'Transporte', icone: 'truck', cor: '#3A5A8A', is_sistema: false, ordem: 3 },
  { id: 4, slug: 'moradia', nome: 'Moradia', icone: 'home', cor: '#5A4A8A', is_sistema: false, ordem: 4 },
  { id: 5, slug: 'assinaturas', nome: 'Assinaturas', icone: 'repeat', cor: '#7A4A5A', is_sistema: false, ordem: 5 },
  { id: 6, slug: 'saude', nome: 'Saúde e farmácia', icone: 'plus-square', cor: '#8A3A3A', is_sistema: false, ordem: 6 },
  { id: 7, slug: 'lazer', nome: 'Lazer', icone: 'film', cor: '#2F6B6B', is_sistema: false, ordem: 7 },
  { id: 8, slug: 'educacao', nome: 'Educação', icone: 'book-open', cor: '#4A6B3F', is_sistema: false, ordem: 8 },
  { id: 9, slug: 'compras', nome: 'Compras', icone: 'shopping-bag', cor: '#6B4A2F', is_sistema: false, ordem: 9 },
  { id: 10, slug: 'outros', nome: 'Outros', icone: 'more-horizontal', cor: '#6F726B', is_sistema: true, ordem: 10 },
  { id: 11, slug: 'receitas', nome: 'Receitas', icone: 'trending-up', cor: '#0E6B5C', is_sistema: true, ordem: 11 },
];

function categoriaRef(id: number | null): CategoriaRef | null {
  if (id == null) return null;
  const found = CATEGORIAS.find((c) => c.id === id);
  return found ? { id: found.id, nome: found.nome } : null;
}

interface TxTemplate {
  dia: number;
  descricao: string;
  valor: number;
  tipo: TransacaoTipo;
  categoriaId: number | null;
  conta: 'A' | 'B';
  ignorada?: boolean;
  motivo?: 'transferencia_propria' | 'manual';
}

const MONTH_TEMPLATE: TxTemplate[] = [
  { dia: 5, descricao: 'SALARIO EMPRESA XYZ LTDA', valor: 500000, tipo: 'entrada', categoriaId: 11, conta: 'A' },
  { dia: 18, descricao: 'PIX RECEBIDO JOAO FREITAS', valor: 35000, tipo: 'entrada', categoriaId: 11, conta: 'A' },
  { dia: 3, descricao: 'SUPERMERCADO BOM PRECO', valor: 42150, tipo: 'saida', categoriaId: 1, conta: 'A' },
  { dia: 9, descricao: 'SUPERMERCADO BOM PRECO', valor: 26830, tipo: 'saida', categoriaId: 1, conta: 'A' },
  { dia: 21, descricao: 'SUPERMERCADO BOM PRECO', valor: 37480, tipo: 'saida', categoriaId: 1, conta: 'A' },
  { dia: 23, descricao: 'MERCADO SAO JOSE', valor: 9230, tipo: 'saida', categoriaId: 1, conta: 'B' },
  { dia: 6, descricao: 'IFOOD *RESTAURANTE', valor: 8940, tipo: 'saida', categoriaId: 2, conta: 'A' },
  { dia: 14, descricao: 'IFOOD *RESTAURANTE', valor: 6370, tipo: 'saida', categoriaId: 2, conta: 'A' },
  { dia: 7, descricao: 'UBER *TRIP', valor: 3240, tipo: 'saida', categoriaId: 3, conta: 'A' },
  { dia: 17, descricao: 'UBER *TRIP', valor: 1980, tipo: 'saida', categoriaId: 3, conta: 'B' },
  { dia: 19, descricao: 'UBER *TRIP', valor: 2790, tipo: 'saida', categoriaId: 3, conta: 'A' },
  { dia: 8, descricao: 'ENERGIA ELETRICA CEMIG', valor: 21460, tipo: 'saida', categoriaId: 4, conta: 'A' },
  { dia: 12, descricao: 'INTERNET FIBRA VIVO', valor: 11990, tipo: 'saida', categoriaId: 4, conta: 'A' },
  { dia: 2, descricao: 'NETFLIX.COM', valor: 5590, tipo: 'saida', categoriaId: 5, conta: 'A' },
  { dia: 2, descricao: 'SPOTIFY PREMIUM', valor: 2190, tipo: 'saida', categoriaId: 5, conta: 'A' },
  { dia: 15, descricao: 'DROGARIA SAO PAULO', valor: 7830, tipo: 'saida', categoriaId: 6, conta: 'B' },
  { dia: 22, descricao: 'CINEMA KINOPLEX', valor: 4500, tipo: 'saida', categoriaId: 7, conta: 'A' },
  { dia: 4, descricao: 'PADARIA DO BAIRRO', valor: 1590, tipo: 'saida', categoriaId: 10, conta: 'A' },
  { dia: 13, descricao: 'PADARIA DO BAIRRO', valor: 2210, tipo: 'saida', categoriaId: 10, conta: 'A' },
  { dia: 24, descricao: 'LAVANDERIA EXPRESSA', valor: 1870, tipo: 'saida', categoriaId: 10, conta: 'B' },
  { dia: 16, descricao: 'COMPRA ELETRONICOS FASTSHOP', valor: 185000, tipo: 'saida', categoriaId: 9, conta: 'A' },
  // par de transferência entre contas próprias — ignorado nas duas pontas (RN2)
  { dia: 10, descricao: 'PIX TRANSFER PRA MIM', valor: 100000, tipo: 'saida', categoriaId: null, conta: 'A', ignorada: true, motivo: 'transferencia_propria' },
  { dia: 11, descricao: 'PIX TRANSFER RECEBIDO', valor: 100000, tipo: 'entrada', categoriaId: null, conta: 'B', ignorada: true, motivo: 'transferencia_propria' },
];

type MockOrcamento = Orcamento & { mes: string };

interface MockState {
  me: Me;
  bancos: Banco[];
  conexoes: Conexao[];
  contas: Conta[];
  transacoes: Transacao[];
  orcamentos: MockOrcamento[];
  regras: Regra[];
  nextId: number;
}

const BANCOS: Banco[] = [
  { codigo: 'alfa', nome: 'Banco Alfa', logo_url: null },
  { codigo: 'beta', nome: 'Banco Beta', logo_url: null },
  { codigo: 'gama', nome: 'Digital Gama', logo_url: null },
];

function monthOf(isoDate: string): string {
  return isoDate.slice(0, 7);
}

function nivelAlerta(gasto: number, limite: number): AlertaNivel {
  if (limite <= 0) return gasto > 0 ? 'estourado' : 'ok';
  if (gasto * 100 >= limite * 100) return 'estourado';
  if (limite * 80 <= gasto * 100) return 'atencao';
  return 'ok';
}

function percentual(gasto: number, limite: number): number {
  if (limite <= 0) return gasto > 0 ? 100 : 0;
  return Math.floor((gasto * 100) / limite);
}

function gastoMes(transacoes: Transacao[], mes: string, categoriaId: number | null): number {
  return transacoes
    .filter(
      (t) =>
        t.tipo === 'saida' &&
        !t.ignorada &&
        monthOf(t.data) === mes &&
        (categoriaId == null || t.categoria?.id === categoriaId),
    )
    .reduce((acc, t) => acc + t.valor_centavos, 0);
}

function buildMonthTransactions(
  mes: string,
  contaA: number,
  contaB: number,
  startId: number,
): { transacoes: Transacao[]; nextId: number } {
  let id = startId;
  const transacoes = MONTH_TEMPLATE.map((tpl) => {
    const dia = String(tpl.dia).padStart(2, '0');
    return {
      id: id++,
      data: `${mes}-${dia}`,
      descricao: tpl.descricao,
      valor_centavos: tpl.valor,
      tipo: tpl.tipo,
      categoria: categoriaRef(tpl.categoriaId),
      categoria_origem: tpl.ignorada ? 'nao_categorizada' : 'regra_padrao',
      conta_id: tpl.conta === 'A' ? contaA : contaB,
      ignorada: tpl.ignorada ?? false,
      ignorada_motivo: tpl.motivo ?? null,
    } satisfies Transacao;
  });
  return { transacoes, nextId: id };
}

function makeOrcamento(
  escopo: 'geral' | 'categoria',
  categoriaId: number | null,
  categoriaNome: string | null,
  limite: number,
  transacoes: Transacao[],
  mes: string,
): MockOrcamento {
  const gasto = gastoMes(transacoes, mes, categoriaId);
  return {
    escopo,
    categoria_id: categoriaId,
    categoria_nome: categoriaNome,
    limite_centavos: limite,
    gasto_centavos: gasto,
    percentual: percentual(gasto, limite),
    alerta: nivelAlerta(gasto, limite),
    mes,
  };
}

function seedState(): MockState {
  const mesAtual = currentMonthKey();
  const meses = [addMonths(mesAtual, -2), addMonths(mesAtual, -1), mesAtual];

  const contas: Conta[] = [
    { id: 1, nome: 'Conta corrente Alfa', tipo: 'corrente', banco: 'Banco Alfa', saldo_centavos: 312540, moeda: 'BRL' },
    { id: 2, nome: 'Poupança Alfa', tipo: 'poupanca', banco: 'Banco Alfa', saldo_centavos: 845000, moeda: 'BRL' },
  ];

  let nextId = 1;
  const transacoes: Transacao[] = [];
  for (const mes of meses) {
    const built = buildMonthTransactions(mes, 1, 2, nextId);
    transacoes.push(...built.transacoes);
    nextId = built.nextId;
  }

  const orcamentos: MockOrcamento[] = [];
  for (const mes of meses) {
    orcamentos.push(
      makeOrcamento('geral', null, null, 400000, transacoes, mes),
      makeOrcamento('categoria', 1, 'Mercado', 120000, transacoes, mes),
      makeOrcamento('categoria', 2, 'Delivery e restaurantes', 50000, transacoes, mes),
      makeOrcamento('categoria', 9, 'Compras', 100000, transacoes, mes),
    );
  }

  return {
    me: {
      id: 1,
      nome: 'Ana Souza',
      email: 'ana@exemplo.com',
      renda_mensal_centavos: 500000,
      renda_informada: true,
    },
    bancos: BANCOS,
    conexoes: [
      {
        id: 1,
        banco_codigo: 'alfa',
        banco_nome: 'Banco Alfa',
        status: 'ativa',
        consentimento_em: `${addMonths(mesAtual, -2)}-01T12:00:00-03:00`,
        expira_em: `${addMonths(mesAtual, 10)}-01T12:00:00-03:00`,
        ultima_sincronizacao_em: `${mesAtual}-02T09:30:00-03:00`,
        erro_mensagem: null,
      },
    ],
    contas,
    transacoes,
    orcamentos,
    regras: [
      { id: 1, escopo: 'padrao', palavra_chave: 'supermercado', categoria_id: 1, categoria: categoriaRef(1), prioridade: 100, ativa: true },
      { id: 2, escopo: 'padrao', palavra_chave: 'ifood', categoria_id: 2, categoria: categoriaRef(2), prioridade: 100, ativa: true },
      { id: 3, escopo: 'usuario', palavra_chave: 'uber', categoria_id: 3, categoria: categoriaRef(3), prioridade: 100, ativa: true },
    ],
    nextId,
  };
}

let state: MockState = seedState();

/** Reinicia o estado do mock (útil em testes). */
export function resetMockState(): void {
  state = seedState();
}

function buildDashboard(mes: string): Dashboard {
  const doMes = state.transacoes.filter((t) => monthOf(t.data) === mes);
  const gastos = doMes
    .filter((t) => t.tipo === 'saida' && !t.ignorada)
    .reduce((acc, t) => acc + t.valor_centavos, 0);
  const entradas = doMes
    .filter((t) => t.tipo === 'entrada' && !t.ignorada)
    .reduce((acc, t) => acc + t.valor_centavos, 0);

  const porCategoria = new Map<number, DashboardCategoria>();
  for (const t of doMes) {
    if (t.tipo !== 'saida' || t.ignorada || !t.categoria) continue;
    const current = porCategoria.get(t.categoria.id) ?? {
      id: t.categoria.id,
      nome: t.categoria.nome,
      gasto_centavos: 0,
      percentual: 0,
    };
    current.gasto_centavos += t.valor_centavos;
    porCategoria.set(t.categoria.id, current);
  }
  const categorias = [...porCategoria.values()]
    .map((c) => ({
      ...c,
      percentual: gastos > 0 ? Math.round((c.gasto_centavos * 100) / gastos) : 0,
    }))
    .sort((a, b) => b.gasto_centavos - a.gasto_centavos);

  const alertas: DashboardAlerta[] = state.orcamentos
    .filter((o) => o.mes === mes && o.alerta !== 'ok')
    .map((o) => ({
      escopo: o.escopo,
      nivel: o.alerta,
      percentual: o.percentual,
      categoria_id: o.categoria_id,
      categoria_nome: o.categoria_nome,
    }));

  const renda = state.me.renda_mensal_centavos;
  return {
    mes,
    renda_mensal_centavos: renda,
    renda_informada: state.me.renda_informada,
    gastos_centavos: gastos,
    saldo_disponivel_centavos: state.me.renda_informada && renda != null ? renda - gastos : null,
    entradas_recebidas_centavos: entradas,
    total_transacoes: doMes.length,
    categorias,
    alertas,
    ultima_sincronizacao_em:
      state.conexoes.find((c) => c.status === 'ativa')?.ultima_sincronizacao_em ?? null,
  };
}

function filterTransacoes(query: TransacoesQuery): Paginated<Transacao> {
  let list = [...state.transacoes];
  if (query.mes) list = list.filter((t) => monthOf(t.data) === query.mes);
  if (query.tipo) list = list.filter((t) => t.tipo === query.tipo);
  if (query.categoria_id != null) list = list.filter((t) => t.categoria?.id === query.categoria_id);
  if (query.conta_id != null) list = list.filter((t) => t.conta_id === query.conta_id);
  if (query.ignorada != null) list = list.filter((t) => t.ignorada === query.ignorada);
  if (query.busca) {
    const needle = query.busca.toLowerCase();
    list = list.filter((t) => t.descricao.toLowerCase().includes(needle));
  }
  list.sort((a, b) => (a.data === b.data ? b.id - a.id : a.data < b.data ? 1 : -1));

  const page = query.page ?? 1;
  const total = list.length;
  const start = (page - 1) * PER_PAGE;
  return {
    data: list.slice(start, start + PER_PAGE),
    meta: { page, per_page: PER_PAGE, total },
  };
}

function upsertOrcamento(
  mes: string,
  escopo: 'geral' | 'categoria',
  categoriaId: number | null,
  categoriaNome: string | null,
  limite: number,
): MockOrcamento {
  const gasto = gastoMes(state.transacoes, mes, categoriaId);
  const existente = state.orcamentos.find(
    (o) => o.mes === mes && o.escopo === escopo && o.categoria_id === categoriaId,
  );
  if (existente) {
    existente.limite_centavos = limite;
    existente.gasto_centavos = gasto;
    existente.percentual = percentual(gasto, limite);
    existente.alerta = nivelAlerta(gasto, limite);
    return existente;
  }
  const novo: MockOrcamento = {
    escopo,
    categoria_id: categoriaId,
    categoria_nome: categoriaNome,
    limite_centavos: limite,
    gasto_centavos: gasto,
    percentual: percentual(gasto, limite),
    alerta: nivelAlerta(gasto, limite),
    mes,
  };
  state.orcamentos.push(novo);
  return novo;
}

interface MockRequestOptions {
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
}

function route(
  method: string,
  segments: string[],
  body: Record<string, unknown>,
  query: MockRequestOptions['query'],
): unknown {
  const [head, second, third, fourth] = segments;

  switch (head) {
    case 'register': {
      state.me = {
        id: 1,
        nome: String(body.nome ?? 'Você'),
        email: String(body.email ?? state.me.email),
        renda_mensal_centavos: null,
        renda_informada: false,
      };
      return { user: { id: state.me.id, nome: state.me.nome, email: state.me.email }, token: 'mock-token' };
    }
    case 'login':
      return { user: { id: state.me.id, nome: state.me.nome, email: state.me.email }, token: 'mock-token' };
    case 'logout':
      return undefined;
    case 'me': {
      if (second === 'renda' && method === 'PUT') {
        const valor = body.renda_mensal_centavos;
        state.me.renda_mensal_centavos = valor == null ? null : Number(valor);
        state.me.renda_informada = valor != null;
      }
      return state.me;
    }
    case 'bancos':
      return state.bancos;
    case 'conexoes': {
      if (method === 'GET') return state.conexoes;
      if (method === 'POST') {
        const codigo = String(body.banco_codigo ?? '');
        const banco = state.bancos.find((b) => b.codigo === codigo);
        if (!banco) throw new ApiError('BANCO_INVALIDO', 'Banco não encontrado.', 422);
        const existente = state.conexoes.find(
          (c) => c.banco_codigo === codigo && c.status === 'ativa',
        );
        if (existente) return existente;
        const conexao: Conexao = {
          id: state.nextId++,
          banco_codigo: codigo,
          banco_nome: banco.nome,
          status: 'ativa',
          consentimento_em: new Date().toISOString(),
          expira_em: null,
          ultima_sincronizacao_em: null,
          erro_mensagem: null,
        };
        state.conexoes.push(conexao);
        return conexao;
      }
      if (method === 'DELETE' && second) {
        const conexao = state.conexoes.find((c) => c.id === Number(second));
        if (!conexao) throw new ApiError('NAO_ENCONTRADO', 'Conexão não encontrada.', 404);
        conexao.status = 'revogada';
        return undefined;
      }
      return state.conexoes;
    }
    case 'contas':
      return state.contas;
    case 'transacoes': {
      if (second && third === 'categoria' && method === 'PATCH') {
        const tx = findTx(second);
        const payload = body as unknown as CorrigirCategoriaBody;
        tx.categoria = categoriaRef(Number(payload.categoria_id));
        tx.categoria_origem = 'usuario';
        if (payload.criar_regra) {
          const chave = (payload.palavra_chave?.trim() || derivarPalavraChave(tx.descricao)).toLowerCase();
          if (chave) {
            // RN4: uma keyword = uma linha por dono (upsert).
            const existente = state.regras.find(
              (r) => r.escopo === 'usuario' && r.palavra_chave.toLowerCase() === chave,
            );
            if (existente) {
              existente.categoria_id = Number(payload.categoria_id);
              existente.categoria = categoriaRef(Number(payload.categoria_id));
            } else {
              state.regras.push({
                id: state.nextId++,
                escopo: 'usuario',
                palavra_chave: chave,
                categoria_id: Number(payload.categoria_id),
                categoria: categoriaRef(Number(payload.categoria_id)),
                prioridade: 100,
                ativa: true,
              });
            }
          }
        }
        return tx;
      }
      if (second && third === 'ignorar' && method === 'PATCH') {
        const tx = findTx(second);
        const ignorada = Boolean(body.ignorada);
        tx.ignorada = ignorada;
        tx.ignorada_motivo = ignorada ? 'manual' : null;
        if (!ignorada) {
          const par = state.transacoes.find(
            (t) =>
              t.id !== tx.id &&
              t.valor_centavos === tx.valor_centavos &&
              t.tipo !== tx.tipo &&
              t.ignorada_motivo === 'transferencia_propria',
          );
          if (par) {
            par.ignorada = false;
            par.ignorada_motivo = null;
          }
        }
        return tx;
      }
      if (second && method === 'GET') {
        return findTx(second);
      }
      return filterTransacoes({
        mes: query?.mes as string | undefined,
        tipo: query?.tipo as TransacaoTipo | undefined,
        categoria_id: query?.categoria_id != null ? Number(query.categoria_id) : undefined,
        conta_id: query?.conta_id != null ? Number(query.conta_id) : undefined,
        ignorada: query?.ignorada != null ? String(query.ignorada) === 'true' : undefined,
        busca: query?.busca as string | undefined,
        page: query?.page != null ? Number(query.page) : undefined,
      });
    }
    case 'categorias':
      return CATEGORIAS;
    case 'regras': {
      if (method === 'GET') return state.regras;
      if (method === 'POST') {
        const payload = body as unknown as RegraBody;
        const regra: Regra = {
          id: state.nextId++,
          escopo: 'usuario',
          palavra_chave: payload.palavra_chave,
          categoria_id: payload.categoria_id,
          categoria: categoriaRef(payload.categoria_id),
          prioridade: payload.prioridade ?? 100,
          ativa: payload.ativa ?? true,
        };
        state.regras.push(regra);
        return regra;
      }
      if (second) {
        const regra = state.regras.find((r) => r.id === Number(second));
        if (!regra) throw new ApiError('NAO_ENCONTRADO', 'Regra não encontrada.', 404);
        if (method === 'PATCH') {
          if (body.palavra_chave != null) regra.palavra_chave = String(body.palavra_chave);
          if (body.categoria_id != null) {
            regra.categoria_id = Number(body.categoria_id);
            regra.categoria = categoriaRef(regra.categoria_id);
          }
          if (body.ativa != null) regra.ativa = Boolean(body.ativa);
          return regra;
        }
        if (method === 'DELETE') {
          state.regras = state.regras.filter((r) => r.id !== regra.id);
          return undefined;
        }
      }
      return state.regras;
    }
    case 'orcamentos': {
      const mes = second ?? (query?.mes as string | undefined) ?? currentMonthKey();
      if (third === 'geral' && method === 'PUT') {
        return upsertOrcamento(mes, 'geral', null, null, Number(body.limite_centavos ?? 0));
      }
      if (third === 'categorias' && fourth) {
        const categoriaId = Number(fourth);
        const cat = CATEGORIAS.find((c) => c.id === categoriaId);
        if (method === 'PUT') {
          return upsertOrcamento(
            mes,
            'categoria',
            categoriaId,
            cat?.nome ?? null,
            Number(body.limite_centavos ?? 0),
          );
        }
        if (method === 'DELETE') {
          state.orcamentos = state.orcamentos.filter(
            (o) => !(o.mes === mes && o.escopo === 'categoria' && o.categoria_id === categoriaId),
          );
          return undefined;
        }
      }
      return state.orcamentos.filter((o) => o.mes === mes);
    }
    case 'dashboard': {
      const mes = (query?.mes as string | undefined) ?? currentMonthKey();
      return buildDashboard(mes);
    }
    default:
      throw new ApiError('NAO_ENCONTRADO', `Rota mock desconhecida: ${segments.join('/')}`, 404);
  }
}

function findTx(id: string): Transacao {
  const tx = state.transacoes.find((t) => t.id === Number(id));
  if (!tx) throw new ApiError('NAO_ENCONTRADO', 'Transação não encontrada.', 404);
  return tx;
}

const GENERICOS = new Set([
  'pagto',
  'compra',
  'debito',
  'credito',
  'cartao',
  'pix',
  'ted',
  'doc',
  'transferencia',
  'pagamento',
]);

/** Deriva uma palavra-chave determinística da descrição (RN4). */
function derivarPalavraChave(descricao: string): string {
  const normalizada = descricao
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const tokens = normalizada
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .filter(
      (token) =>
        token.length >= 3 &&
        !GENERICOS.has(token) &&
        !/^\d+$/.test(token) &&
        !/^parc/.test(token),
    );
  if (tokens.length === 0) return '';
  tokens.sort((a, b) => b.length - a.length);
  return tokens[0];
}

function syncResumo(): SyncResumo {
  // Reimportação da mesma janela: tudo duplicado (RN1).
  const recebidas = state.transacoes.length;
  return {
    recebidas,
    novas: 0,
    duplicadas: recebidas,
    ignoradas: 2,
    categorizadas: 0,
    transferencias_pareadas: 1,
    erros: 0,
  };
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function mockRequest<T>(
  method: string,
  path: string,
  options: MockRequestOptions = {},
): Promise<T> {
  await delay(220);
  const body = (options.body ?? {}) as Record<string, unknown>;
  const segments = path.replace(/^\/+|\/+$/g, '').split('/');

  // sincronização é uma ação dedicada da conexão
  if (segments[0] === 'conexoes' && segments[2] === 'sincronizar') {
    const conexao = state.conexoes.find((c) => c.id === Number(segments[1]));
    if (!conexao) throw new ApiError('NAO_ENCONTRADO', 'Conexão não encontrada.', 404);
    conexao.ultima_sincronizacao_em = new Date().toISOString();
    return syncResumo() as T;
  }

  return route(method, segments, body, options.query) as T;
}
