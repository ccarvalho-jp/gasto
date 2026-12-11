import { describe, expect, it } from '@jest/globals';

import {
  addMonths,
  centavosToInputValue,
  formatCentavos,
  formatCentavosShort,
  formatDate,
  formatDateTime,
  formatPercent,
  monthKeyFromDate,
  monthLabel,
  parseReaisToCentavos,
} from '../format';

describe('formatCentavos', () => {
  it('formata centavos inteiros como R$ com milhar e vírgula', () => {
    expect(formatCentavos(123456)).toBe('R$ 1.234,56');
    expect(formatCentavos(0)).toBe('R$ 0,00');
    expect(formatCentavos(5)).toBe('R$ 0,05');
    expect(formatCentavos(100)).toBe('R$ 1,00');
  });

  it('trata valores negativos e nulos', () => {
    expect(formatCentavos(-123456)).toBe('-R$ 1.234,56');
    expect(formatCentavos(null)).toBe('—');
    expect(formatCentavos(undefined)).toBe('—');
  });

  it('não usa ponto decimal nem float', () => {
    expect(formatCentavos(100000000)).toBe('R$ 1.000.000,00');
  });
});

describe('formatCentavosShort', () => {
  it('remove os centavos', () => {
    expect(formatCentavosShort(123499)).toBe('R$ 1.235');
    expect(formatCentavosShort(100000)).toBe('R$ 1.000');
  });
});

describe('parseReaisToCentavos', () => {
  it('aceita formatos PT-BR e devolve centavos inteiros', () => {
    expect(parseReaisToCentavos('1.234,56')).toBe(123456);
    expect(parseReaisToCentavos('1234,56')).toBe(123456);
    expect(parseReaisToCentavos('R$ 1234,56')).toBe(123456);
    expect(parseReaisToCentavos('1234.56')).toBe(123456);
    expect(parseReaisToCentavos('1234')).toBe(123400);
    expect(parseReaisToCentavos('0,05')).toBe(5);
  });

  it('trata separador de milhar sem vírgula', () => {
    expect(parseReaisToCentavos('1.234')).toBe(123400);
  });

  it('devolve null quando não há dígito', () => {
    expect(parseReaisToCentavos('')).toBeNull();
    expect(parseReaisToCentavos('R$')).toBeNull();
    expect(parseReaisToCentavos(null)).toBeNull();
  });

  it('faz ida e volta com formatCentavos', () => {
    expect(parseReaisToCentavos(formatCentavos(98765))).toBe(98765);
  });
});

describe('centavosToInputValue', () => {
  it('gera valor de input sem símbolo', () => {
    expect(centavosToInputValue(123456)).toBe('1.234,56');
    expect(centavosToInputValue(0)).toBe('0,00');
    expect(centavosToInputValue(null)).toBe('');
  });
});

describe('meses e datas', () => {
  it('converte Date em YYYY-MM', () => {
    expect(monthKeyFromDate(new Date(2026, 0, 15))).toBe('2026-01');
    expect(monthKeyFromDate(new Date(2026, 11, 1))).toBe('2026-12');
  });

  it('soma meses cruzando o ano', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-12', 1)).toBe('2027-01');
  });

  it('rotula o mês em PT-BR', () => {
    expect(monthLabel('2026-01')).toBe('janeiro de 2026');
    expect(monthLabel('2026-12')).toBe('dezembro de 2026');
  });

  it('formata datas', () => {
    expect(formatDate('2026-01-05')).toBe('05/01/2026');
    expect(formatPercent(80)).toBe('80%');
    expect(formatDateTime(null)).toBe('—');
  });
});
