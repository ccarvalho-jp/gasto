<?php

namespace App\Providers\Bank;

use App\Contracts\Bank\BankProvider;
use App\Contracts\Bank\DTO\BancoDTO;
use App\Contracts\Bank\DTO\ConexaoRef;
use App\Contracts\Bank\DTO\ContaBancariaDTO;
use App\Contracts\Bank\DTO\TransacaoBancariaDTO;
use Carbon\CarbonImmutable;

/**
 * Provedor fictício e determinístico. Mesma entrada → mesma saída; o seed é
 * ancorado numa data injetável (default: início do mês corrente), de modo que
 * o demo mostra os últimos 3 meses e os testes injetam uma âncora fixa.
 *
 * O provider NÃO escreve no banco: apenas devolve DTOs. A idempotência (RN1),
 * o pareamento (RN2) e a categorização (RN3) são do caso de uso de importação.
 *
 * O banco da conexão é codificado em `conexaoId` no formato `<banco>#<uuid>`
 * (detalhe interno do mock; a Pluggy resolve isso pela própria API).
 */
final class MockProvider implements BankProvider
{
    /** Catálogo fixo de bancos fictícios. */
    public const BANCOS = [
        'alfa' => 'Banco Alfa',
        'beta' => 'Banco Beta',
        'gama' => 'Digital Gama',
    ];

    private const CONTAS = [
        'alfa' => [['corrente', 'Conta corrente', 1523450], ['poupanca', 'Poupança', 800000]],
        'beta' => [['corrente', 'Conta corrente', 320000]],
        'gama' => [['corrente', 'Conta corrente', 98500], ['poupanca', 'Poupança', 1200000]],
    ];

    /**
     * Template mensal: [conta_tipo, dia, descrição, valor_centavos, tipo].
     * Repetido nos 3 meses da janela. Cobre todos os casos do Gate 1.
     *
     * @var array<string, list<array{0:string,1:int,2:string,3:int,4:string}>>
     */
    private const TEMPLATE = [
        'alfa' => [
            ['corrente', 5, 'SALARIO EMPRESA XYZ LTDA', 500000, 'entrada'],
            ['corrente', 6, 'APLICACAO AUTOMATICA', 20000, 'saida'],
            ['poupanca', 6, 'APLICACAO AUTOMATICA', 20000, 'entrada'],
            ['corrente', 7, 'SUPERMERCADO BOM PRECO', 32750, 'saida'],
            ['corrente', 9, 'IFOOD *PEDIDO', 8740, 'saida'],
            ['corrente', 10, 'ENEL DISTRIBUICAO', 18000, 'saida'],
            ['corrente', 11, 'UBER *TRIP', 2750, 'saida'],
            ['corrente', 12, 'VIVO FIBRA INTERNET', 9990, 'saida'],
            ['corrente', 13, 'PIX TRANSFER ENVIADO', 50000, 'saida'],
            ['corrente', 15, 'NETFLIX.COM', 5590, 'saida'],
            ['corrente', 16, 'DROGARIA SAO PAULO', 4590, 'saida'],
            ['corrente', 18, 'AMAZON BR', 15990, 'saida'],
            ['corrente', 20, 'SPOTIFY AB', 2190, 'saida'],
            ['corrente', 21, 'MERCADO SAO JOSE', 28400, 'saida'],
            ['corrente', 22, 'CINEMARK', 12000, 'saida'],
            ['corrente', 24, 'IFOOD *PEDIDO', 6390, 'saida'],
            ['corrente', 26, 'UBER *TRIP', 3120, 'saida'],
            // Caso ambíguo: nenhuma regra casa → "Outros".
            ['corrente', 27, 'DEBITO DIVERSOS 4471', 5000, 'saida'],
            // Transferência de um lado só: contraparte ausente → conta como gasto.
            ['corrente', 28, 'TED 000000 SEM CONTRAPARTE', 150000, 'saida'],
        ],
        'beta' => [
            ['corrente', 8, 'RESTAURANTE SABOR CASEIRO', 7250, 'saida'],
            ['corrente', 14, 'PIX TRANSFER RECEBIDO', 50000, 'entrada'],
            ['corrente', 19, 'POSTO IPIRANGA', 21000, 'saida'],
        ],
        'gama' => [
            ['corrente', 4, 'SALARIO FREELA', 120000, 'entrada'],
            ['corrente', 10, '99APP *CORRIDA', 1890, 'saida'],
            ['corrente', 17, 'SHOPEE BRASIL', 7540, 'saida'],
            ['corrente', 23, 'CINEMA UCI', 9000, 'saida'],
        ],
    ];

    private const MESES = 3;

    private CarbonImmutable $anchor;

    public function __construct(?\DateTimeImmutable $ancora = null)
    {
        $this->anchor = CarbonImmutable::instance(
            $ancora ?? CarbonImmutable::now(config('app.timezone'))
        )->startOfMonth();
    }

    public function listarBancos(): array
    {
        return array_map(
            fn (string $codigo, string $nome) => new BancoDTO($codigo, $nome),
            array_keys(self::BANCOS),
            array_values(self::BANCOS),
        );
    }

    public function listarContas(ConexaoRef $conexao): array
    {
        $banco = $this->bancoDaConexao($conexao);

        return array_map(
            fn (array $c) => new ContaBancariaDTO(
                idExterno: "mock-conta-{$banco}-{$c[0]}",
                nome: $c[1],
                tipo: $c[0],
                saldoCentavos: $c[2],
            ),
            self::CONTAS[$banco],
        );
    }

    public function listarTransacoes(ConexaoRef $conexao, \DateTimeImmutable $desde): array
    {
        $banco = $this->bancoDaConexao($conexao);
        $limite = CarbonImmutable::instance($desde)->startOfDay();
        $hoje = CarbonImmutable::now(config('app.timezone'))->startOfDay();
        $transacoes = [];

        for ($m = self::MESES - 1; $m >= 0; $m--) {
            $mes = $this->anchor->subMonths($m);
            $indice = self::MESES - $m; // 1..3 (variação determinística)

            foreach (self::TEMPLATE[$banco] as $indiceTemplate => $linha) {
                [$contaTipo, $dia, $descricao, $valor, $tipo] = $linha;
                $data = $mes->addDays($dia - 1);
                if ($data->lessThan($limite)) {
                    continue;
                }
                // No mês corrente, não inventar transações no futuro: o demo
                // mostra o mês até hoje. Com âncora passada (testes), nada é cortado.
                if ($data->greaterThan($hoje)) {
                    continue;
                }

                // id derivado de (banco, data, posição no template) — INDEPENDENTE
                // da janela de sincronização. Um contador por chamada mudaria o id
                // quando `desde` muda, quebrando a deduplicação (RN1).
                $transacoes[] = new TransacaoBancariaDTO(
                    idExterno: sprintf('mock-tx-%s-%s-%02d', $banco, $data->format('Y-m-d'), $indiceTemplate),
                    contaIdExterno: "mock-conta-{$banco}-{$contaTipo}",
                    data: $data->format('Y-m-d'),
                    descricao: $descricao,
                    valorCentavos: $this->variar($valor, $descricao, $indice),
                    tipo: $tipo,
                );
            }
        }

        return $transacoes;
    }

    private function bancoDaConexao(ConexaoRef $conexao): string
    {
        $banco = explode('#', $conexao->conexaoId)[0] ?? 'alfa';

        return array_key_exists($banco, self::BANCOS) ? $banco : 'alfa';
    }

    /**
     * Variação pequena e determinística por mês, para o demo não parecer
     * "copiar e colar". Transferências e aplicações NUNCA variam, senão as
     * duas pontas do par (RN2) deixariam de ter o mesmo valor.
     */
    private function variar(int $valor, string $descricao, int $indice): int
    {
        if (str_contains($descricao, 'TRANSFER') || str_contains($descricao, 'APLICACAO')) {
            return $valor;
        }

        $delta = (crc32($descricao.':'.$indice) % 9) - 4; // -4..+4 %

        return max(1, (int) round($valor * (100 + $delta) / 100));
    }
}
