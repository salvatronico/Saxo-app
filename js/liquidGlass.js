/* ==========================================================================
   FILTRO ÓPTICO "iOS 26 LIQUID GLASS" (js/liquidGlass.js)
   Genera un mapa de desplazamiento radial con bisel refractivo pronunciado
   en los bordes (estilo lente de vidrio líquido de iOS 26) y centro cristalino
   sin distorsión para mantener la máxima nitidez en el texto negro.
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

  // Bisel refractivo ligeramente más ancho y envolvente como en iOS 26
  const bezel = 0.26;

  for (let y = 0; y < size; y++) {
    const ny = (y / (size - 1)) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1;

      const distX = 1 - Math.abs(nx);
      const distY = 1 - Math.abs(ny);
      const edgeDist = Math.min(distX, distY);

      let dx = 0;
      let dy = 0;

      if (edgeDist < bezel) {
        const t = 1 - edgeDist / bezel;
        // Curva suave de lente líquida en el perímetro
        const bend = Math.pow(t, 1.55) * Math.sin(t * Math.PI * 0.5);
        const len = Math.hypot(nx, ny) || 1;
        dx = (nx / len) * bend;
        dy = (ny / len) * bend;
      }

      const r = Math.max(0, Math.min(255, Math.round(128 + dx * 126)));
      const g = Math.max(0, Math.min(255, Math.round(128 + dy * 126)));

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
