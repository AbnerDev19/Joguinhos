# Arquitetura

CAOS tem uma aplicação Expo para Android, iOS e web com TypeScript em modo estrito, Expo Router e estado de aplicação em Zustand. As telas recebem os dados adequados à perspectiva selecionada. As regras dos jogos operam em TypeScript e podem ser executadas fora da interface.

## Fronteiras

| Camada | Responsabilidade |
| --- | --- |
| `app/` | Rotas e composição do fluxo de perfil, catálogo, sala, partida e resultados. |
| `src/components/` e `src/theme/` | Controles, estados interativos e feedback visual, sonoro ou tátil. As telas convertem interações em comandos. |
| `src/stores/local.ts` | Estado Zustand para perfil e preferências, sala ativa, jogadores simulados, configuração e estado das partidas. Hidratação via AsyncStorage e registro único por ocorrência de histórico. |
| `src/services/contracts/` e `src/services/mock/` | Interfaces de serviço e seus adaptadores locais. As fronteiras são pontos de substituição dos adaptadores em uma versão conectada. |
| `src/games/` | Motor compartilhado em `core/`, registro, conteúdo e módulos independentes para validar ações, calcular transições e projetar informações por jogador. |

## Sessão de jogo

O fluxo parte da configuração da sala, que reúne os jogadores e determina o jogo e sua configuração. Ao iniciar, o registro de jogos localiza o módulo correspondente e cria seu estado inicial. O motor valida os requisitos mínimos e o módulo calcula resultados e pontuações conforme suas regras.

Cada ação usa a perspectiva selecionada e é validada contra a fase em curso. As telas consomem uma projeção do estado. Por exemplo, o público vê que a votação começou e o participante ativo vê seus alvos elegíveis. Papéis, respostas e dados de outros jogadores ficam restritos às projeções e fases em que as regras permitem revelá-los.

Regras e conteúdo ficam separados da renderização. A semente informa sorteios de conteúdo, distribuição de papéis e ordem de apresentação. Estados de sessão e traços de desenho são serializáveis, incluindo a ordem dos traços e os atributos necessários para reproduzi-los.

## Simulação e armazenamento

A sala, seus jogadores e a perspectiva selecionada pertencem ao mesmo ambiente local. O identificador de sala e as mudanças de presença operam sobre esse ambiente. Ao alternar a perspectiva em uma atividade com informações secretas, passe o dispositivo à pessoa correspondente antes de abrir sua tela.

A persistência local usa AsyncStorage. Preferências do perfil e histórico permanecem no dispositivo ou no armazenamento do navegador. A limpeza dos dados do app ou do site remove esse armazenamento. A recuperação usa a versão do estado persistido e o estado em curso da sala.

## Acrescentar um jogo

1. Defina o identificador, os limites de participantes e as opções de configuração.
2. Crie um módulo com estado inicial, ações permitidas, validação, transições e projeção por jogador.
3. Registre o módulo no catálogo e forneça regras em português brasileiro.
4. Use os controles de entrada compartilhados ou componha um controle específico, como o editor de desenho.
5. Exercite as condições de vitória, pontuação, prazos e ações em fases incorretas com sementes fixas.

A evolução para execução autoritativa reutiliza as regras, o conteúdo versionado e as projeções. Os comandos passam por autenticação e controle de versão no servidor. [Integração futura com Supabase](SUPABASE_INTEGRATION.md)
