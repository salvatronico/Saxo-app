# Saxofón Alto · Atlas Interactivo

Aplicación web educativa e interactiva en pantalla completa para explorar con fidelidad fotográfica la anatomía, fisonomía, cinemática real de sus 21 teclas y varillas, partitura con tonalidades y el flujo del aire del saxofón alto en Mi bemol (Eb), con sonido en vivo, motor PBR fotorrealista **2K**, estética **iOS 26 Liquid Glass**, tipografía variable **Nohemi** y ambientación de estudio de música de los años 80.

## Probar online

Abrila directo desde PC o celular en: https://salvatronico.github.io/Saxo-app/

## Cómo abrirla localmente

No necesitás servidores ni instalaciones: hacé doble clic en `index.html` para abrirla directamente en Chrome, Edge o Firefox.

## Controles principales

- **Mantener apretado y arrastrar:** rotar el saxofón desde cualquier perspectiva.
- **Rueda del mouse (o botones `+` / `−` y gesto pinch en celular):** acercar o alejar el zoom para inspeccionar boquilla, tudel, chimeneas, tornillos moleteados, varillas, grabado floral 2K y zapatillas.
- **Doble clic (o botón `↺`):** restablecer la perspectiva inicial.
- **Tocar con las 21 teclas reales (clic directo en el saxofón, panel «Tocar teclas» o teclado de dos manos):** pisar cualquier tecla o combinación de dedos igual que al ejecutar el instrumento real, viendo girar sus varillas plateadas sobre los postes, actuar los puentes acoplados (doble octava automática cuerpo/tudel, Do cruzado, Bis Si♭, Fa♯, Sol♯ articulado y arrastre de Si♭ a Si grave) y abrirse o sellarse las 22 cazoletas.
- **Botón «Flujo del aire»:** vuelve translúcido el latón dorado, hace vibrar la caña, activa la corriente de viento celeste translúcido hasta el primer hueco abierto y despliega cápsulas periféricas alrededor del instrumento sin tapar la visual central.

## Estructura del proyecto

```text
SAXO APP/
├── .gitignore
├── README.md
├── index.html                      → Lienzo fullscreen, filtro Liquid Glass, tooltip de teclas y satélites
├── styles.css                      → Efecto iOS 26 Liquid Glass, tablero de dos manos y tipografía Nohemi
├── app.js                          → Controlador de ejecución con 21 teclas, partitura y satélites
├── libs/
│   └── three.min.js                → Motor gráfico local (funciona sin internet ni servidor)
├── js/
│   ├── liquidGlass.js              → Mapa óptico radial para deformación suave en bordes
│   ├── saxTextures2k.js            → Motor PBR 2K (Normal Maps RGB Sobel, HDRI de estudio y grabado 2K)
│   ├── saxAudio.js                 → Motor de sonido en Mi♭ (síntesis física de saxofón)
│   └── sax3d.js                    → Saxofón alto fotorrealista 2K, 10 varillas móviles y 21 teclas reales
├── data/
│   └── anatomia.js                 → Fichas anatómicas, 21 teclas reales, motor cinemático y 30 digitaciones
└── assets/
    ├── env/
    │   ├── studio-80s.jpg          → Fotografía original del estudio de música años 80
    │   └── studioEnvData.js        → Mapa de entorno embebido para reflejos y fondo offline
    └── fonts/
        └── Nohemi/                 → Fuente variable Nohemi-VF.ttf y pesos .woff2
```

## Hoja de ruta por commits

- [x] **Commit 1:** Estructura base del proyecto y conexión HTML + CSS + JS.
- [x] **Commit 2:** Saxofón alto PBR con microdetalles sin superposiciones, estudio años 80 desenfocado con reflejos suaves, flujo de viento celeste translúcido, llaves móviles y cápsulas periféricas.
- [x] **Commit 3:** Auténtico iOS 26 Liquid Glass más traslúcido, fondo del estudio más nítido y menciones clicables de llaves/piezas en los paneles que enfocan y hacen brillar cada componente en el saxofón.
- [x] **Commit 4:** Hiperrealismo avanzado con sombras proyectadas reales en tiempo real (`PCFSoftShadowMap`), texturas PBR 1024px con anisotropía, grabado floral dual en campana y anillos de oclusión de soldadura.
- [x] **Commit 5:** Sonido real en Mi♭ por llave (`js/saxAudio.js` con ataque de caña, formantes y modo soplo sostenido) + apartado gráfico de **Partitura y tonalidad** con pentagrama interactivo en Clave de Sol, armaduras y transposición en vivo.
- [x] **Commit 6:** Adaptación completa para dispositivos móviles y tablets (gesto pinch con dos dedos para zoom, encuadre vertical automático, safe-areas, `100dvh`, cajón inferior deslizable y soporte horizontal).
- [x] **Commit 7:** Renovación total del motor PBR fotorrealista **2K** (`js/saxTextures2k.js`: mapas normales RGB Sobel, HDRI híbrido de estudio con banderas de contraste, grabado floral 2K, cuero plisado con huella, caña rebajada, corcho celular y protectores plateados estampados y calados) + sistema real de ejecución con las **21 teclas de ambas manos**, rotación física de las 10 varillas sobre sus postes y acoplamientos mecánicos reales desde `Si♭3` hasta `Fa6`.
