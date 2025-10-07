# 📱 Guía de Configuración de Capacitor para Android e iOS

## ✅ Configuración Completada en Lovable

Se han instalado y configurado los siguientes componentes:

- ✅ `@capacitor/core` - Core de Capacitor
- ✅ `@capacitor/cli` - Herramientas de línea de comandos
- ✅ `@capacitor/android` - Plataforma Android
- ✅ `@capacitor/ios` - Plataforma iOS
- ✅ `capacitor.config.ts` - Configuración principal
- ✅ Service Worker optimizado para web y nativo
- ✅ Meta tags de viewport para apps nativas

## 🚀 Pasos para Compilar Apps Nativas (Localmente)

### 1. Exportar a GitHub

1. En Lovable, haz clic en el botón **GitHub** (esquina superior derecha)
2. Selecciona **"Create Repository"** o conecta un repositorio existente
3. Espera a que el código se sincronice con GitHub

### 2. Clonar el Repositorio

```bash
git clone <URL_DE_TU_REPOSITORIO>
cd flash-pulse-poll
```

### 3. Instalar Dependencias

```bash
npm install
```

### 4. Compilar el Proyecto

```bash
npm run build
```

Este paso genera el código optimizado en el directorio `dist/` que Capacitor usará.

### 5. Agregar Plataformas Nativas

#### Para Android:
```bash
npx cap add android
```

Requisitos:
- Android Studio instalado
- Java Development Kit (JDK) 17 o superior
- Android SDK (se instala con Android Studio)

#### Para iOS (solo en Mac):
```bash
npx cap add ios
```

Requisitos:
- macOS (Monterey o superior recomendado)
- Xcode 14+ instalado desde App Store
- Herramientas de línea de comandos de Xcode: `xcode-select --install`
- CocoaPods: `sudo gem install cocoapods`

### 6. Sincronizar el Código Web con las Apps Nativas

Cada vez que hagas cambios en el código, debes sincronizar:

```bash
npx cap sync
```

Este comando:
- Copia el código web compilado (`dist/`) a las apps nativas
- Actualiza plugins de Capacitor
- Instala dependencias nativas nuevas

### 7. Abrir en IDEs Nativos

#### Android Studio:
```bash
npx cap open android
```

Una vez abierto Android Studio:
1. Espera a que Gradle termine de sincronizar
2. Conecta un dispositivo Android o crea un emulador (AVD)
3. Haz clic en el botón **Run** (▶️) o presiona `Shift + F10`

#### Xcode (iOS):
```bash
npx cap open ios
```

Una vez abierto Xcode:
1. Selecciona un dispositivo iOS o simulador en la barra superior
2. Configura el equipo de desarrollo (Signing & Capabilities)
3. Haz clic en el botón **Run** (▶️) o presiona `Cmd + R`

### 8. Ejecutar Directamente desde Terminal (Opcional)

```bash
# Android
npx cap run android

# iOS
npx cap run ios
```

## 🔄 Workflow de Desarrollo

### Desarrollo con Hot-Reload (Recomendado)

La configuración actual en `capacitor.config.ts` apunta al sandbox de Lovable:

```typescript
server: {
  url: 'https://43238625-1dfe-401f-ae6c-713030588075.lovableproject.com?forceHideBadge=true',
  cleartext: true
}
```

**Ventajas:**
- ✅ Editas en Lovable y ves los cambios instantáneamente en la app nativa
- ✅ No necesitas recompilar cada vez
- ✅ Perfecto para desarrollo rápido

**Para usarlo:**
1. Mantén el `server.url` configurado
2. Compila la app nativa una vez: `npx cap sync && npx cap run android/ios`
3. Edita en Lovable y los cambios se reflejarán automáticamente

### Desarrollo para Producción

Cuando estés listo para publicar en las tiendas:

1. **Actualiza `capacitor.config.ts`** y **comenta o elimina** el bloque `server`:

```typescript
// server: {
//   url: 'https://...',
//   cleartext: true
// }
```

2. **Recompila:**
```bash
npm run build
npx cap sync
```

3. **Genera versiones firmadas:**
   - **Android**: Genera APK/AAB firmado en Android Studio
   - **iOS**: Archiva la app en Xcode para App Store

## 📦 Scripts Útiles en package.json

Aunque no podemos editar `package.json` directamente en Lovable, puedes agregarlos localmente:

```json
{
  "scripts": {
    "cap:sync": "cap sync",
    "cap:open:android": "cap open android",
    "cap:open:ios": "cap open ios",
    "cap:run:android": "cap run android",
    "cap:run:ios": "cap run ios",
    "cap:build": "npm run build && cap sync"
  }
}
```

Luego puedes usar:
```bash
npm run cap:build
npm run cap:open:android
```

## 🔌 Plugins Nativos Recomendados

Considera agregar estos plugins para mejorar la experiencia nativa:

### 1. Haptics (Feedback Táctil Nativo)
```bash
npm install @capacitor/haptics
npx cap sync
```

Ya tienes haptics en web (`src/utils/haptics.ts`). Puedes integrar la versión nativa:

```typescript
import { Haptics, ImpactStyle } from '@capacitor/haptics';

// En lugar de navigator.vibrate()
await Haptics.impact({ style: ImpactStyle.Light });
```

### 2. Status Bar (Barra de Estado)
```bash
npm install @capacitor/status-bar
npx cap sync
```

Controla el color y estilo de la barra de estado:

```typescript
import { StatusBar, Style } from '@capacitor/status-bar';

await StatusBar.setStyle({ style: Style.Dark });
await StatusBar.setBackgroundColor({ color: '#3b82f6' });
```

### 3. Splash Screen (Pantalla de Inicio)
```bash
npm install @capacitor/splash-screen
npx cap sync
```

Ya está configurado en `capacitor.config.ts`. Puedes controlar cuándo ocultarlo:

```typescript
import { SplashScreen } from '@capacitor/splash-screen';

// Ocultar después de cargar
await SplashScreen.hide();
```

### 4. Share (Compartir Nativo)
```bash
npm install @capacitor/share
npx cap sync
```

Integra con tu `ShareModal` existente:

```typescript
import { Share } from '@capacitor/share';

await Share.share({
  title: pollTitle,
  text: 'Vota en esta encuesta',
  url: window.location.href,
  dialogTitle: 'Compartir encuesta'
});
```

### 5. Push Notifications (Notificaciones Nativas)
```bash
npm install @capacitor/push-notifications
npx cap sync
```

Ya tienes push notifications web. Para iOS/Android:

```typescript
import { PushNotifications } from '@capacitor/push-notifications';

await PushNotifications.requestPermissions();
await PushNotifications.register();
```

### 6. Camera (Cámara)
```bash
npm install @capacitor/camera
npx cap sync
```

Para capturar fotos (útil para avatares):

```typescript
import { Camera, CameraResultType } from '@capacitor/camera';

const photo = await Camera.getPhoto({
  resultType: CameraResultType.Uri,
  quality: 90
});
```

### 7. Geolocation (Geolocalización Nativa)
```bash
npm install @capacitor/geolocation
npx cap sync
```

Mejora tu `useGeolocation.ts` existente:

```typescript
import { Geolocation } from '@capacitor/geolocation';

const coordinates = await Geolocation.getCurrentPosition();
```

## 🐛 Solución de Problemas Comunes

### Error: "Could not find Android SDK"
```bash
# Asegúrate de tener Android Studio instalado
# Configura ANDROID_HOME en tu ~/.bashrc o ~/.zshrc:
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/tools:$ANDROID_HOME/platform-tools
```

### Error: "No provisioning profile found" (iOS)
1. Abre Xcode
2. Ve a **Signing & Capabilities**
3. Selecciona tu equipo de desarrollo (Apple Developer Account)
4. Xcode generará automáticamente un perfil de aprovisionamiento

### Error: "Service Worker not working in native app"
- Esto es normal. Los service workers son principalmente para PWA
- Las apps nativas usan su propio sistema de caché
- La detección `isCapacitor()` en `public/sw.js` ya maneja esto

### La app no actualiza después de cambios
```bash
# Siempre haz esto después de cambios:
npm run build
npx cap sync
```

### Errores de Gradle (Android)
```bash
# Limpia y reconstruye
cd android
./gradlew clean
./gradlew build
cd ..
```

### Errores de CocoaPods (iOS)
```bash
cd ios/App
pod deintegrate
pod install
cd ../..
```

## 📱 Publicación en Tiendas

### Google Play Store (Android)

1. **Genera un keystore firmado:**
```bash
keytool -genkey -v -keystore my-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias my-key-alias
```

2. **Configura firma en Android Studio:**
   - Build > Generate Signed Bundle/APK
   - Sigue el asistente para generar AAB

3. **Sube a Google Play Console**

### Apple App Store (iOS)

1. **Archiva la app en Xcode:**
   - Product > Archive
   - Valida y sube a App Store Connect

2. **Configura la app en App Store Connect**

3. **Envía para revisión**

## 📚 Recursos Adicionales

- [Documentación oficial de Capacitor](https://capacitorjs.com/docs)
- [Plugins de Capacitor](https://capacitorjs.com/docs/plugins)
- [Guía de Lovable sobre Capacitor](https://docs.lovable.dev/)
- [Comunidad de Lovable en Discord](https://discord.gg/lovable)

## 🎯 Configuración Actual

```
App ID: app.lovable.432386251dfe401fae6c713030588075
App Name: flash-pulse-poll
Web Directory: dist
Development Server: https://43238625-1dfe-401f-ae6c-713030588075.lovableproject.com
```

---

**¿Tienes preguntas?** Consulta la documentación o pregunta en la comunidad de Lovable.

**¡Buena suerte con tu app móvil! 🚀**
