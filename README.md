# CAOS

CAOS reúne 11 minijogos para grupos de amigos. A primeira etapa funciona como uma simulação local em português brasileiro. Uma sala pode ter até 10 jogadores e todos os participantes alternam de perspectiva no mesmo dispositivo.

## Executar

Use Node.js compatível com a versão do Expo indicada em `package.json`.

```sh
npm ci
npm run web
```

Abra o endereço exibido pelo Expo. Use `npm run android` ou `npm run ios` com o emulador ou simulador correspondente. O simulador de iOS exige macOS com Xcode. Para gerar e testar o pacote estático, execute `npm run build:web` e `npm run preview`. O Expo grava o resultado em `dist/`. Em outro servidor estático, sirva `index.html` para rotas de navegação como `/play` e `/history`.

## Primeira partida

1. Crie um perfil e escolha um avatar.
2. Crie uma sala e adicione jogadores à simulação até atingir o mínimo indicado no catálogo.
3. Escolha o jogo, confira as regras e inicie a partida.
4. Alterne a perspectiva para ver os comandos e informações de cada participante.
5. Consulte o resultado e o placar. Retorne ao lobby para continuar com o grupo.

O código identifica uma sala salva no dispositivo. A configuração e as partidas locais dispensam contas, credenciais e serviços externos.

## Verificar e consultar

```sh
npm run typecheck
npm test
```

- Consulte o fluxo de dados e os limites da simulação em [Arquitetura](ARCHITECTURE.md).
- Veja as cores, os estados de interface e as decisões de acessibilidade em [Design system](DESIGN_SYSTEM.md).
- Confira a dinâmica e os limites de participantes em [Regras dos jogos](GAME_RULES.md).
- Veja os casos de teste e o procedimento para reproduzir verificações em [Testes](TESTING.md).
- Leia o plano da próxima etapa em [Integração futura com Supabase](SUPABASE_INTEGRATION.md).
- Confira o que foi entregue e verificado em [Progresso do desenvolvimento](DEVELOPMENT_PROGRESS.md).

## Publicar e gerar versões mobile

O projeto inclui a configuração de deploy no Vercel e workflows do GitHub Actions para Android e iOS. [Guia de publicação](RELEASE.md)

## Jogos online

Abra **Jogar online**, escolha **Sintonia** ou **Quem é mais provável?** e selecione 3, 5 ou 8 rodadas. Crie a sala e compartilhe o código com o grupo. Sintonia começa com duas pessoas e Quem é mais provável? começa com três. Cada sala aceita até dez pessoas. Cada navegador guarda sua própria sessão para reabrir a sala.

O app usa a função `caos-sintonia` do projeto Supabase configurado. Para usar outro projeto, defina `EXPO_PUBLIC_SUPABASE_URL` e, se o gateway exigir, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` ao gerar o app. A função usa as credenciais fornecidas pelo ambiente de execução. Execute apenas a migração deste app no projeto de destino.

As respostas ficam no servidor até a revelação. A tabela é exclusiva da função. O acesso à sala depende do código e, para jogar depois de entrar, da credencial individual do aparelho. O app consulta novas jogadas a cada dois segundos. Salas expiram depois de seis horas. Os outros nove jogos estão disponíveis no modo local.

Para redeploy da função via CLI, gere o arquivo de entrada com as dependências incorporadas. Rode os comandos na raiz do repositório depois de configurar a CLI do Supabase.

```sh
pasta=$(mktemp -d)
mkdir -p "$pasta/supabase/functions/caos-sintonia"
cp supabase/config.toml "$pasta/supabase/config.toml"
./node_modules/.bin/esbuild supabase/functions/caos-sintonia/index.ts --bundle --platform=neutral --format=esm --target=es2022 --outfile="$pasta/supabase/functions/caos-sintonia/index.ts"
supabase --workdir "$pasta" functions deploy caos-sintonia --project-ref SEU_PROJECT_REF
```

## Jogar em um celular

Escolha **Jogar em um celular**, selecione um dos 11 jogos e coloque os nomes. Use **Passar celular** para cobrir a tela e pausar o cronômetro. Só o próximo jogador deve tocar em **Mostrar minha tela**.

No navegador, abra essa tela conectado uma vez e aguarde **Disponível offline neste navegador**. Você pode abrir o jogo de novo sem internet nesse aparelho ou adicioná-lo à tela inicial pelo menu do navegador. O modo local inclui o conteúdo no app e guarda a partida no próprio aparelho.

A cópia administrativa do catálogo está em `caos_private.local_game_content` no Supabase. A migração cria a tabela privada. `npx tsx scripts/seed-local-content.ts` lista os jogos e as quantidades. Ao informar um ID como `impostor`, o mesmo comando gera o SQL de atualização correspondente a partir do conteúdo incluído no app.
