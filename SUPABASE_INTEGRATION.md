# Integração futura com Supabase

As interfaces dos serviços locais definem os pontos de troca para uma próxima etapa. Este documento descreve a modelagem, as fronteiras de acesso e o protocolo propostos para partidas online.

## Dados

Use UUIDs para as entidades persistentes e `timestamptz` para eventos e prazos. Separe as projeções de leitura para os participantes do estado completo usado pelo servidor. Em toda referência a um participante, valide também a sala ou sessão da qual ele faz parte. Chaves estrangeiras compostas permitem que o banco garanta esse vínculo.

| Tabela | Dados e restrições |
| --- | --- |
| `profiles` | `user_id` referencia `auth.users`, nome de exibição, avatar, idioma e datas. O perfil da conta é privado. A sala guarda uma projeção do nome e do avatar de cada participante. |
| `rooms` | Código normalizado de seis caracteres, nome, anfitrião, estado, configurações da sala e versão. Índice único sobre o código para salas ativas e restrição de formato alfanumérico. |
| `room_members` | Sala, usuário, nome e avatar exibidos na sala, prontidão, ordem de entrada e status. Unicidade em `(room_id, user_id)`. Transação de entrada bloqueia a linha da sala para validar o limite de 10. |
| `game_sessions` | Sala, modo, sequência de jogos, versão das regras, revisão, fase, prazo, estado público e status. Índice parcial impede duas sessões ativas na mesma sala. Semente e estado completo ficam em tabela do esquema privado vinculada à sessão. |
| `game_rounds` | Sessão, número, identificador do jogo, configuração, fase, prazo e resultado já revelado. Restrição única em `(session_id, round_number)`. |
| `game_actions` | Sessão, rodada, ator, chave de idempotência, ação sanitizada, revisão resultante e instante recebido. Unicidade da chave por sessão e ator. Dados sigilosos da ação ficam no esquema privado. |
| `private_player_states` | Sessão, participante, revisão e projeção própria. Uma linha por participante e sessão, acessível pelo destinatário mediante vínculo ativo. Identidades que os outros jogadores podem conhecer são projetadas separadamente para cada destinatário. |
| `votes` | Rodada, identificador da votação, votante, alvo permitido e horário. Unicidade em `(round_id, ballot_key, voter_member_id)`. Só totais permitidos pelas regras saem do esquema privado. |
| `scores` | Sessão, rodada, participante, motivo e pontos determinados pelo motor. Unicidade por ocorrência de pontuação. Classificações cooperativas usam resultados da sessão sem criar pontuação individual. |
| `presence` | Associação à sala, identificador da conexão, último heartbeat e janela de reconexão. Apenas o servidor atualiza presença persistida após validar a sessão e a associação. |
| `game_content` | Jogo, categoria, idioma, dificuldade, versão, licença e estado editorial. Alternativas abertas podem ficar em uma projeção. Respostas, papéis e variantes inéditas têm leitura reservada ao servidor. |
| `achievements` | Usuário, identificador da conquista, regra, sessão de origem e data. Unicidade em `(user_id, achievement_key)` para conquistas concedidas uma vez. |
| `match_history` | Usuário, sessão, jogo ou modo, resumo permitido, colocação e fim da partida. Unicidade em `(user_id, session_id)`. Índice em `(user_id, finished_at desc)` para paginação. |

Indexe as chaves estrangeiras usadas em consultas e políticas. Priorize `room_members (room_id, user_id)`, `game_actions (session_id, revision)` e os índices que suportam as verificações de votação e idempotência. Revise os planos de execução e as políticas com volume realista antes da publicação. [Otimização de consultas](https://supabase.com/docs/guides/database/query-optimization)

## Autorização e RLS

- Habilite RLS para cada tabela exposta e conceda à Data API apenas os privilégios que cada papel usa. Com a exposição explícita de tabelas, mantenha o esquema privado fora da Data API. [Segurança da Data API](https://supabase.com/docs/guides/api/securing-your-api) · [Exposição explícita de tabelas](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically)
- Filtre perfis, conquistas e histórico por `(select auth.uid()) = user_id`. Para alterações de perfil, use `USING` e `WITH CHECK` e limite as colunas atualizáveis. Identifique o usuário pelo token autenticado. A liderança vem de `rooms.host_member_id`. [Políticas de RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- Restrinja a leitura de salas, membros, sessões, rodadas e placares aos membros ativos da sala. Busque correspondência entre a associação vigente e `auth.uid()`. Use projeções com `security_invoker` quando for necessário expor uma view. [Segurança de views e performance de RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- Limite a leitura de `private_player_states` ao destinatário atual. Reserve ações completas, votos, fontes de verdade e controle de versão ao serviço autoritativo. Use um papel de banco de escopo restrito para esse serviço e mantenha credenciais privilegiadas exclusivamente no ambiente do servidor.
- Execute entrada por código, expulsão, troca de anfitrião e mutações da partida por comandos autenticados. Pesquise o código somente dentro do comando de entrada e limite tentativas por usuário. Em operações privilegiadas, derive o ator do token, verifique a associação e valide o comando contra a fase. Tome cuidado com auxiliares que consultam as tabelas protegidas pelas próprias políticas. Se for necessário um `SECURITY DEFINER`, mantenha-o em esquema interno, fixe o `search_path`, qualifique os nomes de objetos e restrinja `EXECUTE`. [Funções do banco](https://supabase.com/docs/guides/database/functions)

## Comandos, concorrência e pontuações

1. O cliente envia `sessionId`, `actionId` gerado uma vez, `expectedRevision`, tipo e dados da ação. O servidor identifica o ator e rejeita carga inválida, desconhecida ou fora dos limites.
2. Em transação curta, obtenha a linha da sessão com bloqueio ou faça uma atualização condicional por revisão. Consulte a chave de idempotência antes de verificar a revisão. Uma repetição idêntica devolve o resultado registrado. Reutilizar a chave com outra carga gera erro.
3. Valide pertencimento à sala, papel, fase, turno, alvo, prazo e duplicidade. O motor usa semente e versão registradas, estado atual e tempo de recebimento do servidor. Retentativas após conflito devem carregar uma revisão atualizada. Para votos, a restrição única do banco também impede votações duplicadas simultâneas.
4. Grave ação, estado, votos, pontuação e revisão na mesma transação. Recalcule pontos a partir das regras e eventos aceitos. Restrições em `scores` evitam a aplicação dupla da mesma pontuação quando houver retentativas de encerramento.
5. Publique o evento de revisão após a confirmação da transação. Um evento atrasado ou repetido é seguro, pois a revisão persistida é a referência. Fechamento por prazo e transferência de liderança usam o mesmo controle de concorrência das demais ações.

## Realtime, prazos e reconexão

- Use canal privado de sala, por exemplo `room:<uuid>`, com autorização de Broadcast e Presence em `realtime.messages`. Desative o acesso público nas configurações do Realtime e use `private: true` ao assinar o canal. Autorize leitura com associação ativa e reserve Broadcast do estado ao servidor. Guarde mensagens de jogo com segredos apenas nas projeções autorizadas. O canal de sala pode carregar a revisão vigente e um resumo permitido pela fase. [Autorização do Realtime](https://supabase.com/docs/guides/realtime/authorization) · [Broadcast](https://supabase.com/docs/guides/realtime/broadcast)
- Use Presence para sinais visuais de atividade. Para reconexão e sucessão de anfitrião, persista a presença do usuário e a janela de tolerância. Remova a associação em transação quando houver expulsão, invalide o acesso a novas leituras e renove o identificador do canal da sala quando precisar interromper a distribuição a conexões já autorizadas.
- Informe `serverNow` e `deadlineAt` no snapshot. O cliente estima o desvio de relógio e calcula a contagem regressiva localmente. O servidor decide se a ação chegou a tempo e agenda uma transição idempotente quando o prazo vence.
- Ao reconectar, confirme a associação e aguarde a confirmação da assinatura no canal. Obtenha as projeções pública e própria na revisão mais recente e descarte os eventos acumulados com revisão igual ou menor que a do snapshot. Recarregue o snapshot se houver lacuna nas revisões seguintes. Se o anfitrião não voltar no prazo, transfira a liderança ao membro elegível há mais tempo na sala.

## Verificações para a etapa online

Exercite as políticas com dois usuários da mesma sala, usuário de outra sala, participante removido, sessão expirada e cliente sem credenciais. Inclua tentativas de ler papéis, antecipar resultados, votar duas vezes, editar pontos e assumir a liderança. Simule ações concorrentes, expiração do prazo, respostas repetidas por perda de conexão e perda de eventos. Rode os advisors do Supabase e meça consultas de associação, histórico e votos.
