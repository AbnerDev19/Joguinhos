# Progresso do desenvolvimento

## Implementado

- Identidade visual em grafite, turquesa, dourado e coral, com artes vetoriais próprias para os 11 jogos, avatares e layout responsivo.
- Perfil, onboarding opcional, catálogo com filtros, regras, lobby, configurações, partida, placar com pódio, histórico, ranking local e reconexão simulada.
- Salas de até 10 pessoas, código local, prontidão, troca de perspectiva com ocultação da tela, liderança transferível, modos Clássico, Maratona, Aleatório e Personalizado.
- Onze motores independentes com conteúdo local, sementes, fases, cronômetros, ações validadas e projeções específicas por jogador.
- Editor com Skia no Android e no iOS e SVG na web, animações, feedback sonoro e tátil, ajustes de acessibilidade, persistência e histórico. As histórias podem ser salvas e compartilhadas em texto.
- Contratos de serviço e plano de integração futura com Supabase. [Plano de integração](SUPABASE_INTEGRATION.md)

## Verificado

- TypeScript em modo estrito, sem erros.
- 60 testes automatizados, com validação dos 11 motores no mínimo e no máximo de jogadores, regras, empates, pontuação, transições e encerramento.
- Exportação de bundles para web, Android e iOS.
- Chromium em tamanho de desktop e de celular. Fluxos de perfil, catálogo, sala, código de entrada, prontidão, troca de perspectiva, desenho, placar e recuperação de partida após recarregar.

## Limites desta etapa

As partidas e os perfis são locais ao dispositivo. A recuperação de partidas muito grandes depende do espaço e dos limites de armazenamento da plataforma. O modo de compartilhamento do álbum exporta texto com marcadores para os desenhos, que podem ser vistos na apresentação dentro do jogo.

Os bundles nativos foram gerados. Execução em aparelhos físicos, vibração, interrupções de áudio e desempenho de desenhos grandes em dispositivos de entrada seguem pendentes de verificação.
