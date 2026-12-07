/* ==========================================================================
   MOTOR DE TEXTURAS Y MATERIALES FOTORREALISTAS 2K (js/saxTextures2k.js)
   - Latón dorado laqueado completamente liso (sin ondulaciones ni "montañitas"),
     con micro-variación satinada suave de rugosidad y clearcoat equilibrado.
   - Grabado floral 2048×2048 de buril fino sobre fondo 100% plano en campana.
   - Entorno HDRI 2K de estudio difuso con transiciones suaves (sin bandas
     negras duras ni destellos quemados), fiel a fotografía profesional Yamaha.
   ========================================================================== */

(function (global) {
  function clampByte(v) {
    return v < 0 ? 0 : v > 255 ? 255 : v | 0;
  }

  // Convierte un campo de alturas Float32 [w*h] (0..1) en un Normal Map RGB limpio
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

  function hash2(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  /* ------------------------------------------------------------------------
     1. ENTORNO HDRI 2K DE ESTUDIO DIFUSO Y EQUILIBRADO (2048×1024)
     Elimina bandas negras agresivas y destellos quemados: envuelve el latón
     dorado y el plateado con degradados sedosos cálidos tipo caja difusora
     envolvente (soft tent) + calidez orgánica del estudio de los años 80.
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

      // Cúpula ambiental cálida y suave (sin negros puros que corten el dorado)
      const skyFloor = ctx.createLinearGradient(0, 0, 0, h);
      skyFloor.addColorStop(0.0, "#efe6d6");
      skyFloor.addColorStop(0.22, "#b89f82");
      skyFloor.addColorStop(0.46, "#695542");
      skyFloor.addColorStop(0.56, "#4d3e30");
      skyFloor.addColorStop(0.80, "#685039");
      skyFloor.addColorStop(1.0, "#3a2c20");
      ctx.fillStyle = skyFloor;
      ctx.fillRect(0, 0, w, h);

      // Integración muy suavizada del estudio años 80 para reflejos orgánicos sin ruido
      if (studioImg) {
        ctx.save();
        ctx.globalAlpha = 0.42;
        ctx.filter = "blur(14px) saturate(0.82) brightness(1.05)";
        ctx.drawImage(studioImg, 0, 40, w * 0.5, h - 80);
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(studioImg, 0, 40, w * 0.5, h - 80);
        ctx.restore();
      }

      // Sombras de volumen suaves en bronce cálido (dan tridimensionalidad sin contraste duro)
      const warmShades = [
        { x: 180, w: 190, a: 0.24 },
        { x: 640, w: 220, a: 0.22 },
        { x: 1180, w: 200, a: 0.20 },
        { x: 1650, w: 210, a: 0.22 }
      ];
      warmShades.forEach((f) => {
        const g = ctx.createLinearGradient(f.x, 0, f.x + f.w, 0);
        g.addColorStop(0, "rgba(42, 28, 16, 0)");
        g.addColorStop(0.5, `rgba(42, 28, 16, ${f.a})`);
        g.addColorStop(1, "rgba(42, 28, 16, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(f.x, 80, f.w, h - 160);
      });

      // Paneles difusores amplios y suaves (brillo sedoso, sin quemar a blanco puro)
      function softDiffuser(x, y, sw, sh, cCenter, cEdge) {
        const g = ctx.createLinearGradient(x, y, x + sw, y);
        g.addColorStop(0.0, "rgba(255,250,242,0)");
        g.addColorStop(0.24, cEdge);
        g.addColorStop(0.5, cCenter);
        g.addColorStop(0.76, cEdge);
        g.addColorStop(1.0, "rgba(255,250,242,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x, y, sw, sh);
      }

      softDiffuser(310, 40, 340, 860, "rgba(255, 248, 234, 0.62)", "rgba(248, 232, 206, 0.26)");
      softDiffuser(810, 50, 380, 840, "rgba(255, 251, 244, 0.58)", "rgba(242, 232, 214, 0.24)");
      softDiffuser(1350, 80, 320, 780, "rgba(252, 236, 208, 0.48)", "rgba(236, 208, 166, 0.20)");
      softDiffuser(1720, 60, 280, 800, "rgba(238, 244, 252, 0.44)", "rgba(218, 228, 242, 0.18)");

      // Luz cenital difusa suave
      const topGlow = ctx.createLinearGradient(0, 0, 0, 190);
      topGlow.addColorStop(0, "rgba(255, 250, 240, 0.52)");
      topGlow.addColorStop(1, "rgba(255, 250, 240, 0)");
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, w, 190);

      // Rebote dorado cálido inferior para que el codo jamás se vea negro por debajo
      const bottomAmber = ctx.createLinearGradient(0, h - 260, 0, h);
      bottomAmber.addColorStop(0, "rgba(218, 164, 88, 0)");
      bottomAmber.addColorStop(0.65, "rgba(218, 164, 88, 0.26)");
      bottomAmber.addColorStop(1, "rgba(110, 74, 34, 0.34)");
      ctx.fillStyle = bottomAmber;
      ctx.fillRect(0, h - 260, w, 260);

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
     2. RUGOSIDAD ULTRA-LISA DE LATÓN DORADO LAQUEADO (sin mapa normal rugoso!)
     En un saxofón real laqueado la superficie es totalmente lisa al espejo
     suave: usamos una variación imperceptible de rugosidad (sin relieve ni
     "montañitas" artificiales) para un brillo dorado sedoso y continuo.
     ------------------------------------------------------------------------ */
  function createSmoothLacquerRoughnessMap(aniso, baseByte, spreadByte) {
    const size = 512;
    const cRough = document.createElement("canvas");
    cRough.width = size;
    cRough.height = size;
    const ctxR = cRough.getContext("2d");

    const g = ctxR.createLinearGradient(0, 0, 0, size);
    const vMin = clampByte(baseByte - spreadByte);
    const vMid = clampByte(baseByte);
    const vMax = clampByte(baseByte + spreadByte);
    g.addColorStop(0.0, `rgb(${vMid},${vMid},${vMid})`);
    g.addColorStop(0.32, `rgb(${vMin},${vMin},${vMin})`);
    g.addColorStop(0.68, `rgb(${vMax},${vMax},${vMax})`);
    g.addColorStop(1.0, `rgb(${vMid},${vMid},${vMid})`);
    ctxR.fillStyle = g;
    ctxR.fillRect(0, 0, size, size);

    return makeTexture(cRough, aniso, 1, 2, false);
  }

  /* ------------------------------------------------------------------------
     3. GRABADO FLORAL FINO 2048×2048 EN LA CAMPANA (SOBRE FONDO 100% LISO)
     Fondo completamente plano (#d0d0d0 sin ondas ni ruido de fondo) para que
     el latón de la campana luzca perfectamente liso y únicamente aparezcan
     los trazos delicados del burilado floral tradicional.
     ------------------------------------------------------------------------ */
  function createBellEngraving2KMaps(aniso) {
    const size = 2048;
    const cHeight = document.createElement("canvas");
    cHeight.width = size;
    cHeight.height = size;
    const ctx = cHeight.getContext("2d");

    // Fondo 100% uniforme y plano: cero ruido, cero ondas, cero montañitas
    ctx.fillStyle = "#d0d0d0";
    ctx.fillRect(0, 0, size, size);

    function drawFloralMotif(targetCtx, mainColor, fineColor, widthScale) {
      targetCtx.save();
      targetCtx.translate(size * 0.50, size * 0.66);
      targetCtx.lineCap = "round";
      targetCtx.lineJoin = "round";

      // Tallo principal curvo elegante
      targetCtx.strokeStyle = mainColor;
      targetCtx.lineWidth = 4.2 * widthScale;
      targetCtx.beginPath();
      targetCtx.moveTo(0, 420);
      targetCtx.bezierCurveTo(-145, 220, 145, -60, -24, -440);
      targetCtx.stroke();

      targetCtx.strokeStyle = fineColor;
      targetCtx.lineWidth = 2.1 * widthScale;
      targetCtx.beginPath();
      targetCtx.moveTo(12, 404);
      targetCtx.bezierCurveTo(-125, 214, 162, -52, -10, -424);
      targetCtx.stroke();

      // Hojas de acanto finas con líneas de buril delicadas
      const leaves = [
        { x: -68, y: 245, r: 108, a: -0.72 },
        { x: 74, y: 96, r: 120, a: 0.66 },
        { x: -64, y: -82, r: 102, a: -0.60 },
        { x: 54, y: -242, r: 88, a: 0.52 },
        { x: -40, y: -342, r: 64, a: -0.44 }
      ];

      leaves.forEach((lf) => {
        targetCtx.save();
        targetCtx.translate(lf.x, lf.y);
        targetCtx.rotate(lf.a);

        targetCtx.strokeStyle = mainColor;
        targetCtx.lineWidth = 3.4 * widthScale;
        targetCtx.beginPath();
        targetCtx.ellipse(0, 0, lf.r, lf.r * 0.36, 0, 0, Math.PI * 2);
        targetCtx.stroke();

        targetCtx.strokeStyle = fineColor;
        targetCtx.lineWidth = 1.8 * widthScale;
        targetCtx.beginPath();
        targetCtx.moveTo(-lf.r * 0.85, 0);
        targetCtx.lineTo(lf.r * 0.85, 0);
        targetCtx.stroke();

        for (let s = -0.65; s <= 0.65; s += 0.2) {
          targetCtx.beginPath();
          targetCtx.moveTo(lf.r * s, 0);
          targetCtx.lineTo(lf.r * (s + 0.12), lf.r * 0.28);
          targetCtx.moveTo(lf.r * s, 0);
          targetCtx.lineTo(lf.r * (s + 0.12), -lf.r * 0.28);
          targetCtx.stroke();
        }
        targetCtx.restore();
      });

      // Flor superior fina de 8 pétalos
      for (let k = 0; k < 8; k++) {
        targetCtx.save();
        targetCtx.translate(-20, -424);
        targetCtx.rotate((k * Math.PI) / 4);
        targetCtx.strokeStyle = mainColor;
        targetCtx.lineWidth = 3.0 * widthScale;
        targetCtx.beginPath();
        targetCtx.ellipse(46, 0, 44, 16, 0, 0, Math.PI * 2);
        targetCtx.stroke();
        targetCtx.restore();
      }

      // Volutas secundarias muy delicadas
      targetCtx.strokeStyle = fineColor;
      targetCtx.lineWidth = 2.4 * widthScale;
      [
        [-152, 130, 42],
        [152, -26, 38],
        [-134, -196, 34],
        [110, -330, 28]
      ].forEach((sp) => {
        targetCtx.beginPath();
        targetCtx.arc(sp[0], sp[1], sp[2], 0.18, Math.PI * 1.75);
        targetCtx.stroke();
      });

      targetCtx.restore();
    }

    ctx.save();
    ctx.filter = "blur(0.7px)";
    drawFloralMotif(ctx, "#5c5c5c", "#8a8a8a", 1.0);
    ctx.restore();

    const src = ctx.getImageData(0, 0, size, size).data;
    const hField = new Float32Array(size * size);
    for (let i = 0, n = size * size; i < n; i++) {
      // Sin ruido de fondo: exactamente plano donde no hay grabado
      hField[i] = src[i * 4] / 255;
    }
    const cNormal = heightFieldToNormalCanvas(hField, size, size, 1.45, true);

    // Rugosidad uniforme suave (#343434 ≈ 0.20) y surco satinado (#727272)
    const cRough = document.createElement("canvas");
    cRough.width = size;
    cRough.height = size;
    const ctxR = cRough.getContext("2d");
    ctxR.fillStyle = "#343434";
    ctxR.fillRect(0, 0, size, size);
    drawFloralMotif(ctxR, "#7c7c7c", "#626262", 1.05);

    return {
      normalMap: makeTexture(cNormal, aniso, 1, 1, false),
      roughnessMap: makeTexture(cRough, aniso, 1, 1, false)
    };
  }

  /* ------------------------------------------------------------------------
     4. MOLETEADO EN DIAMANTE (solo para cabezas de tornillos)
     ------------------------------------------------------------------------ */
  function createKnurlNormalMap(aniso) {
    const w = 256;
    const h = 128;
    const height = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const d1 = Math.sin((x + y) * 0.785);
        const d2 = Math.sin((x - y) * 0.785);
        height[y * w + x] = 0.5 + d1 * d2 * 0.42;
      }
    }
    const cNorm = heightFieldToNormalCanvas(height, w, h, 2.2, true);
    return makeTexture(cNorm, aniso, 4, 1, false);
  }

  /* ------------------------------------------------------------------------
     5. CORCHO NATURAL CELULAR 2K (1024×1024 Albedo + Normal suave)
     ------------------------------------------------------------------------ */
  function createCork2KMaps(aniso) {
    const size = 1024;
    const cCol = document.createElement("canvas");
    const cH = document.createElement("canvas");
    cCol.width = cH.width = size;
    cCol.height = cH.height = size;
    const ctxC = cCol.getContext("2d");
    const ctxH = cH.getContext("2d");

    ctxC.fillStyle = "#c79a69";
    ctxC.fillRect(0, 0, size, size);
    ctxH.fillStyle = "#d8d8d8";
    ctxH.fillRect(0, 0, size, size);

    for (let i = 0; i < 70; i++) {
      const cx = Math.random() * size;
      const cy = Math.random() * size;
      const r = 30 + Math.random() * 85;
      const g = ctxC.createRadialGradient(cx, cy, 4, cx, cy, r);
      g.addColorStop(0, i % 2 === 0 ? "rgba(218,180,136,0.2)" : "rgba(154,108,64,0.16)");
      g.addColorStop(1, "rgba(199,154,105,0)");
      ctxC.fillStyle = g;
      ctxC.beginPath();
      ctxC.arc(cx, cy, r, 0, Math.PI * 2);
      ctxC.fill();
    }

    for (let i = 0; i < 8200; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const w = 1.5 + Math.random() * 10;
      const h = 1.0 + Math.random() * 3.8;
      const ang = (Math.random() - 0.5) * 0.32;
      const isDeepPore = Math.random() > 0.5;

      ctxC.save();
      ctxC.translate(x, y);
      ctxC.rotate(ang);
      ctxC.fillStyle = isDeepPore
        ? `rgba(82, 46, 20, ${0.24 + Math.random() * 0.44})`
        : `rgba(234, 204, 164, ${0.2 + Math.random() * 0.26})`;
      ctxC.beginPath();
      ctxC.ellipse(0, 0, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
      ctxC.fill();
      ctxC.restore();

      if (isDeepPore) {
        ctxH.save();
        ctxH.translate(x, y);
        ctxH.rotate(ang);
        ctxH.fillStyle = `rgba(42, 42, 42, ${0.32 + Math.random() * 0.4})`;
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
    const cNorm = heightFieldToNormalCanvas(hField, size, size, 2.2, true);

    return {
      map: makeTexture(cCol, aniso, 1, 1, true),
      normalMap: makeTexture(cNorm, aniso, 1, 1, false)
    };
  }

  /* ------------------------------------------------------------------------
     6. NÁCAR NATURAL IRIDISCENTE 1K (liso y nacarado suave)
     ------------------------------------------------------------------------ */
  function createMotherOfPearl2KMaps(aniso) {
    const size = 1024;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");

    const base = ctx.createRadialGradient(size * 0.38, size * 0.36, 30, size * 0.5, size * 0.5, size * 0.54);
    base.addColorStop(0.0, "#fcfbf8");
    base.addColorStop(0.4, "#f4f1ea");
    base.addColorStop(0.7, "#e8ebef");
    base.addColorStop(0.88, "#efe7ec");
    base.addColorStop(1.0, "#d7d0c4");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 54; i++) {
      ctx.save();
      ctx.filter = "blur(7px)";
      ctx.strokeStyle =
        i % 3 === 0
          ? "rgba(255,255,255,0.42)"
          : i % 3 === 1
            ? "rgba(202,226,236,0.22)"
            : "rgba(236,214,226,0.18)";
      ctx.lineWidth = 6 + Math.random() * 14;
      ctx.beginPath();
      ctx.arc(
        size * 0.5 + (Math.random() - 0.5) * 240,
        size * 0.5 + (Math.random() - 0.5) * 240,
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
     7. CAÑA ARUNDO DONAX + ZAPATILLAS DE CUERO PLISADO + INTERIOR CAMPANA
     ------------------------------------------------------------------------ */
  function createReed2KMaps(aniso) {
    const w = 1024;
    const h = 512;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");

    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0.0, "#a87d38");
    g.addColorStop(0.34, "#c89e56");
    g.addColorStop(0.44, "#dfc284");
    g.addColorStop(0.78, "#eedba8");
    g.addColorStop(1.0, "#f6ecca");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const hField = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const fiber = Math.sin(y * 0.85) * 0.28 + (hash2(y, 9.1) - 0.5) * 0.3;
      ctx.fillStyle =
        fiber > 0 ? `rgba(255,248,225,${fiber * 0.18})` : `rgba(108,70,22,${-fiber * 0.2})`;
      ctx.fillRect(0, y, w, 1);
      for (let x = 0; x < w; x++) {
        hField[y * w + x] = 0.5 + fiber * (x < w * 0.38 ? 0.2 : 0.1);
      }
    }

    ctx.strokeStyle = "rgba(116, 74, 24, 0.32)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w * 0.32, h * 0.5, h * 0.56, -Math.PI * 0.44, Math.PI * 0.44);
    ctx.stroke();

    const cNorm = heightFieldToNormalCanvas(hField, w, h, 1.3, false);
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
    g.addColorStop(0.0, "#9c643c");
    g.addColorStop(0.68, "#82502c");
    g.addColorStop(0.9, "#683c1e");
    g.addColorStop(1.0, "#4e2a14");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    const hField = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - 256;
        const dy = y - 256;
        const r = Math.hypot(dx, dy) / 256;
        const ang = Math.atan2(dy, dx);
        const pleats = Math.sin(ang * 42) * Math.max(0, (r - 0.38) * 0.26);
        const toneHoleSeat = -Math.exp(-Math.pow((r - 0.78) * 18, 2)) * 0.3;
        hField[y * size + x] = 0.5 + pleats + toneHoleSeat;
      }
    }

    ctx.strokeStyle = "rgba(40, 20, 8, 0.3)";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(256, 256, 256 * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    const cNorm = heightFieldToNormalCanvas(hField, size, size, 1.8, false);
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
    g.addColorStop(0.0, "#3a1e07");
    g.addColorStop(0.28, "#7e4814");
    g.addColorStop(0.62, "#c68732");
    g.addColorStop(0.88, "#e6b858");
    g.addColorStop(1.0, "#f2cf7c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 1024);
    return makeTexture(c, aniso, 1, 1, true);
  }

  /* ------------------------------------------------------------------------
     8. BANCO DE MATERIALES PBR 2K CALIBRADO (LISO + BRILLO SEDOSO SUAVE)
     ------------------------------------------------------------------------ */
  function buildSaxMaterialBank2K(aniso) {
    const smoothBrassRough = createSmoothLacquerRoughnessMap(aniso, 52, 5);
    const smoothSilverRough = createSmoothLacquerRoughnessMap(aniso, 42, 4);
    const bell2K = createBellEngraving2KMaps(aniso);
    const knurlNorm = createKnurlNormalMap(aniso);
    const cork2K = createCork2KMaps(aniso);
    const pearl2K = createMotherOfPearl2KMaps(aniso);
    const reed2K = createReed2KMaps(aniso);
    const pad2K = createLeatherPad2KMaps(aniso);
    const bellInnerMap = createBellInterior2KMap(aniso);

    // Latón dorado liso y sedoso: cero normalMap ondulado en tubos lisos,
    // brillo dorado miel cálido suave y elegante (sin destellos quemados).
    const makeGoldBrass = (isBell) =>
      new THREE.MeshPhysicalMaterial({
        color: 0xe6ba58,
        metalness: 0.90,
        roughness: isBell ? 0.21 : 0.195,
        roughnessMap: isBell ? bell2K.roughnessMap : smoothBrassRough,
        normalMap: isBell ? bell2K.normalMap : null,
        normalScale: isBell ? new THREE.Vector2(0.24, 0.24) : new THREE.Vector2(0, 0),
        clearcoat: 0.68,
        clearcoatRoughness: 0.12,
        reflectivity: 0.85,
        envMapIntensity: 1.08,
        side: THREE.DoubleSide
      });

    return {
      brassNeck: makeGoldBrass(false),
      brassBody: makeGoldBrass(false),
      brassBell: makeGoldBrass(true),
      brassHardware: new THREE.MeshPhysicalMaterial({
        color: 0xe2b450,
        metalness: 0.90,
        roughness: 0.21,
        roughnessMap: smoothBrassRough,
        clearcoat: 0.62,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.04
      }),
      brassKnurled: new THREE.MeshPhysicalMaterial({
        color: 0xdca944,
        metalness: 0.89,
        roughness: 0.28,
        normalMap: knurlNorm,
        normalScale: new THREE.Vector2(0.58, 0.58),
        clearcoat: 0.35,
        envMapIntensity: 1.0
      }),
      solderAO: new THREE.MeshStandardMaterial({
        color: 0x6c4c1e,
        metalness: 0.72,
        roughness: 0.44
      }),
      bellInner: new THREE.MeshPhysicalMaterial({
        map: bellInnerMap,
        color: 0xffffff,
        metalness: 0.86,
        roughness: 0.23,
        roughnessMap: smoothBrassRough,
        clearcoat: 0.52,
        clearcoatRoughness: 0.15,
        envMapIntensity: 1.05,
        side: THREE.BackSide
      }),
      // Niquelado plateado completamente liso y satinado-brillante suave
      silver: new THREE.MeshPhysicalMaterial({
        color: 0xe8edf3,
        metalness: 0.91,
        roughness: 0.175,
        roughnessMap: smoothSilverRough,
        clearcoat: 0.46,
        clearcoatRoughness: 0.11,
        envMapIntensity: 1.12
      }),
      silverSatin: new THREE.MeshPhysicalMaterial({
        color: 0xdde3eb,
        metalness: 0.88,
        roughness: 0.24,
        roughnessMap: smoothSilverRough,
        clearcoat: 0.3,
        envMapIntensity: 1.02
      }),
      steelBlueSpring: new THREE.MeshStandardMaterial({
        color: 0x2c3546,
        metalness: 0.86,
        roughness: 0.32
      }),
      pearl: new THREE.MeshPhysicalMaterial({
        map: pearl2K.map,
        color: 0xffffff,
        metalness: 0.04,
        roughness: 0.14,
        clearcoat: 0.75,
        clearcoatRoughness: 0.08,
        reflectivity: 0.85,
        envMapIntensity: 0.98
      }),
      padLeather: new THREE.MeshStandardMaterial({
        map: pad2K.map,
        normalMap: pad2K.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.76,
        metalness: 0.02
      }),
      feltRed: new THREE.MeshStandardMaterial({
        color: 0x621c22,
        roughness: 0.94,
        metalness: 0.0
      }),
      feltDark: new THREE.MeshStandardMaterial({
        color: 0x1b1d22,
        roughness: 0.94,
        metalness: 0.0
      }),
      rollerEbonite: new THREE.MeshPhysicalMaterial({
        color: 0x181a1f,
        metalness: 0.04,
        roughness: 0.28,
        clearcoat: 0.45,
        clearcoatRoughness: 0.18
      }),
      bitePad: new THREE.MeshStandardMaterial({
        color: 0x14161a,
        roughness: 0.82,
        metalness: 0.02
      }),
      holeDark: new THREE.MeshBasicMaterial({ color: 0x0b0908 }),
      ebonite: new THREE.MeshPhysicalMaterial({
        color: 0x18191d,
        metalness: 0.04,
        roughness: 0.22,
        clearcoat: 0.62,
        clearcoatRoughness: 0.14,
        envMapIntensity: 0.95
      }),
      cork: new THREE.MeshStandardMaterial({
        map: cork2K.map,
        normalMap: cork2K.normalMap,
        normalScale: new THREE.Vector2(0.6, 0.6),
        roughness: 0.88,
        metalness: 0.01
      }),
      reed: new THREE.MeshStandardMaterial({
        map: reed2K.map,
        normalMap: reed2K.normalMap,
        normalScale: new THREE.Vector2(0.32, 0.32),
        roughness: 0.56,
        metalness: 0.01
      })
    };
  }

  global.SaxTextures2K = {
    buildPhotorealStudioHDRI,
    buildSaxMaterialBank2K
  };
})(window);
