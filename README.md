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
