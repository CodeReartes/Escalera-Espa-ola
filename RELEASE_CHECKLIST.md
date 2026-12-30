# Checklist de Lanzamiento (Producción / Play Store)

Esta guía resume los pasos finales que se configuran **fuera del código** (en Firebase Console y GitHub Secrets) antes de subir el AAB firmado a Google Play y validar el juego entre dos celulares reales.

## 1. Secretos en GitHub (`Settings -> Secrets and variables -> Actions`)

| Secreto | Uso | Requerido para |
|---|---|---|
| `VITE_API_BASE_URL` | URL pública HTTPS del backend (`https://escalera-espa-ola.onrender.com`) | APK / AAB online |
| `GOOGLE_SERVICES_JSON_BASE64` | Contenido en base64 de `google-services.json` de Firebase | Google Sign-In nativo en Android |
| `ANDROID_KEYSTORE_BASE64` | Keystore `.jks` de release en base64 | Firma de Play Store |
| `ANDROID_KEYSTORE_PASSWORD` | Contraseña del keystore | Firma de Play Store |
| `ANDROID_KEY_ALIAS` | Alias de la clave | Firma de Play Store |
| `ANDROID_KEY_PASSWORD` | Contraseña de la clave | Firma de Play Store |

> **Nota:** En Linux/macOS puedes generar el base64 con:
> `base64 -w 0 release-keystore.jks` y `base64 -w 0 google-services.json`.

## 2. Firebase Console (Google Sign-In nativo en Android)

1. Abrí **Project Settings -> Your apps -> Android** (`com.escalerareal.naipes`).
2. Cargá las huellas **SHA-1** y **SHA-256** del keystore de release (y las de Play App Signing si aplica).
3. Descargá el archivo actualizado `google-services.json` y guardalo en `GOOGLE_SERVICES_JSON_BASE64`.
4. Confirmá que el proveedor **Google** esté habilitado en **Authentication -> Sign-in method**.

## 3. Backend en Render

- Confirmar `https://escalera-espa-ola.onrender.com/api/health` responde HTTP `200`.
- Script de inicio: `npm start` (escucha en `process.env.PORT || 3000`).

## 4. Prueba real entre dos celulares (QA)

1. Crear sala privada en el teléfono A y entrar desde el teléfono B mediante enlace de WhatsApp (`?sala=` / `escalerareal://sala/`).
2. Verificar que **no** aparezcan ayudas (`comboHint`, `MESA`, `Agrupar`) en **Salas online** ni en **Torneo**.
3. Probar rotación vertical <-> horizontal y revisar que el aviso `Turno de <rival>` y `Alzá del Mazo o Pozo` no tapen cartas.
4. Cortar la señal en un teléfono durante 15 s y verificar la reconexión automática y el turno del bot suplente.
5. Agotar el mazo hasta `Mazo 1` -> siguiente descarte cierra la ronda al instante y la carta superior del pozo queda boca abajo (`Cierre`).
6. Verificar pantalla completa únicamente dentro de **Ajustes**.

## 5. Pruebas automáticas locales antes de subir

```bash
npm test
npm run build:web
npx cap sync android
```

Luego ejecutar manualmente el workflow **Build Android Release (AAB / APK)** en GitHub Actions.
