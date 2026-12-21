// Config plugin do Expo para garantir a criação do res/raw/keep.xml no Android.
// Em builds com EAS (preview/release), a pasta `android/` local não é a única
// garantia, então usar `withDangerousMod` faz o arquivo ser gerado durante o
// prebuild/build na nuvem em vez de depender de edição manual.
const { withDangerousMod } = require("expo/config-plugins");
const fs = require("node:fs");
const path = require("node:path");

// Pede ao resource shrinker do Android para manter `@raw/alarm` (evitando
// remoção por parecer "não referenciado" no código Java/Kotlin).
// Nota: em alguns pipelines com ofuscação/otimização agressiva (como o
// `res/yY.mp3` visto no APK), isso ajuda na retenção, mas não garante sozinho
// que o Android 16 / One UI resolva o nome curto no NotificationChannel.
const KEEP_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools"
    tools:keep="@raw/alarm" />
`;

module.exports = function withKeepAlarmSound(config) {
  return withDangerousMod(config, [
    "android",
    async (cfg) => {
      // Local onde o `expo-notifications` também copia o `alarm.mp3` no prebuild.
      const rawDir = path.join(
        cfg.modRequest.platformProjectRoot,
        "app/src/main/res/raw",
      );

      // Garante que o diretório exista antes de gravar o XML.
      fs.mkdirSync(rawDir, { recursive: true });

      // Escreve o keep.xml em UTF-8 para sobreviver a `prebuild --clean`.
      fs.writeFileSync(path.join(rawDir, "keep.xml"), KEEP_XML, "utf8");

      return cfg;
    },
  ]);
};
