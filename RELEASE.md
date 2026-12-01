# Publicação do CAOS

## GitHub

Extraia o ZIP e abra a pasta `caos/`, que contém `package.json`, `vercel.json` e `.github/workflows`. Use Node.js 24 e confira o projeto.

```sh
npm ci
npm run typecheck
npm test
npm run build:web
```

Crie um repositório vazio no GitHub. Se estiver começando com o ZIP do código, execute os comandos abaixo com o endereço do seu repositório.

```sh
git init -b main
git add .
git commit -m "Publica o código do CAOS"
git remote add origin https://github.com/SEU_USUARIO/caos.git
git push -u origin main
```

Se a pasta já estiver em um repositório com remoto configurado, confira `git remote -v`, faça o commit e envie ao remoto existente.

## Vercel

1. Na Vercel, escolha **Add New → Project** e importe o repositório do GitHub.
2. Use a pasta que contém `vercel.json` como **Root Directory**. Se essa pasta for a raiz do repositório, preserve a configuração padrão.
3. Confira **Framework Preset → Other** e **Node.js Version → 24.x**. Clique em **Deploy**. O arquivo `vercel.json` define a instalação com `npm ci`, o build com `npm run build:web`, a saída `dist` e o roteamento da aplicação. A versão web dispensa variáveis de ambiente.
4. Abra o endereço publicado, entre no catálogo e recarregue a página para conferir o acesso direto à rota. Os commits enviados à branch de produção atualizam o site pela integração Git. [Vercel para GitHub](https://vercel.com/docs/git/vercel-for-github)

## Builds de teste no GitHub Actions

O workflow **Mobile - testes** roda a cada push para `main`. Para iniciar manualmente, use **Actions → Mobile - testes → Run workflow**. Baixe os arquivos da seção **Artifacts** da execução concluída.

- **Android** · Baixe `caos-android-test-apk` e extraia `CAOS-Android.apk`. A tarefa `assembleRelease` incorpora o JavaScript para rodar sem Metro. O APK usa a assinatura de depuração. Com o Android Debug Bridge conectado a um emulador ou aparelho de teste, execute `adb install CAOS-Android.apk`.
- **iOS Simulator** · Baixe `caos-ios-simulator` em um Mac com Apple Silicon e abra o simulador do Xcode. Extraia `CAOS-iOS-Simulator.zip` com `ditto -x -k CAOS-iOS-Simulator.zip .` e execute `xcrun simctl install booted CAOS.app`. Use o ícone no simulador para abrir o app.

Esses builds usam os runners do GitHub. Para distribuir em aparelhos iPhone, siga a configuração de assinatura abaixo.

## Builds assinados para distribuição

O workflow **Mobile - distribuição (EAS)** usa o perfil `production` de `eas.json`. Ele gera um `.aab` para o Google Play e um `.ipa` para o App Store Connect e TestFlight.

1. Revise `android.package` e `ios.bundleIdentifier` em `app.json`. O código usa `app.caos.party` nas duas plataformas. Reserve os identificadores nas suas contas de distribuição antes de configurar a assinatura.
2. Entre na conta Expo e vincule a pasta ao seu projeto EAS.

   ```sh
   npx eas-cli@27.11.0 login
   npx eas-cli@27.11.0 init
   ```

   Faça commit do vínculo de projeto gravado em `app.json`.

3. Escolha o perfil `production` e configure as credenciais remotas. O Android usa uma chave de upload. O iOS exige inscrição ativa no Apple Developer Program, certificado de distribuição e perfil de provisionamento de App Store.

   ```sh
   npx eas-cli@27.11.0 credentials --platform android
   npx eas-cli@27.11.0 credentials --platform ios
   ```

4. Gere um token de acesso na conta Expo com permissão no projeto. No GitHub, abra **Settings → Secrets and variables → Actions → New repository secret** e salve o token como `EXPO_TOKEN`. [Expo Build em CI](https://docs.expo.dev/build/building-on-ci/)
5. Envie a configuração ao GitHub. Em **Actions → Mobile - distribuição (EAS)**, clique em **Run workflow** e selecione `both`, `android` ou `ios`. Os builds concluídos ficam em **Artifacts** com os nomes `caos-android-aab` e `caos-ios-ipa` por 14 dias.

Envie o `.aab` ao Google Play Console ou o `.ipa` ao App Store Connect para distribuição. No iPhone, instale a versão de teste pelo TestFlight após o processamento do build. [Distribuição para iOS](https://docs.expo.dev/submit/ios/) · [Distribuição para Android](https://docs.expo.dev/submit/android/)
