/**
 * Formatação de dinheiro (sempre centavos inteiros vindos da API), números, datas e meses.
 * Regra do produto: dinheiro NUNCA entra/sai da API como float — só centavos inteiros.
 */

const GROUP = /(\d)(?=(\d{3})+(?!\d))/g;

function groupThousands(intDigits: string): string {
  return intDigits.replace(GROUP, '$1.');
}

/** 123456 -> "R$ 1.234,56"; negativo -> "-R$ 1.234,56"; null -> "—". */
export function formatCentavos(centavos: number | null | undefined): string {
  if (centavos == null || !Number.isFinite(centavos)) return '—';
  const rounded = Math.round(centavos);
  const negative = rounded < 0;
  const abs = Math.abs(rounded);
  const reais = Math.floor(abs / 100);
  const cents = abs % 100;
  const value = `R$ ${groupThousands(String(reais))},${String(cents).padStart(2, '0')}`;
  return negative ? `-${value}` : value;
}

/** 123456 -> "R$ 1.234" (sem centavos), para eixos e rótulos curtos. */
export function formatCentavosShort(centavos: number | null | undefined): string {
  if (centavos == null || !Number.isFinite(centavos)) return '—';
  const negative = centavos < 0;
  const reais = Math.round(Math.abs(centavos) / 100);
  return `${negative ? '-' : ''}R$ ${groupThousands(String(reais))}`;
}

/**
 * Interpreta um valor digitado em reais (PT-BR) e devolve centavos inteiros.
 * Aceita "1.234,56", "1234,56", "R$ 1234,56", "1234.56", "1.234" e "1234".
 * Retorna null se não houver dígito reconhecível.
 */
export function parseReaisToCentavos(input: string | null | undefined): number | null {
  if (input == null) return null;
  const cleaned = input.replace(/[^\d.,-]/g, '').trim();
  if (!cleaned) return null;

  const negative = cleaned.trimStart().startsWith('-');
  const body = cleaned.replace(/-/g, '');
  if (!body) return null;

  const lastComma = body.lastIndexOf(',');
  const lastDot = body.lastIndexOf('.');
  const lastSep = Math.max(lastComma, lastDot);

  let intPart: string;
  let fracPart: string;

  if (lastSep === -1) {
    intPart = body;
    fracPart = '';
  } else {
    const frac = body.slice(lastSep + 1);
    // "1.234" (sem vírgula) é milhar, não decimal.
    if (frac.length === 3 && lastComma === -1 && lastDot === lastSep) {
      intPart = body.replace(/[.,]/g, '');
      fracPart = '';
    } else {
      intPart = body.slice(0, lastSep);
      fracPart = frac;
    }
  }

  const intDigits = intPart.replace(/\D/g, '');
  const fracDigits = fracPart.replace(/\D/g, '').padEnd(2, '0').slice(0, 2);
  if (!intDigits && !fracDigits) return null;

  const reais = Number.parseInt(intDigits || '0', 10);
  const cents = Number.parseInt(fracDigits || '0', 10);
  const total = reais * 100 + cents;
  if (!Number.isFinite(total)) return null;
  return negative ? -total : total;
}

/** 123456 -> "1.234,56" (valor para input, sem "R$"). */
export function centavosToInputValue(centavos: number | null | undefined): string {
  if (centavos == null || !Number.isFinite(centavos)) return '';
  const negative = centavos < 0;
  const abs = Math.abs(Math.round(centavos));
  const reais = Math.floor(abs / 100);
  const cents = abs % 100;
  return `${negative ? '-' : ''}${groupThousands(String(reais))},${String(cents).padStart(2, '0')}`;
}

/** "2026-01" a partir de uma Date (fuso local). */
export function monthKeyFromDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/** Mês corrente no formato YYYY-MM. */
export function currentMonthKey(): string {
  return monthKeyFromDate(new Date());
}

/** "2026-01" + delta em meses -> "2026-02". */
export function addMonths(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map((v) => Number.parseInt(v, 10));
  if (!Number.isFinite(y) || !Number.isFinite(m)) return monthKey;
  const base = new Date(y, m - 1 + delta, 1);
  return monthKeyFromDate(base);
}

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

/** "2026-01" -> "janeiro de 2026". */
export function monthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map((v) => Number.parseInt(v, 10));
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) return monthKey;
  return `${MONTHS[m - 1]} de ${y}`;
}

/** "2026-01-05" -> "05/01". */
export function formatDateShort(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length < 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

/** "2026-01-05" -> "05/01/2026". */
export function formatDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length < 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

/** ISO datetime -> "11/12 às 14:30". */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month} às ${hour}:${minute}`;
}

/** 0.8 -> "80%". Inteiros já percentuais passam direto. */
export function formatPercent(percent: number | null | undefined): string {
  if (percent == null || !Number.isFinite(percent)) return '—';
  return `${Math.round(percent)}%`;
}

/** Primeira letra maiúscula, para sentença case. */
export function sentenceCase(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}
