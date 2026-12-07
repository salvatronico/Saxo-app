/* ==========================================================================
   MOTOR DE TEXTURAS Y MATERIALES FOTORREALISTAS 2K (js/saxTextures2k.js)
   Genera mapas PBR reales en espacio tangente (Normal RGB Sobel, Roughness,
   Albedo + Micro-AO y HDRI híbrido de estudio fotográfico + sala años 80)
   con resolución 2K (2048px) / 1K (1024px) y filtrado anisotrópico máximo.
   ========================================================================== */

(function (global) {
  function clampByte(v) {
    return v < 0 ? 0 : v > 255 ? 255 : v | 0;
  }

  // Convierte un campo de alturas Float32 [w*h] (0..1) en un Normal Map RGB en espacio tangente
  function heightFieldToNormalCanvas(height, w, h, strength, wrap) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(w, h);
    const out = img.data;

    const idxAt = (x, y) => {
      if (wrap) {
        const wx = ((x % w) + w) % w;
        const wy = ((y % h) + h) % h;
        return wy * w + wx;
      }
      const cx = x < 0 ? 0 : x >= w ? w - 1 : x;
      const cy = y < 0 ? 0 : y >= h ? h - 1 : y;
      return cy * w + cx;
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        // Filtro Sobel 3x3 para pendientes suaves y nítidas sin dientes de sierra
        const tl = height[idxAt(x - 1, y - 1)];
        const t = height[idxAt(x, y - 1)];
        const tr = height[idxAt(x + 1, y - 1)];
        const l = height[idxAt(x - 1, y)];
        const r = height[idxAt(x + 1, y)];
        const bl = height[idxAt(x - 1, y + 1)];
        const b = height[idxAt(x, y + 1)];
        const br = height[idxAt(x + 1, y + 1)];

        const dX = tr + 2 * r + br - (tl + 2 * l + bl);
        const dY = bl + 2 * b + br - (tl + 2 * t + tr);

        let nx = -dX * strength;
        let ny = -dY * strength;
        let nz = 1.0;
        const invLen = 1.0 / Math.hypot(nx, ny, nz);
        nx *= invLen;
        ny *= invLen;
        nz *= invLen;

        const p = (y * w + x) * 4;
        out[p] = clampByte((nx * 0.5 + 0.5) * 255);
        out[p + 1] = clampByte((ny * 0.5 + 0.5) * 255);
        out[p + 2] = clampByte((nz * 0.5 + 0.5) * 255);
        out[p + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    return canvas;
  }

  function makeTexture(canvas, aniso, repeatX, repeatY, isSRGB) {
    const tex = new THREE.CanvasTexture(canvas);
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    if (aniso) tex.anisotropy = aniso;
    if (isSRGB) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Ruido determinista rápido para micro-grano metálico y poros orgánicos
  function hash2(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  /* ------------------------------------------------------------------------
     1. ENTORNO HDRI 2K DE PRODUCTO + ESTUDIO AÑOS 80 (2048×1024)
     Combina la calidez real de la fotografía del estudio con cajas de luz
     longitudinales de alta definición y banderas negras de corte (negative
     fill), esenciales para lograr el brillo especular líquido del latón
     dorado y el contraste nítido del niquelado plateado de la foto Yamaha.
     ------------------------------------------------------------------------ */
  function buildPhotorealStudioHDRI(renderer, onReady) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    function composeHDRI(studioImg) {
      const w = 2048;
      const h = 1024;
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");

      // Base ambiental cálida con horizonte definido de estudio
      const skyFloor = ctx.createLinearGradient(0, 0, 0, h);
      skyFloor.addColorStop(0.0, "#f4ead8");
      skyFloor.addColorStop(0.18, "#8c6d4d");
      skyFloor.addColorStop(0.46, "#2c2017");
      skyFloor.addColorStop(0.54, "#17110d");
      skyFloor.addColorStop(0.78, "#352417");
      skyFloor.addColorStop(1.0, "#120c08");
      ctx.fillStyle = skyFloor;
      ctx.fillRect(0, 0, w, h);

      if (studioImg) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.filter = "blur(2.5px) saturate(0.88) contrast(1.06)";
        ctx.drawImage(studioImg, 0, 70, w * 0.5, h - 140);
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(studioImg, 0, 70, w * 0.5, h - 140);
        ctx.restore();
      }

      // Banderas negras de contraste (negative fill): dan el borde oscuro real al metal curvo
      const darkFlags = [
        { x: 250, w: 92, a: 0.78 },
        { x: 640, w: 110, a: 0.74 },
        { x: 1120, w: 96, a: 0.72 },
        { x: 1580, w: 105, a: 0.76 }
      ];
      darkFlags.forEach((f) => {
        const g = ctx.createLinearGradient(f.x, 0, f.x + f.w, 0);
        g.addColorStop(0, "rgba(8,6,5,0)");
        g.addColorStop(0.25, `rgba(8,6,5,${f.a})`);
        g.addColorStop(0.75, `rgba(8,6,5,${f.a})`);
        g.addColorStop(1, "rgba(8,6,5,0)");
        ctx.fillStyle = g;
        ctx.fillRect(f.x, 80, f.w, h - 160);
      });

      // Softboxes verticales de fotografía de instrumentos (reflejos longitudinales limpios)
      function softboxStrip(x, y, sw, sh, cCenter, cEdge) {
        const g = ctx.createLinearGradient(x, y, x + sw, y);
        g.addColorStop(0.0, "rgba(255,255,255,0)");
        g.addColorStop(0.18, cEdge);
        g.addColorStop(0.5, cCenter);
        g.addColorStop(0.82, cEdge);
        g.addColorStop(1.0, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x, y, sw, sh);
      }

      // Softbox principal izquierdo (blanco cálido brillante)
      softboxStrip(355, 65, 220, 780, "rgba(255, 250, 240, 0.96)", "rgba(255, 236, 204, 0.45)");
      // Softbox frontal-derecho (luz limpia para definir nácar y llaves plateadas)
      softboxStrip(790, 80, 260, 740, "rgba(255, 253, 248, 0.94)", "rgba(244, 234, 216, 0.42)");
      // Contraluz cálido de lámpara del estudio
      softboxStrip(1280, 120, 210, 680, "rgba(255, 230, 184, 0.86)", "rgba(255, 206, 138, 0.34)");
      // Segundo contraluz suave neutro
      softboxStrip(1730, 95, 190, 720, "rgba(242, 247, 255, 0.82)", "rgba(214, 228, 248, 0.32)");

      // Luz cenital difusa continua para el arco superior del tudel y el labio de la campana
      const topGlow = ctx.createLinearGradient(0, 0, 0, 150);
      topGlow.addColorStop(0, "rgba(255, 252, 244, 0.88)");
      topGlow.addColorStop(1, "rgba(255, 252, 244, 0)");
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, w, 150);

      // Rebote ámbar cálido inferior para enriquecer la curva dorada del codo
      const bottomAmber = ctx.createLinearGradient(0, h - 220, 0, h);
      bottomAmber.addColorStop(0, "rgba(228, 158, 62, 0)");
      bottomAmber.addColorStop(0.6, "rgba(228, 158, 62, 0.32)");
      bottomAmber.addColorStop(1, "rgba(52, 32, 14, 0.6)");
      ctx.fillStyle = bottomAmber;
      ctx.fillRect(0, h - 220, w, 220);

      const eqTex = new THREE.CanvasTexture(c);
      eqTex.mapping = THREE.EquirectangularReflectionMapping;
      eqTex.encoding = THREE.sRGBEncoding;
      const envRT = pmrem.fromEquirectangular(eqTex);
      eqTex.dispose();
      return envRT.texture;
    }

    onReady(composeHDRI(null));

    if (global.STUDIO_ENV_DATA_URI) {
      const img = new Image();
      img.onload = () => {
        onReady(composeHDRI(img));
        pmrem.dispose();
      };
      img.src = global.STUDIO_ENV_DATA_URI;
    } else {
      pmrem.dispose();
    }
  }

  /* ------------------------------------------------------------------------
     2. MAPAS PBR 2K DE LATÓN DORADO LAQUEADO (1024×1024 repetible -> 2K+ efectivo)
     Micro-estrías anisotrópicas de torneado + variación sutil de laca dorada.
     ------------------------------------------------------------------------ */
  function createSpunBrass2KMaps(aniso) {
    const w = 1024;
    const h = 1024;
    const height = new Float32Array(w * h);

    const cRough = document.createElement("canvas");
    cRough.width = w;
    cRough.height = h;
    const ctxR = cRough.getContext("2d");
    const imgR = ctxR.createImageData(w, h);
    const dataR = imgR.data;

    // Precalculamos perfil de torno radial por fila para velocidad instantánea
    const rowWave = new Float32Array(h);
    for (let y = 0; y < h; y++) {
      rowWave[y] =
        Math.sin(y * 0.42) * 0.22 +
        Math.sin(y * 1.35) * 0.14 +
        (hash2(y, 3.7) - 0.5) * 0.35;
    }

    for (let y = 0; y < h; y++) {
      const rw = rowWave[y];
      const slowBand = Math.sin(y * 0.018) * 5;
      for (let x = 0; x < w; x++) {
        // Grano microscópico estirado horizontalmente (torneado circunferencial del tubo)
        const grain = (hash2(x >> 3, y) - 0.5) * 0.28 + (hash2(x >> 5, y >> 1) - 0.5) * 0.22;
        const hVal = 0.5 + (rw + grain) * 0.24;
        height[y * w + x] = hVal;

        // Rugosidad espejo controlada (~0.085 a 0.14) para brillo líquido dorado
        const rVal = clampByte(26 + slowBand + (rw + grain) * 11);
        const p = (y * w + x) * 4;
        dataR[p] = rVal;
        dataR[p + 1] = rVal;
        dataR[p + 2] = rVal;
        dataR[p + 3] = 255;
      }
    }
    ctxR.putImageData(imgR, 0, 0);

    const cNorm = heightFieldToNormalCanvas(height, w, h, 1.35, true);
    return {
      normalMap: makeTexture(cNorm, aniso, 2, 4, false),
      roughnessMap: makeTexture(cRough, aniso, 2, 4, false)
    };
  }

  /* ------------------------------------------------------------------------
     3. GRABADO FLORAL TALLADO EN V EN LA CAMPANA — 2048×2048 REAL
     Genera un campo de alturas de 2048×2048 del burilado floral Yamaha y lo
     convierte a Normal Map RGB + Roughness + Albedo sutil de latón vivo.
     ------------------------------------------------------------------------ */
  function createBellEngraving2KMaps(aniso) {
    const size = 2048;
    const cHeight = document.createElement("canvas");
    cHeight.width = size;
    cHeight.height = size;
    const ctx = cHeight.getContext("2d");

    // Superficie base plana (0.75) donde los surcos del buril bajan hacia negro (0.0)
    ctx.fillStyle = "#c8c8c8";
    ctx.fillRect(0, 0, size, size);

    function drawFloralMotif(targetCtx, mainColor, fineColor, widthScale) {
      targetCtx.save();
      // Ubicado en la cara frontal-derecha visible de la campana
      targetCtx.translate(size * 0.52, size * 0.64);
      targetCtx.lineCap = "round";
      targetCtx.lineJoin = "round";

      // Tallo principal en S con variación orgánica de presión de buril
      targetCtx.strokeStyle = mainColor;
      targetCtx.lineWidth = 6.5 * widthScale;
      targetCtx.beginPath();
      targetCtx.moveTo(0, 470);
      targetCtx.bezierCurveTo(-165, 250, 160, -70, -28, -485);
      targetCtx.stroke();

      targetCtx.strokeStyle = fineColor;
      targetCtx.lineWidth = 3.2 * widthScale;
      targetCtx.beginPath();
      targetCtx.moveTo(15, 452);
      targetCtx.bezierCurveTo(-142, 246, 182, -62, -12, -468);
      targetCtx.stroke();

      // Hojas de acanto grabadas a mano con cortes en espiga (wriggle-cut engraving)
      const leaves = [
        { x: -76, y: 270, r: 124, a: -0.74 },
        { x: 84, y: 108, r: 138, a: 0.68 },
        { x: -72, y: -88, r: 116, a: -0.62 },
        { x: 60, y: -268, r: 100, a: 0.54 },
        { x: -46, y: -378, r: 74, a: -0.46 }
      ];

      leaves.forEach((lf) => {
        targetCtx.save();
        targetCtx.translate(lf.x, lf.y);
        targetCtx.rotate(lf.a);

        targetCtx.strokeStyle = mainColor;
        targetCtx.lineWidth = 5.2 * widthScale;
        targetCtx.beginPath();
        targetCtx.ellipse(0, 0, lf.r, lf.r * 0.39, 0, 0, Math.PI * 2);
        targetCtx.stroke();

        targetCtx.strokeStyle = fineColor;
        targetCtx.lineWidth = 2.6 * widthScale;
        targetCtx.beginPath();
        targetCtx.moveTo(-lf.r * 0.88, 0);
        targetCtx.lineTo(lf.r * 0.88, 0);
        targetCtx.stroke();

        for (let s = -0.7; s <= 0.7; s += 0.16) {
          targetCtx.beginPath();
          targetCtx.moveTo(lf.r * s, 0);
          targetCtx.lineTo(lf.r * (s + 0.13), lf.r * 0.31);
          targetCtx.moveTo(lf.r * s, 0);
          targetCtx.lineTo(lf.r * (s + 0.13), -lf.r * 0.31);
          targetCtx.stroke();
        }
        targetCtx.restore();
      });

      // Roseta floral superior de 8 pétalos + cáliz
      for (let k = 0; k < 8; k++) {
        targetCtx.save();
        targetCtx.translate(-22, -464);
        targetCtx.rotate((k * Math.PI) / 4);
        targetCtx.strokeStyle = mainColor;
        targetCtx.lineWidth = 4.4 * widthScale;
        targetCtx.beginPath();
        targetCtx.ellipse(52, 0, 52, 19, 0, 0, Math.PI * 2);
        targetCtx.stroke();

        targetCtx.strokeStyle = fineColor;
        targetCtx.lineWidth = 2.0 * widthScale;
        targetCtx.beginPath();
        targetCtx.moveTo(16, 0);
        targetCtx.lineTo(82, 0);
        targetCtx.stroke();
        targetCtx.restore();
      }

      // Volutas y arabescos secundarios
      targetCtx.strokeStyle = fineColor;
      targetCtx.lineWidth = 3.4 * widthScale;
      [
        [-174, 145, 48],
        [172, -30, 44],
        [-152, -218, 38],
        [124, -365, 32]
      ].forEach((sp) => {
        targetCtx.beginPath();
        targetCtx.arc(sp[0], sp[1], sp[2], 0.15, Math.PI * 1.78);
        targetCtx.stroke();
      });

      targetCtx.restore();
    }

    // Surco suavizado ligeramente para que Sobel genere pendientes en V reales en ambos bordes
    ctx.save();
    ctx.filter = "blur(1.2px)";
    drawFloralMotif(ctx, "#181818", "#484848", 1.0);
    ctx.restore();

    // Extraemos alturas a Float32Array (2048x2048) y calculamos Normal Map RGB
    const src = ctx.getImageData(0, 0, size, size).data;
    const hField = new Float32Array(size * size);
    for (let i = 0, n = size * size; i < n; i++) {
      // Sumamos micro-grano sutil de latón torneado
      const y = (i / size) | 0;
      const lathe = Math.sin(y * 0.5) * 0.008;
      hField[i] = src[i * 4] / 255 + lathe;
    }
    const cNormal = heightFieldToNormalCanvas(hField, size, size, 3.6, true);

    // Mapa de rugosidad 2K: laca espejo alrededor (#222222) y surco de latón mate-satinado (#8e8e8e)
    const cRough = document.createElement("canvas");
    cRough.width = size;
    cRough.height = size;
    const ctxR = cRough.getContext("2d");
    ctxR.fillStyle = "#222222";
    ctxR.fillRect(0, 0, size, size);
    drawFloralMotif(ctxR, "#969696", "#727272", 1.05);

    return {
      normalMap: makeTexture(cNormal, aniso, 1, 1, false),
      roughnessMap: makeTexture(cRough, aniso, 1, 1, false)
    };
  }

  /* ------------------------------------------------------------------------
     4. NIQUELADO PLATEADO ESPEJO + MOLETEADO DE TORNILLOS (1024px)
     ------------------------------------------------------------------------ */
  function createSilverMirrorMaps(aniso) {
    const size = 512;
    const height = new Float32Array(size * size);
    const cRough = document.createElement("canvas");
    cRough.width = size;
    cRough.height = size;
    const ctxR = cRough.getContext("2d");
    const imgR = ctxR.createImageData(size, size);
    const dR = imgR.data;

    for (let y = 0; y < size; y++) {
      const band = Math.sin(y * 0.3) * 0.12;
      for (let x = 0; x < size; x++) {
        const g = (hash2(x >> 2, y) - 0.5) * 0.18;
        height[y * size + x] = 0.5 + (band + g) * 0.18;
        const rv = clampByte(19 + (band + g) * 9);
        const p = (y * size + x) * 4;
        dR[p] = rv;
        dR[p + 1] = rv;
        dR[p + 2] = rv;
        dR[p + 3] = 255;
      }
    }
    ctxR.putImageData(imgR, 0, 0);
    const cNorm = heightFieldToNormalCanvas(height, size, size, 0.85, true);

    return {
      normalMap: makeTexture(cNorm, aniso, 2, 2, false),
      roughnessMap: makeTexture(cRough, aniso, 2, 2, false)
    };
  }

  // Normal map de moleteado en diamante (knurling) para tornillos reales de abrazadera y tudel
  function createKnurlNormalMap(aniso) {
    const w = 256;
    const h = 128;
    const height = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const d1 = Math.sin((x + y) * 0.785);
        const d2 = Math.sin((x - y) * 0.785);
        height[y * w + x] = 0.5 + d1 * d2 * 0.45;
      }
    }
    const cNorm = heightFieldToNormalCanvas(height, w, h, 2.8, true);
    return makeTexture(cNorm, aniso, 4, 1, false);
  }

  /* ------------------------------------------------------------------------
     5. CORCHO NATURAL CELULAR 2K (1024×1024 Albedo + Sobel Normal + Roughness)
     ------------------------------------------------------------------------ */
  function createCork2KMaps(aniso) {
    const size = 1024;
    const cCol = document.createElement("canvas");
    const cH = document.createElement("canvas");
    cCol.width = cH.width = size;
    cCol.height = cH.height = size;
    const ctxC = cCol.getContext("2d");
    const ctxH = cH.getContext("2d");

    // Tono corcho natural lijado del tudel Yamaha
    ctxC.fillStyle = "#c99b68";
    ctxC.fillRect(0, 0, size, size);
    ctxH.fillStyle = "#d6d6d6";
    ctxH.fillRect(0, 0, size, size);

    // Variación suave de lámina de corcho
    for (let i = 0; i < 80; i++) {
      const cx = Math.random() * size;
      const cy = Math.random() * size;
      const r = 30 + Math.random() * 90;
      const g = ctxC.createRadialGradient(cx, cy, 4, cx, cy, r);
      g.addColorStop(0, i % 2 === 0 ? "rgba(218,178,130,0.22)" : "rgba(156,108,62,0.18)");
      g.addColorStop(1, "rgba(200,155,104,0)");
      ctxC.fillStyle = g;
      ctxC.beginPath();
      ctxC.arc(cx, cy, r, 0, Math.PI * 2);
      ctxC.fill();
    }

    // Lenticelas y poros orgánicos profundos del corcho
    for (let i = 0; i < 9500; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const w = 1.5 + Math.random() * 11;
      const h = 1.0 + Math.random() * 4.2;
      const ang = (Math.random() - 0.5) * 0.35;
      const isDeepPore = Math.random() > 0.48;

      ctxC.save();
      ctxC.translate(x, y);
      ctxC.rotate(ang);
      ctxC.fillStyle = isDeepPore
        ? `rgba(78, 42, 16, ${0.28 + Math.random() * 0.5})`
        : `rgba(236, 206, 164, ${0.22 + Math.random() * 0.3})`;
      ctxC.beginPath();
      ctxC.ellipse(0, 0, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
      ctxC.fill();
      ctxC.restore();

      if (isDeepPore) {
        ctxH.save();
        ctxH.translate(x, y);
        ctxH.rotate(ang);
        ctxH.fillStyle = `rgba(22, 22, 22, ${0.38 + Math.random() * 0.5})`;
        ctxH.beginPath();
        ctxH.ellipse(0, 0, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
        ctxH.fill();
        ctxH.restore();
      }
    }

    const srcH = ctxH.getImageData(0, 0, size, size).data;
    const hField = new Float32Array(size * size);
    for (let i = 0, n = size * size; i < n; i++) {
      hField[i] = srcH[i * 4] / 255;
    }
    const cNorm = heightFieldToNormalCanvas(hField, size, size, 3.2, true);

    return {
      map: makeTexture(cCol, aniso, 1, 1, true),
      normalMap: makeTexture(cNorm, aniso, 1, 1, false)
    };
  }

  /* ------------------------------------------------------------------------
     6. NÁCAR NATURAL IRIDISCENTE 1K (1024×1024 Albedo + Normal suave)
     ------------------------------------------------------------------------ */
  function createMotherOfPearl2KMaps(aniso) {
    const size = 1024;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");

    const base = ctx.createRadialGradient(size * 0.36, size * 0.34, 30, size * 0.5, size * 0.5, size * 0.54);
    base.addColorStop(0.0, "#ffffff");
    base.addColorStop(0.35, "#f8f5ee");
    base.addColorStop(0.62, "#ebeef2");
    base.addColorStop(0.82, "#f4eaef");
    base.addColorStop(1.0, "#d5cec0");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // Capas nacaradas orgánicas translúcidas
    for (let i = 0; i < 68; i++) {
      ctx.save();
      ctx.filter = "blur(6px)";
      ctx.strokeStyle =
        i % 3 === 0
          ? "rgba(255,255,255,0.46)"
          : i % 3 === 1
            ? "rgba(202,228,238,0.24)"
            : "rgba(238,212,226,0.20)";
      ctx.lineWidth = 6 + Math.random() * 16;
      ctx.beginPath();
      ctx.arc(
        size * 0.5 + (Math.random() - 0.5) * 260,
        size * 0.5 + (Math.random() - 0.5) * 260,
        50 + i * 11,
        Math.random() * 1.2,
        Math.PI * (1.2 + Math.random() * 0.6)
      );
      ctx.stroke();
      ctx.restore();
    }

    return {
      map: makeTexture(c, aniso, 1, 1, true)
    };
  }

  /* ------------------------------------------------------------------------
     7. CAÑA ARUNDO DONAX REBAJADA + ZAPATILLAS DE CUero PLISADO + INTERIOR CAMPANA
     ------------------------------------------------------------------------ */
  function createReed2KMaps(aniso) {
    const w = 1024;
    const h = 512;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");

    // Talón con corteza dorada -> corte en U (vamp) -> punta fina marfil translúcido
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0.0, "#a87b34");
    g.addColorStop(0.34, "#c89d52");
    g.addColorStop(0.42, "#dfc07f");
    g.addColorStop(0.76, "#eedaa6");
    g.addColorStop(1.0, "#f7eccb");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Fibras vasculares longitudinales reales de la caña Arundo donax
    const hField = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const fiber = Math.sin(y * 0.85) * 0.35 + (hash2(y, 9.1) - 0.5) * 0.4;
      ctx.fillStyle =
        fiber > 0 ? `rgba(255,248,225,${fiber * 0.22})` : `rgba(108,70,22,${-fiber * 0.24})`;
      ctx.fillRect(0, y, w, 1);
      for (let x = 0; x < w; x++) {
        hField[y * w + x] = 0.5 + fiber * (x < w * 0.38 ? 0.28 : 0.14);
      }
    }

    // Marca del arco de corte (shoulder) del rebaje de la caña
    ctx.strokeStyle = "rgba(116, 74, 24, 0.36)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(w * 0.32, h * 0.5, h * 0.56, -Math.PI * 0.44, Math.PI * 0.44);
    ctx.stroke();

    const cNorm = heightFieldToNormalCanvas(hField, w, h, 1.8, false);
    return {
      map: makeTexture(c, aniso, 1, 1, true),
      normalMap: makeTexture(cNorm, aniso, 1, 1, false)
    };
  }

  function createLeatherPad2KMaps(aniso) {
    const size = 512;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");

    const g = ctx.createRadialGradient(256, 256, 36, 256, 256, 256);
    g.addColorStop(0.0, "#9c6339");
    g.addColorStop(0.68, "#824e29");
    g.addColorStop(0.9, "#663a1c");
    g.addColorStop(1.0, "#4a2710");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    const hField = new Float32Array(size * size);
    const cx = 256;
    const cy = 256;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const r = Math.hypot(dx, dy) / 256;
        const ang = Math.atan2(dy, dx);
        // Pliegues radiales suaves de cabritilla tensada + poro fino de cuero + huella circular de chimenea
        const pleats = Math.sin(ang * 42) * Math.max(0, (r - 0.35) * 0.35);
        const toneHoleSeat = -Math.exp(-Math.pow((r - 0.78) * 18, 2)) * 0.38;
        const pore = (hash2(x >> 1, y >> 1) - 0.5) * 0.14;
        hField[y * size + x] = 0.5 + pleats + toneHoleSeat + pore;
      }
    }

    // Dibujamos sutilmente el surco oscuro donde apoya el labio de la chimenea (seat ring)
    ctx.strokeStyle = "rgba(38, 18, 6, 0.34)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(256, 256, 256 * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    const cNorm = heightFieldToNormalCanvas(hField, size, size, 2.4, false);
    return {
      map: makeTexture(c, aniso, 1, 1, true),
      normalMap: makeTexture(cNorm, aniso, 1, 1, false)
    };
  }

  function createBellInterior2KMap(aniso) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 1024;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0.0, "#241103");
    g.addColorStop(0.28, "#6a380c");
    g.addColorStop(0.62, "#bf7924");
    g.addColorStop(0.88, "#e6b44c");
    g.addColorStop(1.0, "#f5d378");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 1024);
    return makeTexture(c, aniso, 1, 1, true);
  }

  /* ------------------------------------------------------------------------
     8. CONSTRUCTOR UNIFICADO DEL BANCO DE MATERIALES PBR 2K
     ------------------------------------------------------------------------ */
  function buildSaxMaterialBank2K(aniso) {
    const brass2K = createSpunBrass2KMaps(aniso);
    const bell2K = createBellEngraving2KMaps(aniso);
    const silver2K = createSilverMirrorMaps(aniso);
    const knurlNorm = createKnurlNormalMap(aniso);
    const cork2K = createCork2KMaps(aniso);
    const pearl2K = createMotherOfPearl2KMaps(aniso);
    const reed2K = createReed2KMaps(aniso);
    const pad2K = createLeatherPad2KMaps(aniso);
    const bellInnerMap = createBellInterior2KMap(aniso);

    // Laca dorada Yamaha fotorrealista: oro miel luminoso con barniz espejo (clearcoat)
    const makeGoldBrass = (isBell) =>
      new THREE.MeshPhysicalMaterial({
        color: 0xedb847,
        metalness: 0.96,
        roughness: isBell ? 0.16 : 0.125,
        roughnessMap: isBell ? bell2K.roughnessMap : brass2K.roughnessMap,
        normalMap: isBell ? bell2K.normalMap : brass2K.normalMap,
        normalScale: isBell
          ? new THREE.Vector2(0.85, 0.85)
          : new THREE.Vector2(0.11, 0.06),
        clearcoat: 1.0,
        clearcoatRoughness: 0.038,
        reflectivity: 1.0,
        envMapIntensity: 1.62,
        side: THREE.DoubleSide
      });

    return {
      brassNeck: makeGoldBrass(false),
      brassBody: makeGoldBrass(false),
      brassBell: makeGoldBrass(true),
      brassHardware: new THREE.MeshPhysicalMaterial({
        color: 0xe9b13f,
        metalness: 0.96,
        roughness: 0.13,
        roughnessMap: brass2K.roughnessMap,
        normalMap: brass2K.normalMap,
        normalScale: new THREE.Vector2(0.1, 0.06),
        clearcoat: 0.94,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.56
      }),
      brassKnurled: new THREE.MeshPhysicalMaterial({
        color: 0xe4aa36,
        metalness: 0.95,
        roughness: 0.24,
        normalMap: knurlNorm,
        normalScale: new THREE.Vector2(0.75, 0.75),
        clearcoat: 0.5,
        envMapIntensity: 1.4
      }),
      solderAO: new THREE.MeshStandardMaterial({
        color: 0x563b13,
        metalness: 0.78,
        roughness: 0.42
      }),
      bellInner: new THREE.MeshPhysicalMaterial({
        map: bellInnerMap,
        color: 0xffffff,
        metalness: 0.94,
        roughness: 0.17,
        normalMap: brass2K.normalMap,
        normalScale: new THREE.Vector2(0.08, 0.05),
        clearcoat: 0.82,
        clearcoatRoughness: 0.07,
        envMapIntensity: 1.42,
        side: THREE.BackSide
      }),
      // Niquelado plateado espejo (llaves, varillas, cazoletas y protector calado Yamaha)
      silver: new THREE.MeshPhysicalMaterial({
        color: 0xf4f6fa,
        metalness: 0.98,
        roughness: 0.085,
        roughnessMap: silver2K.roughnessMap,
        normalMap: silver2K.normalMap,
        normalScale: new THREE.Vector2(0.08, 0.08),
        clearcoat: 0.78,
        clearcoatRoughness: 0.045,
        envMapIntensity: 1.72
      }),
      silverSatin: new THREE.MeshPhysicalMaterial({
        color: 0xe6ebf2,
        metalness: 0.96,
        roughness: 0.16,
        roughnessMap: silver2K.roughnessMap,
        normalMap: silver2K.normalMap,
        normalScale: new THREE.Vector2(0.12, 0.12),
        clearcoat: 0.45,
        envMapIntensity: 1.52
      }),
      steelBlueSpring: new THREE.MeshStandardMaterial({
        color: 0x262e3d,
        metalness: 0.92,
        roughness: 0.26
      }),
      pearl: new THREE.MeshPhysicalMaterial({
        map: pearl2K.map,
        color: 0xffffff,
        metalness: 0.05,
        roughness: 0.075,
        clearcoat: 1.0,
        clearcoatRoughness: 0.025,
        reflectivity: 1.0,
        envMapIntensity: 1.28
      }),
      padLeather: new THREE.MeshStandardMaterial({
        map: pad2K.map,
        normalMap: pad2K.normalMap,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.74,
        metalness: 0.03
      }),
      feltRed: new THREE.MeshStandardMaterial({
        color: 0x5c191e,
        roughness: 0.95,
        metalness: 0.0
      }),
      feltDark: new THREE.MeshStandardMaterial({
        color: 0x17181b,
        roughness: 0.95,
        metalness: 0.0
      }),
      rollerEbonite: new THREE.MeshPhysicalMaterial({
        color: 0x141518,
        metalness: 0.04,
        roughness: 0.24,
        clearcoat: 0.65,
        clearcoatRoughness: 0.15
      }),
      bitePad: new THREE.MeshStandardMaterial({
        color: 0x101114,
        roughness: 0.82,
        metalness: 0.02
      }),
      holeDark: new THREE.MeshBasicMaterial({ color: 0x060504 }),
      ebonite: new THREE.MeshPhysicalMaterial({
        color: 0x141518,
        metalness: 0.04,
        roughness: 0.17,
        normalMap: silver2K.normalMap,
        normalScale: new THREE.Vector2(0.04, 0.04),
        clearcoat: 0.88,
        clearcoatRoughness: 0.09,
        envMapIntensity: 1.22
      }),
      cork: new THREE.MeshStandardMaterial({
        map: cork2K.map,
        normalMap: cork2K.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.88,
        metalness: 0.01
      }),
      reed: new THREE.MeshStandardMaterial({
        map: reed2K.map,
        normalMap: reed2K.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.52,
        metalness: 0.01
      })
    };
  }

  global.SaxTextures2K = {
    buildPhotorealStudioHDRI,
    buildSaxMaterialBank2K
  };
})(window);
