# Bolão da Mega (2.8.0, dez/2026)

Tela `/mega` (pages/MegaPage.tsx, components/mega/*), entrada pelo trevo na Arena (RailSingle ao lado do
Futebol) e no Ctrl+K. Regra de verdade na API (`lib/mega` lá, ver a decisão de 2026-12-26 no repo da API);
`lib/mega-ui.ts` só copia o preço pra mostrar o valor enquanto a pessoa marca o volante, mais os textos de
copiar (carrinho e resumo). Defaults da Virada 2026 em `VIRADA_2026` (fecha 31/12 18h, 4 h antes do fim
das apostas). Erro de "Salvar jogo" aparece embaixo do volante, não no topo (o topo fica fora da tela).
