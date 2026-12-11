/** Contratos de dados espelhando a API REST do Gastô (.specs/features/mvp/spec.md). */

export interface User {
  id: number;
  nome: string;
  email: string;
}

export interface Me extends User {
  renda_mensal_centavos: number | null;
  renda_informada: boolean;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Banco {
  codigo: string;
  nome: string;
  logo_url: string | null;
}

export type ConexaoStatus = 'pendente' | 'ativa' | 'expirada' | 'erro' | 'revogada';

export interface Conexao {
  id: number;
  banco_codigo: string;
  banco_nome: string;
  status: ConexaoStatus;
  consentimento_em: string | null;
  expira_em: string | null;
  ultima_sincronizacao_em: string | null;
  erro_mensagem: string | null;
}

export type ContaTipo = 'corrente' | 'poupanca';

export interface Conta {
  id: number;
  nome: string;
  tipo: ContaTipo;
  banco: string | null;
  saldo_centavos: number;
  moeda: string;
}

export type TransacaoTipo = 'entrada' | 'saida';

export type CategoriaOrigem =
  | 'usuario'
  | 'regra_usuario'
  | 'regra_padrao'
  | 'nao_categorizada';

export interface CategoriaRef {
  id: number;
  nome: string;
}

export interface Transacao {
  id: number;
  data: string;
  descricao: string;
  valor_centavos: number;
  tipo: TransacaoTipo;
  categoria: CategoriaRef | null;
  categoria_origem: CategoriaOrigem;
  conta_id: number;
  ignorada: boolean;
  ignorada_motivo?: 'transferencia_propria' | 'manual' | null;
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; per_page: number; total: number };
}

export interface Categoria {
  id: number;
  slug: string;
  nome: string;
  icone: string | null;
  cor: string | null;
  is_sistema: boolean;
  ordem: number;
}

export interface Regra {
  id: number;
  escopo: 'padrao' | 'usuario';
  palavra_chave: string;
  categoria_id: number;
  categoria: CategoriaRef | null;
  prioridade: number;
  ativa: boolean;
}

export type AlertaNivel = 'ok' | 'atencao' | 'estourado';

export interface Orcamento {
  escopo: 'geral' | 'categoria';
  categoria_id: number | null;
  categoria_nome: string | null;
  limite_centavos: number;
  gasto_centavos: number;
  percentual: number;
  alerta: AlertaNivel;
}

export interface DashboardCategoria {
  id: number;
  nome: string;
  gasto_centavos: number;
  percentual: number;
}

export interface DashboardAlerta {
  escopo: 'geral' | 'categoria';
  nivel: AlertaNivel;
  percentual: number;
  categoria_id: number | null;
  categoria_nome: string | null;
}

export interface Dashboard {
  mes: string;
  renda_mensal_centavos: number | null;
  renda_informada: boolean;
  gastos_centavos: number;
  saldo_disponivel_centavos: number | null;
  entradas_recebidas_centavos: number;
  total_transacoes: number;
  categorias: DashboardCategoria[];
  alertas: DashboardAlerta[];
  ultima_sincronizacao_em: string | null;
}

export interface SyncResumo {
  recebidas: number;
  novas: number;
  duplicadas: number;
  ignoradas: number;
  categorizadas: number;
  transferencias_pareadas: number;
  erros: number;
}

export interface TransacoesQuery {
  mes?: string;
  tipo?: TransacaoTipo;
  categoria_id?: number;
  conta_id?: number;
  ignorada?: boolean;
  busca?: string;
  page?: number;
}

export interface CorrigirCategoriaBody {
  categoria_id: number;
  criar_regra?: boolean;
  aplicar_retroativamente?: boolean;
  palavra_chave?: string;
}

export interface RegraBody {
  palavra_chave: string;
  categoria_id: number;
  ativa?: boolean;
  prioridade?: number;
}
