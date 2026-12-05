/* ==========================================================================
   FILTRO ÓPTICO "iOS LIQUID GLASS" (js/liquidGlass.js)
   Genera en memoria un mapa de desplazamiento radial suave (borde biselado)
   para el filtro SVG <feDisplacementMap>, logrando la refracción y deformación
   óptica característica de los bordes del vidrio líquido de Apple iOS,
   manteniendo el centro limpio para leer texto negro con máxima nitidez.
   ========================================================================== */

(function initIosLiquidGlass() {
  const feImage = document.getElementById("liquid-glass-map");
  if (!feImage) return;

  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  // Grosor relativo del bisel refractivo en los bordes (0.20 = 20% del borde curvo)
  const bezel = 0.22;

  for (let y = 0; y < size; y++) {
    const ny = (y / (size - 1)) * 2 - 1; // -1 (arriba) a +1 (abajo)
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1; // -1 (izquierda) a +1 (derecha)

      // Distancia normalizada al borde más cercano (forma superelipse / cápsula suave)
      const distX = 1 - Math.abs(nx);
      const distY = 1 - Math.abs(ny);
      const edgeDist = Math.min(distX, distY);

      let dx = 0;
      let dy = 0;

      if (edgeDist < bezel) {
        // Perfil cúbico ultra suave que dobla la luz cerca del borde (como lente convexa iOS)
        const t = 1 - edgeDist / bezel; // 0 en zona interior plana, 1 en el borde exterior
        const bend = Math.sin(t * Math.PI * 0.5) * t;

        // Dirección radial suave combinando normal de borde y vector al centro
        const len = Math.hypot(nx, ny) || 1;
        const rx = nx / len;
        const ry = ny / len;

        dx = rx * bend;
        dy = ry * bend;
      }

      // 128 = cero desplazamiento (centro cristalino); 0..255 = desplazamiento en X (R) e Y (G)
      const r = Math.max(0, Math.min(255, Math.round(128 + dx * 124)));
      const g = Math.max(0, Math.min(255, Math.round(128 + dy * 124)));

      const idx = (y * size + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const dataUrl = canvas.toDataURL("image/png");
  feImage.setAttribute("href", dataUrl);
  feImage.setAttributeNS("http://www.w3.org/1999/xlink", "href", dataUrl);
})();
