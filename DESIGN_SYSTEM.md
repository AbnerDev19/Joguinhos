# Design system

CAOS usa fundos escuros, turquesa nas ações principais e cores de destaque que ajudam a diferenciar jogos, fases e resultados. O tema e as artes originais seguem a mesma direção em telas grandes e pequenas.

## Paleta

| Papel | Cor | Aplicação |
| --- | --- | --- |
| Fundo | Grafite `#101312` | Área principal e transições |
| Superfície | Grafite `#1A1E1D` | Painéis, campos e itens selecionáveis |
| Texto | Branco `#F3F6F1` | Títulos, instruções e rótulos |
| Texto secundário | Cinza `#A3AEA8` | Metadados e informação complementar |
| Primária | Turquesa `#3DE7CC` | Ação principal, seleção, foco e progresso |
| Secundária | Dourado `#FFD166` | Pódio, contagem regressiva e destaques |
| Destaque | Coral `#FF6863` | Destaques temáticos, urgência e ações destrutivas identificadas |

Use texto escuro nos botões preenchidos de turquesa, dourado ou coral. Para texto corrido e conteúdo secundário, use os neutros claros do tema. Mantenha os grafismos, avatares, efeitos e variações dos jogos em famílias de turquesa, azul, verdes, amarelos, laranja, coral e tons neutros.

Os valores compartilhados ficam em `src/theme/index.ts`. O texto secundário mantém contraste de 7,36:1 sobre a superfície. O menor contraste entre texto escuro e as três cores de botão é 6,60:1, no coral.

## Tipografia e controles

- Space Grotesk em títulos, números e pontuações. Plus Jakarta Sans em textos, controles e instruções.
- Botões principais preenchidos e ações secundárias contornadas ou textuais. Estados de foco, pressão, indisponibilidade e espera devem continuar distinguíveis.
- Campos com rótulo e feedback junto à entrada. Nos controles compactos, preserve uma área de toque confortável e um nome acessível.
- Avatares, prontidão e conexão combinam cor com nome, ícone ou texto. Votos, placares e cronômetros identificam a ação ou a unidade com palavras.
- Ícones Lucide nos controles reutilizáveis. Artes próprias identificam cada jogo no catálogo.

## Movimento e feedback

A contagem regressiva, a revelação de respostas e o pódio ajudam a marcar as fases. Em movimento reduzido, a interface preserva os mesmos estados por meio de texto ou mudanças discretas de opacidade. Som e vibração seguem as preferências do aplicativo. Mantenha a informação essencial disponível visualmente.

## Layout

Respeite as áreas seguras e as dimensões de cada tela. Mantenha o fluxo jogável com teclado e telas estreitas. Em telas largas, use o espaço adicional para catálogo, resumo da sala e navegação, mantendo ações de turno e instruções perto do conteúdo a que se referem.
