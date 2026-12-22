# Tester Alif sur ton téléphone comme une vraie app (A64)

Gratuit, sans build ni store. Il faut un ordinateur (Mac ou PC) et le téléphone, une seule fois pour l'installation.

1. **Sur le téléphone** : installer **Expo Go** (App Store / Play Store).
2. **Sur l'ordinateur** : installer **Node.js LTS** (nodejs.org) et **Git** (git-scm.com).
3. Ouvrir le Terminal et taper :
   ```
   git clone https://github.com/mehditkd/alphabet-enfants.git
   cd alphabet-enfants
   npm ci
   npx expo start --tunnel
   ```
4. Un **QR code** s'affiche. iPhone : l'ouvrir avec l'appareil photo. Android : le scanner dans Expo Go.
5. L'app s'ouvre dans Expo Go : micro, vibrations et sons comme dans la vraie app.

Pour récupérer la dernière version plus tard : `git pull` puis `npx expo start --tunnel`.

Si l'écran reste blanc : fermer Expo Go, relancer la commande, rescanner. La progression reste sur le téléphone.
