# Escalera Real — Guía para generar APK / AAB en Android Studio (Google Play Store)

La app ya está optimizada como PWA offline-first con bajo consumo de datos, íconos `any` + `maskable`, variables `.env` preparadas y configuración lista para **Android Studio**.

## Opción 1 (Recomendada): Capacitor (APK / AAB nativo)

1. **Configurar variables de entorno para producción**
   Copia `.env.example` a `.env.production` y define la URL HTTPS de tu servidor multijugador:
   ```env
   VITE_API_BASE_URL=https://tu-servidor-publico.run.app
   ```
   *(El modo 1 vs IA, reglas, logros y estadísticas funcionan 100% offline aunque no configures servidor.)*

2. **Compilar la web optimizada**
   ```bash
   npm install
   npm run build
   ```
   Esto genera la carpeta `dist/` sin archivos de prueba ni capturas pesadas, con Service Worker offline y chunks separados.

3. **Inicializar proyecto Android (una sola vez)**
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap add android
   npx cap sync android
   ```
   *(Usa automáticamente `capacitor.config.ts` con `appId: com.escalerareal.naipes` y `webDir: dist`.)*

4. **Abrir en Android Studio y generar APK / AAB**
   ```bash
   npx cap open android
   ```
   - **APK de prueba:** `Build > Build Bundle(s) / APK(s) > Build APK(s)`
   - **AAB para Play Store:** `Build > Generate Signed Bundle / APK > Android App Bundle` (guarda tu archivo `.jks` de firma de forma segura).

5. **Íconos adaptativos en Android Studio**
   En Android Studio haz clic derecho en `app/src/main/res` → **New > Image Asset** y selecciona `public/pwa-maskable-512x512.png` (fondo `#042411`).

6. **Sincronizar cambios futuros**
   ```bash
   npm run build && npx cap sync android
   ```

## Opción 2: TWA / PWABuilder (desde la URL publicada)

Si prefieres publicar directamente como Trusted Web Activity (TWA) sin mantener plugins nativos:
1. Publica la app con HTTPS y abre `https://www.pwabuilder.com`.
2. Ingresa la URL pública — el manifiesto y los íconos `192/512/maskable` ya están listos.
3. Descarga el paquete **Android (AAB)** y pega la huella SHA-256 de firma de Play Console en `public/.well-known/assetlinks.json`.

## Optimizaciones de consumo de datos incluidas
- **Service Worker (`CacheFirst`)**: cada carta se descarga una sola vez y se sirve localmente desde caché en partidas y visitas siguientes.
- **Modo ahorro de datos (`saveData` / 2G)**: evita la precarga masiva en segundo plano y carga solo las cartas en mano/mesa.
- **Caché persistente de Firestore**: reduce lecturas de red y evita escrituras duplicadas al sincronizar estadísticas o partidas guardadas.
- **Limpieza de imágenes pesadas**: se eliminaron borradores sin usar (~36 MB), se optimizaron los JPG activos (~40% menos peso sin bajar resolución) y se excluyeron capturas de referencia del build `dist/` (-25 MB).
