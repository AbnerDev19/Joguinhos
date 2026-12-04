# CAOS Wi-Fi para Android

O APK hospeda uma sala de **O Impostor** no celular Android. Para jogar, instale **CAOS Wi-Fi** no aparelho anfitrião, conecte os celulares ao mesmo Wi-Fi e abra a sala no app. Toque em **Criar sala local** e deixe os convidados apontarem a câmera para o QR Code. O endereço da sala também pode ser compartilhado manualmente. Os convidados entram pelo navegador e só precisam informar um nome. A sala exige de 3 a 10 pessoas, contando o anfitrião.

A rodada inclui cartões privados, respostas por turno, chat de 60 segundos e votação. O endereço usa a rede local e o Android precisa ficar com o app aberto. Redes com isolamento entre dispositivos podem impedir que os celulares se enxerguem. A sala fica na memória do app e termina quando o processo é encerrado.

**Atualização da 0.1.0:** desinstale o APK anterior antes de instalar o 0.2.0. Os dois APKs de teste têm assinaturas diferentes.

## Compilar

Requer as dependências do projeto (`npm ci`), Java 21, `zip`, Android SDK Platform 35 e Build Tools 35.0.0. Use também os JARs [ECJ 3.40.0](https://repo.maven.apache.org/maven2/org/eclipse/jdt/ecj/3.40.0/) e [NanoHTTPD 2.3.1](https://repo.maven.apache.org/maven2/org/nanohttpd/nanohttpd/2.3.1/).

Informe os caminhos absolutos pelas variáveis `ANDROID_JAR`, `ANDROID_BUILD_TOOLS`, `ECJ_JAR`, `NANOHTTPD_JAR` e `CAOS_APK_KEYSTORE`. Exporte `CAOS_APK_STOREPASS` com a senha de uma chave de teste de alias `caos-lan`. Para criar a chave, use `keytool -genkeypair -keystore "$CAOS_APK_KEYSTORE" -alias caos-lan -keyalg RSA -keysize 2048 -validity 10000`.

Execute `bash android-lan/build.sh /caminho/CAOS-WiFi.apk`. O script empacota o servidor, a interface e o catálogo atual de O Impostor, compila o aplicativo e valida a assinatura. O pacote de teste usa `app.caos.lan` e requer Android 8.0 ou superior.
