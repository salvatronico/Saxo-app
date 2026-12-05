# Saxofón Alto · Atlas Interactivo

Aplicación web educativa e interactiva en pantalla completa para explorar la anatomía, fisonomía, mecánica de llaves/zapatillas y el flujo del aire del saxofón alto en Mi bemol (Eb). Diseñada con estética **iOS Liquid Glass**, tipografía variable **Nohemi** y ambientación de estudio de música de los años 80 con biblioteca y lámparas cálidas.

## Cómo abrir la app

No necesitás servidores ni instalaciones: hacé doble clic en `index.html` para abrirla directamente en Chrome, Edge o Firefox.

## Controles principales

- **Mantener apretado y arrastrar:** rotar el saxofón desde cualquier perspectiva.
- **Rueda del mouse (o botones `+` / `−`):** acercar o alejar el zoom para inspeccionar boquilla, tudel, chimeneas, varillas y zapatillas.
- **Doble clic (o botón `↺`):** restablecer la perspectiva inicial.
- **Clic directo sobre cualquier llave fundamental:** abrir o cerrar físicamente esa zapatilla y ver por qué hueco escapa el viento.
- **Botón «Flujo del aire»:** vuelve translúcido el latón dorado, hace vibrar la caña, activa la corriente de viento celeste translúcido y despliega cápsulas periféricas alrededor del instrumento sin tapar la visual central.

## Estructura del proyecto

```text
SAXO APP/
├── .gitignore
├── README.md
├── index.html                      → Lienzo fullscreen, filtro Liquid Glass y cápsulas satélite
├── styles.css                      → Efecto iOS Liquid Glass, fondo desenfocado y tipografía Nohemi
├── app.js                          → Controlador de paneles, laboratorio de llaves y satélites
├── libs/
│   └── three.min.js                → Motor gráfico local (funciona sin internet ni servidor)
├── js/
│   ├── liquidGlass.js              → Mapa óptico radial para deformación suave en bordes
│   └── sax3d.js                    → Saxofón alto PBR, iluminación cinematográfica y viento celeste
├── data/
│   └── anatomia.js                 → Fichas anatómicas, 8 llaves móviles, digitaciones y fisonomía
└── assets/
    ├── env/
    │   ├── studio-80s.jpg          → Fotografía original del estudio de música años 80
    │   └── studioEnvData.js        → Mapa de entorno embebido para reflejos y fondo offline
    └── fonts/
        └── Nohemi/                 → Fuente variable Nohemi-VF.ttf y pesos .woff2
```

## Hoja de ruta por commits

- [x] **Commit 1:** Estructura base del proyecto y conexión HTML + CSS + JS.
- [x] **Commit 2:** Saxofón alto PBR con microdetalles sin superposiciones, estudio años 80 desenfocado con reflejos suaves, flujo de viento celeste translúcido, llaves móviles, cápsulas periféricas e interfaz iOS Liquid Glass con tipografía variable Nohemi.
- [ ] **Commit 3:** Audio real en Mi♭ al tocar cada nota o mover las llaves.
- [ ] **Commit 4:** Tabla de digitaciones completa (registro grave, medio y agudo con llaves de palma).
- [ ] **Commit 5:** Minijuego interactivo de reconocimiento de partes, mecánica y notas.
