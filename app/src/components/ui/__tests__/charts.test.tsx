import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { CategoryBars, ProgressBar } from '../charts';

describe('ProgressBar', () => {
  it('expõe o rótulo acessível e o valor', async () => {
    await render(<ProgressBar percent={88} alerta="atencao" accessibilityLabel="Orçamento geral: 88%" />);
    const bar = screen.getByLabelText('Orçamento geral: 88%');
    expect(bar).toBeTruthy();
    expect(bar.props.accessibilityRole).toBe('progressbar');
    expect(bar.props.accessibilityValue.now).toBe(88);
  });

  it('limita o preenchimento a 100% quando estoura', async () => {
    await render(<ProgressBar percent={185} alerta="estourado" accessibilityLabel="Compras: 185%" />);
    const bar = screen.getByLabelText('Compras: 185%');
    expect(bar.props.accessibilityValue.now).toBe(100);
  });
});

describe('CategoryBars', () => {
  it('renderiza cada categoria com seu valor', async () => {
    await render(
      <CategoryBars
        items={[
          { id: 1, nome: 'Mercado', gasto_centavos: 106460, percentual: 28 },
          { id: 9, nome: 'Compras', gasto_centavos: 185000, percentual: 50 },
        ]}
      />,
    );
    expect(screen.getByText('Mercado')).toBeTruthy();
    expect(screen.getByText('Compras')).toBeTruthy();
    expect(screen.getByText('R$ 1.850,00')).toBeTruthy();
  });
});
