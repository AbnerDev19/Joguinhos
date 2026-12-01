# Testes

Na raiz do projeto, instale as dependências e execute as verificações.

```sh
npm ci
npm run typecheck
npm test
npm run build:web
```

`typecheck` valida o TypeScript em modo estrito. `test` usa o executor do Node.js com `tsx`, que carrega os motores em TypeScript. `build:web` agrupa a aplicação e os recursos locais em `dist/`.

## Motores

A suíte dos motores pode usar sementes e relógios fixos para reproduzir sorteios, tempos e pontuações. Cubra a criação de sessões com o mínimo e o máximo de jogadores, rejeição abaixo do mínimo e encerramento de partidas. Inclua a mudança de fase, o próximo turno, o empate quando aplicável e a projeção vista pelo jogador ativo.

Proteja as situações em que a interface apresenta uma informação diferente a cada pessoa, especialmente palavra secreta, papéis, identidade própria, voto anônimo, resposta verdadeira e respostas da dupla antes da revelação. Para pontuação e histórico, verifique que repetir a ação final conserva um único resultado.

## Exercício manual

1. Abra o app, crie um perfil e volte a abrir a página ou o app para conferir o armazenamento local.
2. Crie uma sala, adicione participantes até 10 e alterne a perspectiva. Confira acesso e restrições do anfitrião.
3. Selecione um jogo cujo mínimo ultrapasse a quantidade presente, confira o bloqueio e complete um jogo usando o número adequado de jogadores.
4. Complete partidas com votação, turnos, desenho e prazo. Alterne perspectivas e confira que cada participante vê apenas seus dados. No desenho, teste borracha, desfazer, refazer e persistência dos traços na apresentação.
5. Confira a classificação, o histórico, o ranking e a possibilidade de retornar ao lobby. Experimente uma sequência com jogos competitivos e cooperativos.
6. Teste reconexão simulada, configurações de som e vibração e modo de movimento reduzido. Na web, compare telas estreitas e largas e navegue por teclado. No dispositivo móvel, verifique áreas seguras, gestos, teclado e suspensão do aplicativo.

As execuções efetivamente realizadas constam em [Progresso](DEVELOPMENT_PROGRESS.md).
