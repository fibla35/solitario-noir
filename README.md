# Solitario Noir

TriPeaks, Mahjong y Solitario clásico con casos de detectives de los años 30. Español, català y English.

- El juego está en `www/` (HTML5 + JS).
- Cada push a `main` compila la APK de Android con GitHub Actions.
- La APK queda en la rama `apk` (`SolitarioNoir.apk`) y como artefacto de la ejecución en la pestaña Actions.

## Actualizar sin desinstalar
Las APK de prueba se firman siempre con `keys/debug.keystore` (solo para pruebas, no para Google Play) y el `versionCode` sube en cada compilación. Así cada APK nueva se instala encima de la anterior y conserva el progreso.
