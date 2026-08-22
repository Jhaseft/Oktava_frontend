const { AndroidConfig, withAndroidManifest } = require('@expo/config-plugins');

// Permisos que NUNCA deben quedar en el APK/AAB final. `expo-media-library` los
// inyecta desde su propio manifest porque la librería es capaz de LEER la
// galería, pero nuestra app solo GUARDA el QR (saveToLibraryAsync), lo cual en
// Android 10+ no requiere permiso alguno. Google Play rechaza estos permisos de
// "Fotos y videos" si no los justificas, así que los quitamos.
const BLOCK = [
  'android.permission.READ_MEDIA_IMAGES',
  'android.permission.READ_MEDIA_VIDEO',
];

const TOOLS_NS = 'http://schemas.android.com/tools';

module.exports = function withBlockMediaPermissions(config) {
  // Agrega <uses-permission ... tools:node="remove"/> para que el merger de
  // manifiestos los descarte aunque una librería los vuelva a añadir.
  config = AndroidConfig.Permissions.withBlockedPermissions(config, BLOCK);

  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;

    // Aseguramos xmlns:tools en <manifest> para que tools:node="remove" se
    // interprete durante el merge.
    manifest.$ = manifest.$ || {};
    if (!manifest.$['xmlns:tools']) {
      manifest.$['xmlns:tools'] = TOOLS_NS;
    }

    // Quitamos declaraciones planas de los permisos bloqueados PERO conservamos
    // los marcadores tools:node="remove" que agregó withBlockedPermissions.
    for (const tag of ['uses-permission', 'uses-permission-sdk-23']) {
      const perms = manifest[tag] ?? [];
      manifest[tag] = perms.filter((p) => {
        const name = p.$?.['android:name'];
        if (!BLOCK.includes(name)) return true; // no relacionado, se mantiene
        return p.$?.['tools:node'] === 'remove'; // solo mantener el marcador
      });
    }

    return cfg;
  });
};
