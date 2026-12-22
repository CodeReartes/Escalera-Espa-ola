# Escalera Real — Guía para generar APK / AAB (GitHub, Codemagic y Android Studio)

La app ya tiene **Capacitor 7** instalado, los scripts de compilación configurados en `package.json`, y la carpeta nativa **`android/`** creada y sincronizada (`appId: com.escalerareal.naipes`, `compileSdk: 35`, `minSdk: 23`, `Java 21`).

---

## Antes de compilar (para que funcione **Crear sala** online)
El modo **1 vs IA**, reglas, logros y estadísticas funcionan **100% offline** dentro del APK.
Para que **Crear sala** y el multijugador online funcionen desde el APK:
- Copia `.env.example` a `.env.production` y define `VITE_API_BASE_URL=https://tu-servidor-publico.run.app` (o configúralo como variable `VITE_API_BASE_URL` en GitHub / Codemagic).

---

## Opción 1 (Desde el celular): GitHub Actions
1. Sube este proyecto a tu repositorio de **GitHub**.
2. Ya incluye `.github/workflows/android-apk.yml`, que compila el APK automáticamente al subir cambios (o manualmente desde la pestaña **Actions → Build Android APK → Run workflow**).
3. Al finalizar, entra al workflow en verde y descarga el archivo **`Escalera-Real-APK`** (`.zip` con el `.apk` listo para instalar).
*(Opcional: en GitHub → Settings → Secrets and variables → Actions → Variables, agrega `VITE_API_BASE_URL` con la URL HTTPS de tu servidor multijugador.)*

---

## Opción 2 (Desde el celular): Codemagic
El archivo `codemagic.yaml` ya quedó corregido (`linux_x2`, `Node 22`, `Java 21`, `npm run build:web`, `npx cap sync android`, `./gradlew assembleDebug` y artifact `android/app/build/outputs/apk/debug/*.apk`).
1. Conecta el repositorio en **Codemagic**.
2. Elige el workflow **Build Escalera Real APK** y ejecútalo.
3. Descarga el `.apk` en **Artifacts** cuando termine.

---

## Opción 3 (Desde PC): Android Studio
1. Ejecuta:
   ```bash
   npm install
   npm run cap:sync
   npm run cap:open
   ```
2. En Android Studio:
   - **APK de prueba:** `Build > Build Bundle(s) / APK(s) > Build APK(s)`
   - **AAB para Play Store:** `Build > Generate Signed Bundle / APK > Android App Bundle`
3. **Ícono adaptativo (opcional):** clic derecho en `app/src/main/res` → **New > Image Asset** y selecciona `public/pwa-maskable-512x512.png` (fondo `#042411`).

---

## Scripts disponibles en `package.json`
- `npm run build:web` — Compila la web optimizada en `dist/` (sin `server.cjs`).
- `npm run cap:add` — Crea la carpeta `android/` si alguna vez se borra.
- `npm run cap:sync` — Compila `dist/` y sincroniza cambios y plugins hacia `android/`.
- `npm run cap:open` — Abre el proyecto nativo en Android Studio.
- `npm run android:apk` — Compila, sincroniza y ejecuta `./gradlew assembleDebug`.
