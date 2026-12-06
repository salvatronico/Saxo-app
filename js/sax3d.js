/* ==========================================================================
   SAXOFÓN ALTO HIPERREALISTA (js/sax3d.js)
   - Iluminación y reflejos suaves tipo Unreal Engine (ACES Filmic + entorno
     real de estudio de música años 80 con lámparas cálidas).
   - Texturas PBR HD (1024px): latón microcepillado, grabado floral fino en
     campana, niquelado satinado, nácar iridiscente, corcho poroso, veta de
     caña y zapatillas de cuero.
   - Geometría matemáticamente libre de superposiciones: cada poste, varilla,
     llave auxiliar, protector y la unión tudel-corcho-boquilla se calculan
     estrictamente desde la superficie exterior del tubo.
   - Flujo de aire como viento celeste muy clarito y continuo (cintas suaves
     de corriente de aire, sin bolitas brillantes).
   ========================================================================== */

(function (global) {
  /* ------------------------------------------------------------------------
     1. TUBO CÓNICO PLANO SIN TORSIÓN (alta malla para reflejos fluidos)
     ------------------------------------------------------------------------ */
  function createConicalTube(curve, tubularSegments, radialSegments, radiusFn) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const zAxis = new THREE.Vector3(0, 0, 1);

    for (let i = 0; i <= tubularSegments; i++) {
      const t = i / tubularSegments;
      const center = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();
      const normal = new THREE.Vector3().crossVectors(zAxis, tangent).normalize();
      const radius = radiusFn(t);

      for (let j = 0; j <= radialSegments; j++) {
        const u = j / radialSegments;
        const theta = u * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        const nx = cosT * normal.x + sinT * zAxis.x;
        const ny = cosT * normal.y + sinT * zAxis.y;
        const nz = cosT * normal.z + sinT * zAxis.z;

        positions.push(
          center.x + radius * nx,
          center.y + radius * ny,
          center.z + radius * nz
        );
        normals.push(nx, ny, nz);
        uvs.push(u, t);
      }
    }

    const row = radialSegments + 1;
    for (let i = 0; i < tubularSegments; i++) {
      for (let j = 0; j < radialSegments; j++) {
        const a = i * row + j;
        const b = (i + 1) * row + j;
        const c = (i + 1) * row + (j + 1);
        const d = i * row + (j + 1);
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  /* ------------------------------------------------------------------------
     2. ENTORNO DE REFLEJOS DEL ESTUDIO AÑOS 80 (iluminación cinematográfica
        suave, menos saturada, basada en la fotografía real del estudio)
     ------------------------------------------------------------------------ */
  function buildStudioEnvironment(renderer, onReady) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    // Respaldo inmediato (estudio cálido madera + lámparas suaves) mientras carga la imagen
    function makeEquirectFromSource(img) {
      const w = 1024;
      const h = 512;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");

      // Techo cálido suave + piso de madera profunda (iluminación global suave tipo Lumen)
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0.0, "#d8c5a8");
      bg.addColorStop(0.22, "#74593e");
      bg.addColorStop(0.5, "#33251b");
      bg.addColorStop(0.8, "#261b12");
      bg.addColorStop(1.0, "#140e0a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      if (img) {
        // Dibujamos la foto real del estudio espejada suavemente para formar una esfera continua
        ctx.save();
        ctx.filter = "blur(2px) saturate(0.78) brightness(0.95)";
        ctx.drawImage(img, 0, 48, w * 0.5, h - 96);
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 48, w * 0.5, h - 96);
        ctx.restore();
      }

      // Lámparas cálidas difusas (lámpara de pie izquierda + lámparas de mesa) + luz neutra suave
      function softLamp(cx, cy, r, color) {
        const g = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
        g.addColorStop(0, color);
        g.addColorStop(0.45, "rgba(255, 228, 184, 0.38)");
        g.addColorStop(1, "rgba(255, 228, 184, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      softLamp(135, 230, 120, "rgba(255, 236, 200, 0.92)");
      softLamp(485, 255, 95, "rgba(255, 226, 178, 0.78)");
      softLamp(820, 240, 110, "rgba(255, 232, 192, 0.84)");
      // Ventana / rebote neutro superior para dar definición limpia a las llaves plateadas
      softLamp(320, 95, 140, "rgba(240, 244, 250, 0.52)");
      softLamp(710, 95, 130, "rgba(240, 244, 250, 0.48)");

      const tex = new THREE.CanvasTexture(canvas);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.encoding = THREE.sRGBEncoding;
      const envRT = pmrem.fromEquirectangular(tex);
      tex.dispose();
      return envRT.texture;
    }

    // Aplicamos inmediatamente el entorno suave y luego lo enriquecemos con la fotografía real
    onReady(makeEquirectFromSource(null));

    if (global.STUDIO_ENV_DATA_URI) {
      const img = new Image();
      img.onload = () => {
        onReady(makeEquirectFromSource(img));
        pmrem.dispose();
      };
      img.src = global.STUDIO_ENV_DATA_URI;
    } else {
      pmrem.dispose();
    }
  }

  /* ------------------------------------------------------------------------
     3. TEXTURAS PBR DE ALTA DEFINICIÓN (1024px / 512px) + ANISOTROPÍA
     ------------------------------------------------------------------------ */
  function configureTex(tex, aniso, rx, ry) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    if (rx && ry) tex.repeat.set(rx, ry);
    if (aniso) tex.anisotropy = aniso;
    return tex;
  }

  function createBrassSurfaceMaps(aniso) {
    const size = 1024;
    const cRough = document.createElement("canvas");
    cRough.width = size;
    cRough.height = size;
    const ctxR = cRough.getContext("2d");

    // Base pulida (~0.16 roughness) con sutil variación orgánica de pulido manual
    ctxR.fillStyle = "#292929";
    ctxR.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y++) {
      const band = Math.sin(y * 0.08) * 5 + Math.sin(y * 0.37) * 3;
      const v = Math.max(18, Math.min(62, Math.round(36 + band + Math.random() * 8)));
      ctxR.fillStyle = `rgb(${v},${v},${v})`;
      ctxR.fillRect(0, y, size, 1);
    }

    // Micro-trazos finísimos de torno y pulido sobre el latón
    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const len = 24 + Math.random() * 96;
      ctxR.fillStyle =
        Math.random() > 0.5 ? "rgba(74,74,74,0.12)" : "rgba(16,16,16,0.13)";
      ctxR.fillRect(x, y, len, 1);
    }

    // Nubes suaves de variación especular (evitan aspecto uniforme de render digital)
    for (let i = 0; i < 48; i++) {
      const cx = Math.random() * size;
      const cy = Math.random() * size;
      const r = 40 + Math.random() * 110;
      const g = ctxR.createRadialGradient(cx, cy, 4, cx, cy, r);
      const tone = Math.random() > 0.5 ? "rgba(56,56,56,0.09)" : "rgba(20,20,20,0.09)";
      g.addColorStop(0, tone);
      g.addColorStop(1, "rgba(40,40,40,0)");
      ctxR.fillStyle = g;
      ctxR.beginPath();
      ctxR.arc(cx, cy, r, 0, Math.PI * 2);
      ctxR.fill();
    }

    const roughnessMap = configureTex(new THREE.CanvasTexture(cRough), aniso, 2, 4);
    return { roughnessMap, bumpMap: roughnessMap };
  }

  // Doble mapa HD sincronizado (relieve + rugosidad satinada) para el grabado floral de la campana
  function createBellEngravingMaps(aniso) {
    const size = 1024;
    const cBump = document.createElement("canvas");
    const cRough = document.createElement("canvas");
    cBump.width = cRough.width = size;
    cBump.height = cRough.height = size;
    const ctxB = cBump.getContext("2d");
    const ctxR = cRough.getContext("2d");

    ctxB.fillStyle = "#808080";
    ctxB.fillRect(0, 0, size, size);

    ctxR.fillStyle = "#262626"; // Laca brillante alrededor del grabado
    ctxR.fillRect(0, 0, size, size);

    function drawEngraving(ctx, strokeMain, strokeFine) {
      ctx.save();
      ctx.translate(512, 670);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Tallo principal acanto con doble surco de buril
      ctx.strokeStyle = strokeMain;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 240);
      ctx.bezierCurveTo(-84, 130, 82, -35, -16, -245);
      ctx.stroke();

      ctx.strokeStyle = strokeFine;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(7, 232);
      ctx.bezierCurveTo(-72, 128, 92, -32, -8, -238);
      ctx.stroke();

      // Hojas de acanto con sombreado fino tipo burilado japonés/francés
      const leaves = [
        { x: -38, y: 138, r: 62, a: -0.74 },
        { x: 42, y: 54, r: 70, a: 0.68 },
        { x: -36, y: -44, r: 58, a: -0.62 },
        { x: 30, y: -136, r: 50, a: 0.54 },
        { x: -24, y: -190, r: 36, a: -0.45 }
      ];
      leaves.forEach((m) => {
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.a);

        ctx.strokeStyle = strokeMain;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, m.r, m.r * 0.4, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Nervadura central y finas estrías de sombreado
        ctx.strokeStyle = strokeFine;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-m.r * 0.88, 0);
        ctx.lineTo(m.r * 0.88, 0);
        ctx.stroke();

        for (let s = -0.6; s <= 0.6; s += 0.24) {
          ctx.beginPath();
          ctx.moveTo(m.r * s, 0);
          ctx.lineTo(m.r * (s + 0.14), m.r * 0.28);
          ctx.moveTo(m.r * s, 0);
          ctx.lineTo(m.r * (s + 0.14), -m.r * 0.28);
          ctx.stroke();
        }
        ctx.restore();
      });

      // Flor superior ornamental + volutas finas
      for (let k = 0; k < 8; k++) {
        ctx.save();
        ctx.translate(-12, -232);
        ctx.rotate((k * Math.PI) / 4);
        ctx.strokeStyle = strokeMain;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(26, 0, 26, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Filigrana de espirales laterales
      ctx.strokeStyle = strokeFine;
      ctx.lineWidth = 1.8;
      [
        [-88, 70, 24],
        [86, -15, 22],
        [-76, -110, 18]
      ].forEach((sp) => {
        ctx.beginPath();
        ctx.arc(sp[0], sp[1], sp[2], 0.2, Math.PI * 1.75);
        ctx.stroke();
      });

      ctx.restore();
    }

    // Relieve tallado (claro sobre gris 128) + rugosidad satinada (latón sin laca en el surco)
    drawEngraving(ctxB, "#dcdcdc", "#b8b8b8");
    drawEngraving(ctxR, "#9e9e9e", "#767676");

    return {
      bumpMap: configureTex(new THREE.CanvasTexture(cBump), aniso, 1, 1),
      roughnessMap: configureTex(new THREE.CanvasTexture(cRough), aniso, 1, 1)
    };
  }

  // Microcepillado direccional metálico para llaves y protectores plateados
  function createSilverBrushedMap(aniso) {
    const size = 512;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#222222";
    ctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y++) {
      const v = 26 + Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 1);
    }
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = "rgba(80,80,80,0.12)";
      ctx.fillRect(Math.random() * size, Math.random() * size, 30 + Math.random() * 80, 1);
    }

    return configureTex(new THREE.CanvasTexture(c), aniso, 2, 2);
  }

  // Profundidad cobrizo-dorada cálida para el interior de la campana
  function createBellInteriorTexture(aniso) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, "#4e2a0c"); // Garganta interna profunda en sombra cálida
    g.addColorStop(0.45, "#a6621c");
    g.addColorStop(0.82, "#d89c3e");
    g.addColorStop(1.0, "#e8c474"); // Borde luminoso hacia la boca
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 512);
    const tex = new THREE.CanvasTexture(c);
    if (aniso) tex.anisotropy = aniso;
    return tex;
  }

  function createPearlTexture(aniso) {
    const size = 512;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");

    const g = ctx.createRadialGradient(190, 175, 22, 256, 256, 270);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.32, "#f6f2ea");
    g.addColorStop(0.58, "#e6eef2");
    g.addColorStop(0.78, "#f3e8ef");
    g.addColorStop(1, "#cbc4b4");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 42; i++) {
      ctx.strokeStyle =
        i % 3 === 0
          ? "rgba(255,255,255,0.42)"
          : i % 3 === 1
            ? "rgba(202,224,236,0.22)"
            : "rgba(236,214,226,0.18)";
      ctx.lineWidth = 4 + Math.random() * 9;
      ctx.beginPath();
      ctx.arc(
        256 + (Math.random() - 0.5) * 140,
        256 + (Math.random() - 0.5) * 140,
        32 + i * 7,
        0,
        Math.PI * 1.45
      );
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    if (aniso) tex.anisotropy = aniso;
    return tex;
  }

  function createCorkMaps(aniso) {
    const size = 512;
    const cColor = document.createElement("canvas");
    const cBump = document.createElement("canvas");
    cColor.width = cBump.width = size;
    cColor.height = cBump.height = size;
    const ctxC = cColor.getContext("2d");
    const ctxB = cBump.getContext("2d");

    ctxC.fillStyle = "#b88a59";
    ctxC.fillRect(0, 0, size, size);
    ctxB.fillStyle = "#969696";
    ctxB.fillRect(0, 0, size, size);

    for (let i = 0; i < 5200; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const w = 1.5 + Math.random() * 9;
      const h = 1 + Math.random() * 4;
      const isPore = Math.random() > 0.44;

      ctxC.fillStyle = isPore
        ? `rgba(64, 36, 14, ${0.22 + Math.random() * 0.42})`
        : `rgba(228, 196, 152, ${0.18 + Math.random() * 0.28})`;
      ctxC.fillRect(x, y, w, h);

      ctxB.fillStyle = isPore ? "rgba(25,25,25,0.55)" : "rgba(215,215,215,0.35)";
      ctxB.fillRect(x, y, w, h);
    }

    return {
      map: configureTex(new THREE.CanvasTexture(cColor), aniso, 1, 1),
      bumpMap: configureTex(new THREE.CanvasTexture(cBump), aniso, 1, 1)
    };
  }

  function createReedTexture(aniso) {
    const size = 512;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");

    // Corteza dorada en la base -> rebaje más pálido y translúcido hacia la punta vibrante
    const g = ctx.createLinearGradient(0, 0, size, 0);
    g.addColorStop(0.0, "#b98e46");
    g.addColorStop(0.38, "#d4ae66");
    g.addColorStop(0.72, "#e8d29c");
    g.addColorStop(1.0, "#f2e4bd");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Arco de rebaje característico de una caña de saxofón
    ctx.strokeStyle = "rgba(128, 86, 32, 0.24)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(size * 0.36, size * 0.5, size * 0.42, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    for (let y = 0; y < size; y += 2) {
      ctx.fillStyle =
        y % 4 === 0 ? "rgba(110, 72, 24, 0.16)" : "rgba(255, 248, 224, 0.2)";
      ctx.fillRect(0, y, size, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    if (aniso) tex.anisotropy = aniso;
    return tex;
  }

  // Zapatillas de cuero granulado con pliegues radiales reales hacia el resonador central
  function createLeatherTexture(aniso) {
    const size = 512;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");

    const g = ctx.createRadialGradient(256, 256, 40, 256, 256, 256);
    g.addColorStop(0, "#8f5932");
    g.addColorStop(0.7, "#7c4b28");
    g.addColorStop(1, "#5c3419");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Pliegues radiales del cuero tensado alrededor de la zapatilla
    ctx.strokeStyle = "rgba(42, 20, 8, 0.24)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(ang) * 90, 256 + Math.sin(ang) * 90);
      ctx.lineTo(256 + Math.cos(ang) * 252, 256 + Math.sin(ang) * 252);
      ctx.stroke();
    }

    for (let i = 0; i < 4200; i++) {
      ctx.fillStyle =
        Math.random() > 0.5 ? "rgba(44,22,8,0.24)" : "rgba(176,124,80,0.18)";
      ctx.fillRect(Math.random() * size, Math.random() * size, 2.5, 2.5);
    }
    const tex = new THREE.CanvasTexture(c);
    if (aniso) tex.anisotropy = aniso;
    return tex;
  }

  // Textura translúcida y etérea para las cintas de viento celeste muy clarito
  function createWindRibbonTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 512, 128);

    // Múltiples trazos suaves y alargados de viento translúcido (sin puntos)
    const streaks = [
      { x: 10, y: 64, len: 210, h: 38, a: 0.72 },
      { x: 250, y: 42, len: 190, h: 26, a: 0.56 },
      { x: 140, y: 84, len: 240, h: 28, a: 0.52 },
      { x: 340, y: 68, len: 160, h: 32, a: 0.62 }
    ];

    streaks.forEach((s) => {
      const grad = ctx.createLinearGradient(s.x, 0, s.x + s.len, 0);
      grad.addColorStop(0.0, "rgba(218, 245, 255, 0)");
      grad.addColorStop(0.28, `rgba(210, 242, 255, ${s.a})`);
      grad.addColorStop(0.65, `rgba(238, 251, 255, ${s.a * 0.92})`);
      grad.addColorStop(1.0, "rgba(218, 245, 255, 0)");

      ctx.save();
      ctx.filter = "blur(6px)";
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(s.x + s.len * 0.5, s.y, s.len * 0.5, s.h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  /* ------------------------------------------------------------------------
     4. CLASE PRINCIPAL: Saxo3D
     ------------------------------------------------------------------------ */
  class Saxo3D {
    constructor(container, callbacks) {
      this.container = container;
      this.callbacks = callbacks || {};

      this.defaultCamera = this._computeDefaultCamera();
      this.cameraState = Object.assign({}, this.defaultCamera);
      this.targetCamera = Object.assign({}, this.defaultCamera);

      this.isDragging = false;
      this.dragMoved = false;
      this.pointerDownPos = { x: 0, y: 0 };
      this.lastPointer = { x: 0, y: 0 };
      this.activePointers = new Map();
      this.prevPinchDist = null;
      this.isPinching = false;
      this.drawerOffsetX = 0;
      this.drawerOffsetY = 0;
      this.isDrawerOpen = false;

      this.airflowOn = false;
      this.selectedPart = null;
      this.hoveredKeyId = null;
      this.keyObjects = {};
      this.partMeshes = {};
      this.brassShellMats = [];
      this.interactiveMeshes = [];

      // Estado inicial equilibrado: Sol (3 llaves superiores cerradas, resto abiertas)
      this.keyClosedState = {
        octava: true,
        si: true,
        la: true,
        sol: true,
        fa: false,
        mi: false,
        re: false,
        campana_grave: false
      };

      this._lastWindSignature = "";
      this.windTextures = [];
      this.windWaveRings = [];
      this.highlightTargets = {};
      this.activeHighlight = null;

      this._initRenderer();
      this._initLights();
      this._buildMaterials();
      this._buildSaxophone();
      this._buildWindAirflowSystem();
      this._bindEvents();

      this.clock = new THREE.Clock();
      this._animate();
    }

    _initRenderer() {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(34, w / h, 0.08, 100);

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      // Sombras suaves en tiempo real de alta resolución (PCFSoftShadowMap)
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      // Curva cinematográfica ACES Filmic suave (estilo Unreal Engine)
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.0;
      this.renderer.physicallyCorrectLights = true;

      this.maxAniso = this.renderer.capabilities.getMaxAnisotropy
        ? Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
        : 4;

      this.container.appendChild(this.renderer.domElement);

      buildStudioEnvironment(this.renderer, (envTex) => {
        this.scene.environment = envTex;
      });

      this.raycaster = new THREE.Raycaster();
      this.pointerNDC = new THREE.Vector2();
    }

    _initLights() {
      // Iluminación suave y cálida coherente con el estudio de madera y lámparas de los 80
      const hemi = new THREE.HemisphereLight(0xf6e6cc, 0x261910, 0.72);
      this.scene.add(hemi);

      // Luz principal de la lámpara de pie izquierda: proyecta sombras suaves reales (2048px)
      const floorLampKey = new THREE.DirectionalLight(0xffe1b0, 1.65);
      floorLampKey.position.set(-7.5, 6.8, 9.5);
      floorLampKey.castShadow = true;
      floorLampKey.shadow.mapSize.set(2048, 2048);
      floorLampKey.shadow.camera.near = 2;
      floorLampKey.shadow.camera.far = 26;
      floorLampKey.shadow.camera.left = -4.5;
      floorLampKey.shadow.camera.right = 4.8;
      floorLampKey.shadow.camera.top = 6.2;
      floorLampKey.shadow.camera.bottom = -5.4;
      floorLampKey.shadow.bias = -0.00035;
      floorLampKey.shadow.normalBias = 0.022;
      floorLampKey.shadow.radius = 2.8;
      this.scene.add(floorLampKey);

      // Lámpara de mesa derecha: relleno cálido con segunda capa suave de sombras (1024px)
      const tableLampFill = new THREE.DirectionalLight(0xffd296, 0.92);
      tableLampFill.position.set(9.5, 3.2, 6.8);
      tableLampFill.castShadow = true;
      tableLampFill.shadow.mapSize.set(1024, 1024);
      tableLampFill.shadow.camera.near = 2;
      tableLampFill.shadow.camera.far = 24;
      tableLampFill.shadow.camera.left = -4.5;
      tableLampFill.shadow.camera.right = 4.5;
      tableLampFill.shadow.camera.top = 6.0;
      tableLampFill.shadow.camera.bottom = -5.2;
      tableLampFill.shadow.bias = -0.0004;
      tableLampFill.shadow.normalBias = 0.025;
      tableLampFill.shadow.radius = 3.2;
      this.scene.add(tableLampFill);

      // Rebote neutro-frío leve desde el ventanal del control room para definir cantos plateados
      const windowRim = new THREE.DirectionalLight(0xd2e1f5, 0.72);
      windowRim.position.set(2, 10, -9);
      this.scene.add(windowRim);

      // Rebote cálido del piso de madera bajo el codo
      const floorBounce = new THREE.DirectionalLight(0xd49c62, 0.44);
      floorBounce.position.set(0, -10, 5);
      this.scene.add(floorBounce);
    }

    _buildMaterials() {
      const aniso = this.maxAniso || 4;
      const brassMaps = createBrassSurfaceMaps(aniso);
      const bellMaps = createBellEngravingMaps(aniso);
      const silverBrushed = createSilverBrushedMap(aniso);
      const bellInnerTex = createBellInteriorTexture(aniso);
      const pearlTex = createPearlTexture(aniso);
      const corkMaps = createCorkMaps(aniso);
      const reedTex = createReedTexture(aniso);
      const leatherTex = createLeatherTexture(aniso);

      const makeBrassShell = (withEngraving) =>
        new THREE.MeshPhysicalMaterial({
          color: 0xe3bd6b,
          metalness: 0.95,
          roughness: withEngraving ? 0.24 : 0.19,
          roughnessMap: withEngraving ? bellMaps.roughnessMap : brassMaps.roughnessMap,
          bumpMap: withEngraving ? bellMaps.bumpMap : brassMaps.bumpMap,
          bumpScale: withEngraving ? 0.018 : 0.0032,
          clearcoat: 0.92,
          clearcoatRoughness: 0.075,
          reflectivity: 0.96,
          envMapIntensity: 1.42,
          side: THREE.DoubleSide
        });

      this.mats = {
        brassNeck: makeBrassShell(false),
        brassBody: makeBrassShell(false),
        brassBell: makeBrassShell(true),
        brassHardware: new THREE.MeshPhysicalMaterial({
          color: 0xdcb35e,
          metalness: 0.95,
          roughness: 0.17,
          roughnessMap: brassMaps.roughnessMap,
          bumpMap: brassMaps.bumpMap,
          bumpScale: 0.0022,
          clearcoat: 0.86,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.38
        }),
        // Anillo sutil de soldadura/oclusión en uniones (crea profundidad física real)
        solderAO: new THREE.MeshStandardMaterial({
          color: 0x5c4218,
          metalness: 0.72,
          roughness: 0.48
        }),
        bellInner: new THREE.MeshPhysicalMaterial({
          map: bellInnerTex,
          color: 0xffffff,
          metalness: 0.92,
          roughness: 0.22,
          clearcoat: 0.65,
          envMapIntensity: 1.25,
          side: THREE.BackSide
        }),
        silver: new THREE.MeshPhysicalMaterial({
          color: 0xe8ecf1,
          metalness: 0.96,
          roughness: 0.14,
          roughnessMap: silverBrushed,
          bumpMap: silverBrushed,
          bumpScale: 0.0024,
          clearcoat: 0.68,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.48
        }),
        silverSatin: new THREE.MeshPhysicalMaterial({
          color: 0xdde2e8,
          metalness: 0.94,
          roughness: 0.22,
          roughnessMap: silverBrushed,
          clearcoat: 0.38,
          envMapIntensity: 1.32
        }),
        steelDark: new THREE.MeshStandardMaterial({
          color: 0x343a42,
          metalness: 0.88,
          roughness: 0.34
        }),
        pearl: new THREE.MeshPhysicalMaterial({
          map: pearlTex,
          color: 0xfbf9f5,
          metalness: 0.06,
          roughness: 0.1,
          clearcoat: 0.96,
          clearcoatRoughness: 0.04,
          envMapIntensity: 1.15
        }),
        padLeather: new THREE.MeshStandardMaterial({
          map: leatherTex,
          bumpMap: leatherTex,
          bumpScale: 0.011,
          roughness: 0.84,
          metalness: 0.03
        }),
        feltDark: new THREE.MeshStandardMaterial({
          color: 0x191a1d,
          roughness: 0.96,
          metalness: 0.0
        }),
        bitePad: new THREE.MeshStandardMaterial({
          color: 0x121316,
          roughness: 0.86,
          metalness: 0.02
        }),
        holeDark: new THREE.MeshBasicMaterial({ color: 0x070605 }),
        ebonite: new THREE.MeshPhysicalMaterial({
          color: 0x16171a,
          metalness: 0.06,
          roughness: 0.18,
          clearcoat: 0.84,
          clearcoatRoughness: 0.1,
          envMapIntensity: 1.12
        }),
        cork: new THREE.MeshStandardMaterial({
          map: corkMaps.map,
          bumpMap: corkMaps.bumpMap,
          bumpScale: 0.022,
          roughness: 0.94,
          metalness: 0.01
        }),
        reed: new THREE.MeshStandardMaterial({
          map: reedTex,
          bumpMap: reedTex,
          bumpScale: 0.008,
          roughness: 0.58,
          metalness: 0.01
        })
      };

      this.brassShellMats = [
        this.mats.brassNeck,
        this.mats.brassBody,
        this.mats.brassBell
      ];
    }

    _tagPart(obj, partId, keyId) {
      obj.traverse((child) => {
        if (child.isMesh) {
          child.userData.partId = partId;
          if (keyId) child.userData.keyId = keyId;
          // Activamos sombras proyectadas y recibidas reales en todas las piezas sólidas
          if (child.material !== this.mats.holeDark) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
          this.interactiveMeshes.push(child);
          if (!this.partMeshes[partId]) this.partMeshes[partId] = [];
          this.partMeshes[partId].push(child);
        }
      });
    }

    _registerHighlight(id, objects, focus, keyId) {
      const meshes = [];
      const list = Array.isArray(objects) ? objects : [objects];
      list.forEach((obj) => {
        if (!obj) return;
        obj.traverse((child) => {
          if (child.isMesh && child.material && child.material.emissive) {
            meshes.push(child);
          }
        });
      });
      this.highlightTargets[id] = { meshes, focus, keyId: keyId || null };
    }

    // Radio exacto del cuerpo cónico a cualquier altura Y (proporciones estilizadas reales)
    _bodyRadiusAtY(y) {
      const t = (3.35 - y) / (3.35 - -2.85);
      return 0.215 + Math.max(0, Math.min(1, t)) * (0.485 - 0.215);
    }

    // Punto estrictamente EXTERIOR sobre la superficie del cono del cuerpo
    // angle = 0 (+Z frente), +PI/2 (+X derecha), -PI/2 (-X izquierda), PI (-Z atrás)
    _bodySurfacePoint(y, angle, extraOffset) {
      const r = this._bodyRadiusAtY(y) + (extraOffset || 0);
      return new THREE.Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r);
    }

    // Crea un poste dorado que nace justo en la pared externa del cono y apunta hacia afuera
    _addRadialPost(parent, y, angle, length) {
      const start = this._bodySurfacePoint(y, angle, -0.008);
      const end = this._bodySurfacePoint(y, angle, length);
      const dir = new THREE.Vector3().subVectors(end, start);
      const dist = dir.length();

      const post = new THREE.Group();
      post.position.copy(start);
      post.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.clone().normalize()
      );

      const foot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.062, 0.035, 16),
        this.mats.brassHardware
      );
      foot.position.y = 0.015;
      post.add(foot);

      // Anillo fino de oclusión/soldadura en la base del poste
      const aoRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.064, 0.008, 8, 18),
        this.mats.solderAO
      );
      aoRing.rotation.x = Math.PI / 2;
      aoRing.position.y = 0.006;
      post.add(aoRing);

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.036, dist, 14),
        this.mats.brassHardware
      );
      stem.position.y = dist * 0.5;
      post.add(stem);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.038, 14, 12),
        this.mats.brassHardware
      );
      head.position.y = dist;
      post.add(head);

      parent.add(post);
      return end;
    }

    _buildSaxophone() {
      this.saxRoot = new THREE.Group();
      this.scene.add(this.saxRoot);

      // Curva del tudel compartida para garantizar unión 100% colineal con corcho y boquilla
      this.neckCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.42, 4.78, 0),
        new THREE.Vector3(-0.88, 4.50, 0),
        new THREE.Vector3(-0.28, 4.06, 0),
        new THREE.Vector3(0.0, 3.35, 0)
      ]);
      this.neckRadiusAtT = (t) => 0.136 + t * (0.215 - 0.136);

      // Curva del codo y campana compartida para llaves y protectores sin colisiones
      this.bowBellCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, -2.85, 0),
        new THREE.Vector3(0.14, -3.88, 0),
        new THREE.Vector3(0.78, -4.22, 0),
        new THREE.Vector3(1.42, -3.86, 0),
        new THREE.Vector3(1.58, -2.74, 0),
        new THREE.Vector3(1.78, -1.52, 0),
        new THREE.Vector3(2.04, -0.36, 0)
      ]);
      this.bowBellRadiusAtT = (t) => {
        if (t < 0.62) {
          return 0.485 + (t / 0.62) * (0.72 - 0.485);
        }
        const k = (t - 0.62) / 0.38;
        return 0.72 + Math.pow(k, 2.25) * 0.56;
      };

      // Curva central interna continua para el flujo de viento celeste
      const p0 = this.neckCurve.getPointAt(0);
      const tOut = this.neckCurve.getTangentAt(0).clone().negate().normalize();
      this.mouthpieceTipPos = p0.clone().addScaledVector(tOut, 1.06);
      this.mouthpieceInDir = tOut.clone().negate();

      this.boreCurve = new THREE.CatmullRomCurve3([
        this.mouthpieceTipPos.clone(),
        p0.clone(),
        this.neckCurve.getPointAt(0.45),
        this.neckCurve.getPointAt(0.8),
        new THREE.Vector3(0.0, 3.35, 0),
        new THREE.Vector3(0.0, 1.5, 0),
        new THREE.Vector3(0.0, -0.5, 0),
        new THREE.Vector3(0.0, -2.85, 0),
        this.bowBellCurve.getPointAt(0.22),
        this.bowBellCurve.getPointAt(0.36),
        this.bowBellCurve.getPointAt(0.5),
        this.bowBellCurve.getPointAt(0.66),
        this.bowBellCurve.getPointAt(0.84),
        this.bowBellCurve.getPointAt(1.0)
      ]);

      this._buildNeckAndMouthpiece();
      this._buildBodyAndKeys();
      this._buildBowAndBell();
    }

    /* ----------------------------------------------------------------------
       01 & 02 · TUDEL, CORCHO Y BOQUILLA CON UNIÓN 100% FLUIDA Y COLINEAL
       ---------------------------------------------------------------------- */
    _buildNeckAndMouthpiece() {
      const neckGroup = new THREE.Group();
      const mouthGroup = new THREE.Group();

      // 1. Tubo cónico dorado del tudel (se une sin escalón al cuerpo en y=3.35)
      const neckMesh = new THREE.Mesh(
        createConicalTube(this.neckCurve, 64, 44, this.neckRadiusAtT),
        this.mats.brassNeck
      );
      neckGroup.add(neckMesh);

      // 2. Marco ortonormal colineal exacto en la punta del tudel:
      // +X apunta hacia el pico de la boquilla, +Y apunta estrictamente hacia ARRIBA
      const p0 = this.neckCurve.getPointAt(0);
      const tOut = this.neckCurve.getTangentAt(0).clone().negate().normalize();
      const yUp = new THREE.Vector3(tOut.y, -tOut.x, 0).normalize();
      const zSide = new THREE.Vector3().crossVectors(tOut, yUp).normalize();
      const mpMatrix = new THREE.Matrix4().makeBasis(tOut, yUp, zSide);
      const mpQuat = new THREE.Quaternion().setFromRotationMatrix(mpMatrix);

      const collarMount = new THREE.Group();
      collarMount.position.copy(p0);
      collarMount.quaternion.copy(mpQuat);

      // Manga de corcho natural envolviendo suavemente el extremo del tudel (sin cortes ni huecos)
      const corkProfile = [
        new THREE.Vector2(0.138, -0.34),
        new THREE.Vector2(0.154, -0.31),
        new THREE.Vector2(0.154, 0.06),
        new THREE.Vector2(0.146, 0.09)
      ];
      const corkGeo = new THREE.LatheGeometry(corkProfile, 36);
      corkGeo.rotateZ(-Math.PI / 2);
      const corkMesh = new THREE.Mesh(corkGeo, this.mats.cork);
      collarMount.add(corkMesh);

      neckGroup.add(collarMount);

      // 3. Boquilla orgánica continua montada exactamente sobre el mismo eje colineal
      const mpMount = new THREE.Group();
      mpMount.position.copy(p0);
      mpMount.quaternion.copy(mpQuat);

      // Perfil continuo desde la espiga sobre el corcho (x=0.01) hasta el pico biselado (x=1.08)
      const mpProfile = [
        new THREE.Vector2(0.152, 0.00),
        new THREE.Vector2(0.180, 0.02),
        new THREE.Vector2(0.182, 0.16),
        new THREE.Vector2(0.175, 0.34),
        new THREE.Vector2(0.162, 0.52),
        new THREE.Vector2(0.136, 0.72),
        new THREE.Vector2(0.096, 0.90),
        new THREE.Vector2(0.056, 1.03),
        new THREE.Vector2(0.026, 1.08),
        new THREE.Vector2(0.001, 1.085)
      ];
      const mpGeo = new THREE.LatheGeometry(mpProfile, 44);
      mpGeo.rotateZ(-Math.PI / 2);
      // Aplanado sutil vertical en la zona del pico (beak) para silueta real de boquilla
      const mpPos = mpGeo.attributes.position;
      for (let i = 0; i < mpPos.count; i++) {
        const px = mpPos.getX(i);
        const py = mpPos.getY(i);
        if (px > 0.45) {
          const k = Math.min(1, (px - 0.45) / 0.62);
          // Inclina suavemente la parte superior hacia abajo formando el bisel clásico
          if (py > 0) {
            mpPos.setY(i, py * (1 - k * 0.48));
          } else {
            mpPos.setY(i, py * (1 - k * 0.2));
          }
        }
      }
      mpGeo.computeVertexNormals();
      const mpBodyMesh = new THREE.Mesh(mpGeo, this.mats.ebonite);
      mpMount.add(mpBodyMesh);

      // Protector de mordida de goma mate sobre la cara superior del pico (detalle real de boquilla)
      const bitePadMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.014, 0.14),
        this.mats.bitePad
      );
      bitePadMesh.position.set(0.74, 0.095, 0);
      bitePadMesh.rotation.z = -0.26;
      mpMount.add(bitePadMesh);

      // Anillo dorado decorativo fino en la base de la boquilla
      const mpRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.182, 0.01, 12, 36),
        this.mats.brassHardware
      );
      mpRing.rotation.y = Math.PI / 2;
      mpRing.position.set(0.05, 0, 0);
      mpMount.add(mpRing);

      // Caña simple de madera apoyada limpiamente por debajo sin atravesar la boquilla
      this.reedMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 0.026, 0.165),
        this.mats.reed
      );
      this.reedMesh.position.set(0.62, -0.142, 0);
      this.reedMesh.rotation.z = 0.09;
      mpMount.add(this.reedMesh);

      // Abrazadera dorada de doble banda con tornillos inferiores (estrictamente exterior)
      const ligatureMeshes = [];
      [0.32, 0.50].forEach((bx, idx) => {
        const rB = idx === 0 ? 0.186 : 0.172;
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(rB, rB + 0.004, 0.10, 36, 1, true),
          this.mats.brassHardware
        );
        band.rotation.z = Math.PI / 2;
        band.position.set(bx, -0.006, 0);
        mpMount.add(band);
        ligatureMeshes.push(band);

        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.024, 0.024, 0.11, 14),
          this.mats.brassHardware
        );
        stem.position.set(bx, -rB - 0.04, 0);
        mpMount.add(stem);
        ligatureMeshes.push(stem);

        const knob = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 0.048, 18),
          this.mats.brassHardware
        );
        knob.position.set(bx, -rB - 0.095, 0);
        mpMount.add(knob);
        ligatureMeshes.push(knob);
      });

      mouthGroup.add(mpMount);

      // 4. Refuerzo inferior bajo la curva del tudel (calculado desde la superficie inferior)
      const zAxis = new THREE.Vector3(0, 0, 1);
      const neckUnderPts = [0.22, 0.52, 0.84].map((t) => {
        const pt = this.neckCurve.getPointAt(t);
        const tan = this.neckCurve.getTangentAt(t).normalize();
        const outUp = new THREE.Vector3().crossVectors(zAxis, tan).normalize();
        // Lado inferior interior de la curva
        return pt.clone().addScaledVector(outUp, -(this.neckRadiusAtT(t) + 0.028));
      });
      neckGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(neckUnderPts), 24, 0.024, 12, false),
          this.mats.brassHardware
        )
      );

      // 5. Chimenea de octava y arco plateado (calculados estrictamente EXTERIORES al tudel)
      const pipT = 0.44;
      const pipCenter = this.neckCurve.getPointAt(pipT);
      const pipTan = this.neckCurve.getTangentAt(pipT).normalize();
      const pipOut = new THREE.Vector3().crossVectors(zAxis, pipTan).normalize(); // Apunta hacia arriba-derecha
      const pipSurface = pipCenter.clone().addScaledVector(pipOut, this.neckRadiusAtT(pipT) - 0.008);
      const pipTop = pipCenter.clone().addScaledVector(pipOut, this.neckRadiusAtT(pipT) + 0.085);

      const pipMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.054, 0.095, 20),
        this.mats.brassHardware
      );
      pipMesh.position.copy(pipSurface.clone().lerp(pipTop, 0.5));
      pipMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pipOut);
      neckGroup.add(pipMesh);

      const pipHole = new THREE.Mesh(
        new THREE.CircleGeometry(0.034, 16),
        this.mats.holeDark
      );
      pipHole.position.copy(pipTop.clone().addScaledVector(pipOut, 0.003));
      pipHole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pipOut);
      neckGroup.add(pipHole);

      // Pivote articulado de octava en el costado exterior del cuello inferior
      const octPivotPos = new THREE.Vector3(0.28, 3.62, 0.0);
      const octPivot = new THREE.Group();
      octPivot.position.copy(octPivotPos);

      // Puntos del arco plateado estrictamente por fuera del radio del tudel
      const archWorldPts = [
        new THREE.Vector3(0.28, 3.44, 0.0),
        this.neckCurve.getPointAt(0.84).add(new THREE.Vector3(0.32, 0.14, 0)),
        this.neckCurve.getPointAt(0.64).add(new THREE.Vector3(0.24, 0.29, 0)),
        pipTop.clone().addScaledVector(pipOut, 0.055)
      ];
      const archLocalPts = archWorldPts.map((p) => p.clone().sub(octPivotPos));
      octPivot.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archLocalPts), 32, 0.03, 14, false),
          this.mats.silver
        )
      );

      // Cazoleta + zapatilla de octava apoyadas sobre la chimenea del tudel
      const octCupMat = this.mats.silver.clone();
      const octCupLocal = pipTop.clone().addScaledVector(pipOut, 0.032).sub(octPivotPos);
      const octCup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.078, 0.088, 0.042, 24),
        octCupMat
      );
      octCup.position.copy(octCupLocal);
      octCup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pipOut);
      octPivot.add(octCup);

      const octPad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.068, 0.02, 20),
        this.mats.padLeather
      );
      octPad.position.copy(pipTop.clone().addScaledVector(pipOut, 0.012).sub(octPivotPos));
      octPad.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pipOut);
      octPivot.add(octPad);

      neckGroup.add(octPivot);

      this._tagPart(mouthGroup, "boquilla");
      this._tagPart(neckGroup, "tudel");
      this._tagPart(octPivot, "tudel", "octava");
      this.saxRoot.add(mouthGroup);
      this.saxRoot.add(neckGroup);

      this.keyObjects["octava"] = {
        pivot: octPivot,
        axis: "z",
        openAngle: -0.22,
        currentAngle: 0,
        cupMat: octCupMat,
        escapePos: pipTop.clone().addScaledVector(pipOut, 0.04),
        escapeDir: pipOut.clone(),
        boreT: 0.14
      };

      // Registros de resaltado con foco para piezas de boquilla y tudel
      this._registerHighlight("boquilla", [mpBodyMesh, mpRing], {
        targetX: -1.8, targetY: 5.0, yaw: -0.3, pitch: 0.06, dist: 3.8
      });
      this._registerHighlight("cana", [this.reedMesh], {
        targetX: -1.85, targetY: 4.88, yaw: -0.45, pitch: -0.22, dist: 3.4
      });
      this._registerHighlight("abrazadera", ligatureMeshes, {
        targetX: -1.72, targetY: 4.92, yaw: -0.22, pitch: -0.1, dist: 3.5
      });
      this._registerHighlight("corcho", [corkMesh], {
        targetX: -1.25, targetY: 4.72, yaw: -0.24, pitch: 0.08, dist: 3.6
      });
      this._registerHighlight("octava", [octPivot, pipMesh], {
        targetX: -0.45, targetY: 4.35, yaw: -0.18, pitch: 0.18, dist: 3.8
      }, "octava");
    }

    /* ----------------------------------------------------------------------
       03 · CUERPO CÓNICO SIN SUPERPOSICIONES + 6 LLAVES FUNDAMENTALES MÓVILES
       ---------------------------------------------------------------------- */
    _buildBodyAndKeys() {
      const group = new THREE.Group();

      const bodyCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 3.35, 0),
        new THREE.Vector3(0, 0.25, 0),
        new THREE.Vector3(0, -2.85, 0)
      ]);

      group.add(
        new THREE.Mesh(
          createConicalTube(bodyCurve, 64, 52, (t) => 0.215 + t * (0.485 - 0.215)),
          this.mats.brassBody
        )
      );

      // Collar receptor del tudel torneado con doble aro y tornillo de ajuste
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.248, 0.252, 0.30, 36),
        this.mats.brassHardware
      );
      collar.position.set(0, 3.26, 0);
      group.add(collar);

      [3.39, 3.13].forEach((ry) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.256, 0.02, 12, 36),
          this.mats.brassHardware
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, ry, 0);
        group.add(ring);
      });

      const screwStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, 0.2, 14),
        this.mats.brassHardware
      );
      screwStem.rotation.z = Math.PI / 2;
      screwStem.position.set(0.29, 3.26, 0);
      group.add(screwStem);

      const screwHead = new THREE.Mesh(
        new THREE.CylinderGeometry(0.062, 0.062, 0.052, 20),
        this.mats.brassHardware
      );
      screwHead.rotation.z = Math.PI / 2;
      screwHead.position.set(0.39, 3.26, 0);
      group.add(screwHead);

      // Aro torneado de unión entre cuerpo y codo
      const bowRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.502, 0.048, 16, 44),
        this.mats.brassHardware
      );
      bowRing.rotation.x = Math.PI / 2;
      bowRing.position.set(0, -2.82, 0);
      group.add(bowRing);

      // --- EJE DEDICADO DE LAS 6 LLAVES PRINCIPALES (alineado exacto con los manguitos) ---
      const mainHingePt = (y) => {
        const rC = this._bodyRadiusAtY(y);
        return new THREE.Vector3(-(rC + 0.16), y, rC + 0.132);
      };
      const mainRodCurve = new THREE.LineCurve3(mainHingePt(2.45), mainHingePt(-2.05));
      group.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(mainRodCurve, 12, 0.024, 12, false),
          this.mats.silver
        )
      );
      [2.45, 0.45, -2.05].forEach((py) => {
        const end = mainHingePt(py);
        const ang = Math.atan2(end.x, end.z);
        const surf = this._bodySurfacePoint(py, ang, -0.008);
        const dir = new THREE.Vector3().subVectors(end, surf);
        const post = new THREE.Group();
        post.position.copy(surf);
        post.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.034, dir.length(), 12),
          this.mats.brassHardware
        );
        stem.position.y = dir.length() * 0.5;
        post.add(stem);
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.036, 12, 10),
          this.mats.brassHardware
        );
        ball.position.y = dir.length();
        post.add(ball);
        group.add(post);
      });

      // --- VARILLAS PLATEADAS SECUNDARIAS Y POSTES RADIALES (cero penetración) ---
      const radialRods = [
        { angle: -1.48, y1: 2.60, y2: -2.35, offset: 0.25, r: 0.021 }, // Segunda varilla izquierda
        { angle: -1.85, y1: 2.25, y2: -2.05, offset: 0.22, r: 0.018 }, // Varilla trasera izquierda
        { angle: 1.15, y1: 2.55, y2: -2.30, offset: 0.21, r: 0.023 },  // Eje derecho
        { angle: 1.56, y1: 2.20, y2: -1.65, offset: 0.24, r: 0.018 },  // Varilla lateral derecha
        { angle: Math.PI - 0.18, y1: 3.05, y2: 1.85, offset: 0.14, r: 0.018 } // Varilla trasera octava
      ];

      radialRods.forEach((rd) => {
        const pTop = this._bodySurfacePoint(rd.y1, rd.angle, rd.offset);
        const pBot = this._bodySurfacePoint(rd.y2, rd.angle, rd.offset);
        const rodCurve = new THREE.LineCurve3(pTop, pBot);
        group.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(rodCurve, 12, rd.r, 12, false),
            this.mats.silver
          )
        );

        // Postes dorados naciendo exactamente en la pared exterior hasta la varilla
        [0, 0.34, 0.68, 1].forEach((u) => {
          const yPost = rd.y1 + (rd.y2 - rd.y1) * u;
          this._addRadialPost(group, yPost, rd.angle, rd.offset);
        });
      });

      // Resortes de aguja oscuros paralelos a la varilla principal izquierda
      [1.85, 1.18, 0.38, -0.48, -1.25].forEach((sy) => {
        const p1 = this._bodySurfacePoint(sy + 0.22, -1.04, 0.14);
        const p2 = this._bodySurfacePoint(sy - 0.18, -1.04, 0.14);
        group.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.LineCurve3(p1, p2), 4, 0.007, 6, false),
            this.mats.steelDark
          )
        );
      });

      // --- PIEZAS TRASERAS (-Z) EXTERIORES ---
      const thumbPos = this._bodySurfacePoint(1.92, Math.PI - 0.12, 0.04);
      const leftThumb = new THREE.Mesh(
        new THREE.CylinderGeometry(0.135, 0.135, 0.048, 24),
        this.mats.ebonite
      );
      leftThumb.rotation.x = Math.PI / 2;
      leftThumb.position.copy(thumbPos);
      group.add(leftThumb);

      const octPaddle = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.048, 0.14, 8, 14),
        this.mats.silver
      );
      octPaddle.position.copy(this._bodySurfacePoint(2.14, Math.PI - 0.1, 0.08));
      octPaddle.rotation.set(0.25, 0, -0.1);
      group.add(octPaddle);

      const strapRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.105, 0.024, 14, 24),
        this.mats.brassHardware
      );
      strapRing.position.copy(this._bodySurfacePoint(0.42, Math.PI, 0.10));
      strapRing.rotation.y = Math.PI / 2;
      group.add(strapRing);

      const thumbPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.03, 20),
        this.mats.brassHardware
      );
      thumbPlate.rotation.x = Math.PI / 2;
      thumbPlate.position.copy(this._bodySurfacePoint(-0.85, Math.PI, 0.02));
      group.add(thumbPlate);

      const thumbHook = new THREE.Mesh(
        new THREE.TorusGeometry(0.17, 0.036, 14, 26, Math.PI * 1.15),
        this.mats.brassHardware
      );
      thumbHook.position.copy(this._bodySurfacePoint(-0.88, Math.PI, 0.18));
      thumbHook.rotation.set(0.25, Math.PI / 2, -0.65);
      group.add(thumbHook);

      // --- LLAVES AUXILIARES NO INTERACTIVAS (estrictamente fuera de la superficie) ---
      // 1. Llaves de palma mano izquierda (lado superior derecho)
      const palmGroup = new THREE.Group();
      [
        { y: 2.34, ang: 1.08, off: 0.24, rz: -0.28, len: 0.28 },
        { y: 1.88, ang: 1.18, off: 0.28, rz: -0.34, len: 0.30 },
        { y: 1.42, ang: 1.24, off: 0.26, rz: -0.28, len: 0.26 }
      ].forEach((p) => {
        const pos = this._bodySurfacePoint(p.y, p.ang, p.off);
        const spoon = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.056, p.len, 10, 16),
          this.mats.silver
        );
        spoon.scale.set(0.65, 1, 1.3);
        spoon.position.copy(pos);
        spoon.rotation.z = p.rz;
        palmGroup.add(spoon);

        const base = this._bodySurfacePoint(p.y - 0.12, p.ang - 0.08, 0.02);
        palmGroup.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.LineCurve3(base, pos), 4, 0.018, 8, false),
            this.mats.silver
          )
        );
      });
      group.add(palmGroup);

      // 2. Llaves laterales mano derecha (trinos)
      const sideKeysGroup = new THREE.Group();
      [0.42, 0.10, -0.20].forEach((sy) => {
        const pos = this._bodySurfacePoint(sy, 1.25, 0.25);
        const paddle = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.048, 0.19, 8, 14),
          this.mats.silver
        );
        paddle.scale.set(0.7, 1, 1.2);
        paddle.position.copy(pos);
        paddle.rotation.z = 0.1;
        sideKeysGroup.add(paddle);
      });
      group.add(sideKeysGroup);

      // 3. Mesa de meñique izquierdo con rodillos negros (ubicada claramente en el flanco derecho-frontal)
      const pinkyGroup = new THREE.Group();
      [
        { y: 0.90, ang: 0.78, w: 0.21, h: 0.12, roller: true },
        { y: 0.75, ang: 0.84, w: 0.19, h: 0.11, roller: true },
        { y: 0.61, ang: 0.80, w: 0.21, h: 0.11, roller: false },
        { y: 0.48, ang: 0.74, w: 0.18, h: 0.10, roller: false }
      ].forEach((sp) => {
        const pos = this._bodySurfacePoint(sp.y, sp.ang, 0.25);
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(sp.w, sp.h, 0.045),
          this.mats.silver
        );
        plate.position.copy(pos);
        plate.rotation.y = sp.ang;
        pinkyGroup.add(plate);

        if (sp.roller) {
          const rPos = this._bodySurfacePoint(sp.y - 0.045, sp.ang, 0.285);
          const roller = new THREE.Mesh(
            new THREE.CylinderGeometry(0.024, 0.024, sp.w * 0.82, 14),
            this.mats.ebonite
          );
          roller.rotation.z = Math.PI / 2;
          roller.rotation.y = sp.ang;
          roller.position.copy(rPos);
          pinkyGroup.add(roller);
        }
      });
      group.add(pinkyGroup);

      // 4. Llaves de meñique derecho (Mi♭ y Do grave con rodillos en el flanco inferior izquierdo)
      [-2.18, -2.38].forEach((py, idx) => {
        const ang = -1.25 - idx * 0.04;
        const pos = this._bodySurfacePoint(py, ang, 0.29);
        const keyPad = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.125, 0.052),
          this.mats.silver
        );
        keyPad.position.copy(pos);
        keyPad.rotation.y = ang;
        group.add(keyPad);

        const rPos = this._bodySurfacePoint(py + 0.045, ang, 0.325);
        const roller = new THREE.Mesh(
          new THREE.CylinderGeometry(0.026, 0.026, 0.19, 14),
          this.mats.ebonite
        );
        roller.rotation.z = Math.PI / 2;
        roller.rotation.y = ang;
        roller.position.copy(rPos);
        group.add(roller);
      });

      // 5. Llaves auxiliares de nácar (Front F y Bis Bb)
      [
        { y: 2.54, ang: 0.16, r: 0.095 },
        { y: 1.84, ang: 0.34, r: 0.088 }
      ].forEach((aux) => {
        const pos = this._bodySurfacePoint(aux.y, aux.ang, 0.16);
        const auxGroup = new THREE.Group();
        auxGroup.position.copy(pos);
        auxGroup.rotation.y = aux.ang;

        const bezel = new THREE.Mesh(
          new THREE.CylinderGeometry(aux.r, aux.r * 1.06, 0.042, 24),
          this.mats.silver
        );
        bezel.rotation.x = Math.PI / 2;
        auxGroup.add(bezel);

        const pearl = new THREE.Mesh(
          new THREE.CylinderGeometry(aux.r * 0.74, aux.r * 0.78, 0.032, 22),
          this.mats.pearl
        );
        pearl.rotation.x = Math.PI / 2;
        pearl.position.z = 0.022;
        auxGroup.add(pearl);

        group.add(auxGroup);
      });

      // --- 6 LLAVES FUNDAMENTALES INTERACTIVAS (MÓVILES) ---
      const allPadMeshes = [];
      const mainKeysSpec = [
        { id: "si", y: 2.18, cupR: 0.162, boreT: 0.33 },
        { id: "la", y: 1.54, cupR: 0.180, boreT: 0.38 },
        { id: "sol", y: 0.88, cupR: 0.198, boreT: 0.43 },
        { id: "fa", y: -0.10, cupR: 0.224, boreT: 0.50 },
        { id: "mi", y: -0.86, cupR: 0.248, boreT: 0.56 },
        { id: "re", y: -1.66, cupR: 0.274, boreT: 0.62 }
      ];

      mainKeysSpec.forEach((spec) => {
        const rCone = this._bodyRadiusAtY(spec.y);
        const chimneyH = 0.135;
        const chimneyR = spec.cupR * 0.82;

        // Chimenea soldada limpiamente en la cara frontal (+Z) + aro de oclusión en la base
        const chimney = new THREE.Mesh(
          new THREE.CylinderGeometry(chimneyR, chimneyR * 1.08, chimneyH, 32, 1, true),
          this.mats.brassHardware
        );
        chimney.rotation.x = Math.PI / 2;
        chimney.position.set(0, spec.y, rCone + chimneyH * 0.44);
        group.add(chimney);

        const chimneyAO = new THREE.Mesh(
          new THREE.TorusGeometry(chimneyR * 1.08, 0.014, 8, 28),
          this.mats.solderAO
        );
        chimneyAO.position.set(0, spec.y, rCone + 0.005);
        group.add(chimneyAO);

        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(chimneyR, 0.015, 12, 32),
          this.mats.brassHardware
        );
        rim.position.set(0, spec.y, rCone + chimneyH * 0.94);
        group.add(rim);

        const hole = new THREE.Mesh(
          new THREE.CircleGeometry(chimneyR * 0.92, 28),
          this.mats.holeDark
        );
        hole.position.set(0, spec.y, rCone + chimneyH * 0.88);
        group.add(hole);

        // Pivote montado exactamente sobre la varilla principal de las 6 llaves
        const hingePos = mainHingePt(spec.y);
        const pivot = new THREE.Group();
        pivot.position.copy(hingePos);

        const dxCup = -hingePos.x;

        const sleeve = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.04, 0.20, 16),
          this.mats.silver
        );
        pivot.add(sleeve);

        const arm = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.028, dxCup, 14),
          this.mats.silver
        );
        arm.rotation.z = Math.PI / 2;
        arm.position.set(dxCup * 0.5, 0, 0.032);
        pivot.add(arm);

        const felt = new THREE.Mesh(
          new THREE.BoxGeometry(0.055, 0.036, 0.036),
          this.mats.feltDark
        );
        felt.position.set(0.11, 0.045, 0.02);
        pivot.add(felt);

        const cupMat = this.mats.silver.clone();
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(spec.cupR * 0.9, spec.cupR, 0.068, 34),
          cupMat
        );
        cup.rotation.x = Math.PI / 2;
        cup.position.set(dxCup, 0, 0.045);
        pivot.add(cup);

        const cupRim = new THREE.Mesh(
          new THREE.TorusGeometry(spec.cupR * 0.98, 0.013, 10, 32),
          cupMat
        );
        cupRim.position.set(dxCup, 0, 0.014);
        pivot.add(cupRim);

        // Zapatilla de cuero + resonador plateado remachado
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(spec.cupR * 0.88, spec.cupR * 0.88, 0.032, 28),
          this.mats.padLeather
        );
        pad.rotation.x = Math.PI / 2;
        pad.position.set(dxCup, 0, 0.008);
        pivot.add(pad);
        allPadMeshes.push(pad);

        const resonator = new THREE.Mesh(
          new THREE.CylinderGeometry(spec.cupR * 0.48, spec.cupR * 0.52, 0.014, 24),
          this.mats.silver
        );
        resonator.rotation.x = Math.PI / 2;
        resonator.position.set(dxCup, 0, -0.006);
        pivot.add(resonator);

        const rivet = new THREE.Mesh(
          new THREE.SphereGeometry(spec.cupR * 0.13, 12, 10),
          this.mats.brassHardware
        );
        rivet.position.set(dxCup, 0, -0.012);
        pivot.add(rivet);

        const pearl = new THREE.Mesh(
          new THREE.CylinderGeometry(spec.cupR * 0.62, spec.cupR * 0.7, 0.036, 28),
          this.mats.pearl
        );
        pearl.rotation.x = Math.PI / 2;
        pearl.position.set(dxCup, 0, 0.088);
        pivot.add(pearl);

        group.add(pivot);

        this.keyObjects[spec.id] = {
          pivot: pivot,
          axis: "y",
          openAngle: -0.45,
          currentAngle: 0,
          cupMat: cupMat,
          escapePos: new THREE.Vector3(0, spec.y, rCone + chimneyH + 0.05),
          escapeDir: new THREE.Vector3(0.08, 0.06, 1.0).normalize(),
          boreT: spec.boreT
        };
      });

      this._tagPart(group, "cuerpo");
      mainKeysSpec.forEach((spec) => {
        const kObj = this.keyObjects[spec.id];
        this._tagPart(kObj.pivot, "cuerpo", spec.id);
        this._registerHighlight(
          spec.id,
          [kObj.pivot],
          { targetX: 0.0, targetY: spec.y, yaw: 0.34, pitch: 0.04, dist: 4.4 },
          spec.id
        );
      });

      this._registerHighlight("palma", [palmGroup], {
        targetX: 0.4, targetY: 1.88, yaw: 0.82, pitch: 0.08, dist: 4.2
      });
      this._registerHighlight("laterales", [sideKeysGroup], {
        targetX: 0.45, targetY: 0.1, yaw: 0.92, pitch: 0.02, dist: 4.3
      });
      this._registerHighlight("menique", [pinkyGroup], {
        targetX: 0.38, targetY: 0.72, yaw: 0.72, pitch: 0.02, dist: 4.1
      });
      this._registerHighlight("zapatillas", allPadMeshes, {
        targetX: 0.0, targetY: 0.3, yaw: 0.62, pitch: 0.04, dist: 4.8
      }, "fa");

      this.saxRoot.add(group);
    }

    /* ----------------------------------------------------------------------
       04 · CODO, CAMPANA Y PROTECTORES PLATEADOS SIN COLISIONES
       ---------------------------------------------------------------------- */
    _buildBowAndBell() {
      const group = new THREE.Group();

      const bowBellMesh = new THREE.Mesh(
        createConicalTube(this.bowBellCurve, 84, 56, this.bowBellRadiusAtT),
        this.mats.brassBell
      );
      group.add(bowBellMesh);

      // Revestimiento interior cálido de la campana
      const innerBellCurve = new THREE.CatmullRomCurve3([
        this.bowBellCurve.getPointAt(0.70),
        this.bowBellCurve.getPointAt(0.86),
        this.bowBellCurve.getPointAt(1.0)
      ]);
      group.add(
        new THREE.Mesh(
          createConicalTube(innerBellCurve, 28, 44, (t) => 0.74 + Math.pow(t, 2.2) * 0.52),
          this.mats.bellInner
        )
      );

      // Labio enrollado de la boca de la campana
      const bellEnd = this.bowBellCurve.getPointAt(1.0);
      const bellTan = this.bowBellCurve.getTangentAt(1.0).normalize();
      const bellRim = new THREE.Mesh(
        new THREE.TorusGeometry(this.bowBellRadiusAtT(1.0) + 0.01, 0.062, 22, 60),
        this.mats.brassHardware
      );
      bellRim.position.copy(bellEnd);
      bellRim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), bellTan);
      group.add(bellRim);

      // Aro torneado entre codo y campana
      const bellJointPt = this.bowBellCurve.getPointAt(0.62);
      const bellJoint = new THREE.Mesh(
        new THREE.TorusGeometry(this.bowBellRadiusAtT(0.62) + 0.015, 0.046, 16, 44),
        this.mats.brassHardware
      );
      bellJoint.position.copy(bellJointPt);
      bellJoint.rotation.x = Math.PI / 2;
      group.add(bellJoint);

      // Abrazadera entre cuerpo y campana calculada estrictamente pared-a-pared (cero invasión)
      const braceY = -1.86;
      const xBodyWall = this._bodyRadiusAtY(braceY);
      const bellPtAtBrace = this.bowBellCurve.getPointAt(0.75);
      const xBellWall = bellPtAtBrace.x - this.bowBellRadiusAtT(0.75);
      const braceLen = Math.max(0.2, xBellWall - xBodyWall);
      const braceMidX = (xBodyWall + xBellWall) * 0.5;

      const braceBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.046, 0.046, braceLen + 0.02, 18),
        this.mats.brassHardware
      );
      braceBar.rotation.z = Math.PI / 2;
      braceBar.position.set(braceMidX, braceY, 0);
      group.add(braceBar);

      const braceRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.03, 14, 28),
        this.mats.brassHardware
      );
      braceRing.position.set(braceMidX, braceY, 0);
      group.add(braceRing);

      // --- LLAVES GRAVES Y PROTECTORES CALCULADOS DESDE bowBellCurve + bowBellRadiusAtT ---
      const bowFrontPt = (t, extraZ) => {
        const pt = this.bowBellCurve.getPointAt(t);
        return new THREE.Vector3(pt.x, pt.y, this.bowBellRadiusAtT(t) + (extraZ || 0));
      };

      const tGrave1 = 0.42; // Codo inferior (Do / Mi♭)
      const tGrave2 = 0.68; // Campana baja (Si / Si♭ grave)
      const pCh1 = bowFrontPt(tGrave1, 0);
      const pCh2 = bowFrontPt(tGrave2, 0);

      // Chimeneas graves soldadas exactamente sobre la cara frontal del codo y campana
      [
        { p: pCh1, r: 0.26 },
        { p: pCh2, r: 0.29 }
      ].forEach((ch) => {
        const mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(ch.r, ch.r * 1.1, 0.13, 32, 1, true),
          this.mats.brassHardware
        );
        mesh.rotation.x = Math.PI / 2;
        mesh.position.set(ch.p.x, ch.p.y, ch.p.z + 0.055);
        group.add(mesh);

        const hole = new THREE.Mesh(
          new THREE.CircleGeometry(ch.r * 0.92, 28),
          this.mats.holeDark
        );
        hole.position.set(ch.p.x, ch.p.y, ch.p.z + 0.11);
        group.add(hole);
      });

      // Pivote articulado de llaves graves colocado fuera del perfil izquierdo del codo
      const gravePivotPos = new THREE.Vector3(pCh1.x - 0.34, (pCh1.y + pCh2.y) * 0.5, Math.max(pCh1.z, pCh2.z) + 0.14);
      const gravePivot = new THREE.Group();
      gravePivot.position.copy(gravePivotPos);
      const graveCupMat = this.mats.silver.clone();

      [
        { p: pCh1, r: 0.30 },
        { p: pCh2, r: 0.33 }
      ].forEach((k) => {
        const lx = k.p.x - gravePivotPos.x;
        const ly = k.p.y - gravePivotPos.y;
        const lz = k.p.z + 0.145 - gravePivotPos.z;

        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(k.r * 0.92, k.r, 0.072, 34),
          graveCupMat
        );
        cup.rotation.x = Math.PI / 2;
        cup.position.set(lx, ly, lz);
        gravePivot.add(cup);

        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(k.r * 0.88, k.r * 0.88, 0.032, 28),
          this.mats.padLeather
        );
        pad.rotation.x = Math.PI / 2;
        pad.position.set(lx, ly, lz - 0.036);
        gravePivot.add(pad);

        const res = new THREE.Mesh(
          new THREE.CylinderGeometry(k.r * 0.5, k.r * 0.52, 0.015, 22),
          this.mats.silver
        );
        res.rotation.x = Math.PI / 2;
        res.position.set(lx, ly, lz - 0.05);
        gravePivot.add(res);
      });

      // Varilla plateada uniendo las 2 cazoletas graves
      const armA = new THREE.Vector3(
        pCh1.x - gravePivotPos.x,
        pCh1.y - gravePivotPos.y,
        pCh1.z + 0.18 - gravePivotPos.z
      );
      const armB = new THREE.Vector3(
        pCh2.x - gravePivotPos.x,
        pCh2.y - gravePivotPos.y,
        pCh2.z + 0.18 - gravePivotPos.z
      );
      gravePivot.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.LineCurve3(armA, armB), 8, 0.03, 12, false),
          this.mats.silver
        )
      );
      group.add(gravePivot);

      // Protectores calados plateados arqueados estrictamente por FUERA de las cazoletas (extraZ = +0.36)
      const guardsGroup = new THREE.Group();
      const mainGuardPts = [0.26, 0.36, 0.48, 0.62, 0.76].map((t) =>
        bowFrontPt(t, t === 0.26 || t === 0.76 ? 0.18 : 0.37)
      );
      const guardRibbon = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mainGuardPts), 48, 0.064, 16, false),
        this.mats.silver
      );
      guardsGroup.add(guardRibbon);

      const innerGuardPts = [0.32, 0.44, 0.58, 0.72].map((t) => {
        const pt = bowFrontPt(t, 0.34);
        pt.x -= 0.16;
        return pt;
      });
      guardsGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(innerGuardPts), 36, 0.04, 14, false),
          this.mats.silver
        )
      );

      // Patas de anclaje conectando el protector hasta la superficie exacta del latón (sin traspasar)
      [0.26, 0.48, 0.76].forEach((t) => {
        const surf = bowFrontPt(t, -0.01);
        const top = bowFrontPt(t, t === 0.48 ? 0.37 : 0.18);
        guardsGroup.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.LineCurve3(surf, top), 4, 0.045, 14, false),
            this.mats.silver
          )
        );
        const screw = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.04, 0.03, 14),
          this.mats.brassHardware
        );
        screw.rotation.x = Math.PI / 2;
        screw.position.copy(top).add(new THREE.Vector3(0, 0, 0.025));
        guardsGroup.add(screw);
      });
      group.add(guardsGroup);

      this._tagPart(group, "campana");
      this._tagPart(gravePivot, "campana", "campana_grave");
      this.saxRoot.add(group);

      this.keyObjects["campana_grave"] = {
        pivot: gravePivot,
        axis: "y",
        openAngle: -0.26,
        currentAngle: 0,
        cupMat: graveCupMat,
        escapePos: new THREE.Vector3(pCh2.x, pCh2.y, pCh2.z + 0.18),
        escapeDir: new THREE.Vector3(0.22, 0.06, 0.97).normalize(),
        boreT: 0.86
      };

      this._registerHighlight("campana_grave", [gravePivot], {
        targetX: 0.9, targetY: -2.95, yaw: 0.42, pitch: -0.06, dist: 5.0
      }, "campana_grave");
      this._registerHighlight("protectores", [guardsGroup], {
        targetX: 1.0, targetY: -3.05, yaw: 0.48, pitch: -0.05, dist: 5.2
      });
      this._registerHighlight("codo", [bowBellMesh], {
        targetX: 0.8, targetY: -3.55, yaw: 0.25, pitch: -0.14, dist: 5.8
      });
      this._registerHighlight("campana", [bellRim, bowBellMesh], {
        targetX: 1.9, targetY: -0.85, yaw: 0.42, pitch: 0.24, dist: 5.4
      });

      this.bellEscapePos = bellEnd.clone();
      this.bellEscapeDir = bellTan.clone();
    }

    /* ----------------------------------------------------------------------
       5. FLUJO DE AIRE TIPO VIENTO CELESTE MUY CLARITO (cintas fluidas, cero bolitas)
       ---------------------------------------------------------------------- */
    _buildWindAirflowSystem() {
      this.airflowGroup = new THREE.Group();
      this.airflowGroup.visible = false;
      this.saxRoot.add(this.airflowGroup);

      this.baseWindTex = createWindRibbonTexture();
      this.windRibbonsContainer = new THREE.Group();
      this.airflowGroup.add(this.windRibbonsContainer);

      // 3 ondas de presión de aire celeste muy pálido saliendo del hueco activo
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.32, 0.016, 12, 42),
          new THREE.MeshBasicMaterial({
            color: i === 1 ? 0xeaf9ff : 0xc6eeff,
            transparent: true,
            opacity: 0.42,
            depthWrite: false
          })
        );
        ring.userData.phase = i / 3;
        this.airflowGroup.add(ring);
        this.windWaveRings.push(ring);
      }

      // Brisa de entrada soplando suavemente hacia la boquilla
      const intakeGroup = new THREE.Group();
      const tip = this.mouthpieceTipPos;
      const inDir = this.mouthpieceInDir;
      [-0.14, 0, 0.14].forEach((off, idx) => {
        const pStart = tip
          .clone()
          .addScaledVector(inDir, -1.15)
          .add(new THREE.Vector3(0, off * 1.4, (idx - 1) * 0.08));
        const pMid = tip
          .clone()
          .addScaledVector(inDir, -0.52)
          .add(new THREE.Vector3(0, off * 0.55, (idx - 1) * 0.04));
        const pEnd = tip.clone().addScaledVector(inDir, 0.04);

        const tex = this.baseWindTex.clone();
        tex.needsUpdate = true;
        tex.repeat.set(1.5, 1);
        this.windTextures.push({ tex, speed: 1.45 + idx * 0.18, isStaticIntake: true });

        const mesh = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pStart, pMid, pEnd]), 24, 0.032, 10, false),
          new THREE.MeshBasicMaterial({
            color: 0xdff6ff,
            map: tex,
            transparent: true,
            opacity: 0.52,
            depthWrite: false,
            blending: THREE.AdditiveBlending
          })
        );
        intakeGroup.add(mesh);
      });
      this.airflowGroup.add(intakeGroup);

      this._rebuildWindRibbons();
    }

    // Reconstruye las cintas translúcidas de viento cada vez que cambia el hueco de escape o la octava
    _rebuildWindRibbons() {
      const escape = this.getActiveEscapeInfo();
      const octaveOpen = !this.keyClosedState["octava"];
      const signature = `${escape.keyId}|${octaveOpen}`;
      if (signature === this._lastWindSignature) return;
      this._lastWindSignature = signature;

      // Limpiamos cintas dinámicas previas
      while (this.windRibbonsContainer.children.length > 0) {
        const child = this.windRibbonsContainer.children[0];
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (child.material.map) child.material.map.dispose();
          child.material.dispose();
        }
        this.windRibbonsContainer.remove(child);
      }
      this.windTextures = this.windTextures.filter((t) => t.isStaticIntake);

      // 6 hebras entrelazadas de viento celeste pálido fluyendo dentro del cono y escapando en abanico
      const ribbonCount = 6;
      const samples = 28;

      for (let r = 0; r < ribbonCount; r++) {
        const pts = [];
        const phaseAngle = (r / ribbonCount) * Math.PI * 2;
        const spreadScale = r % 2 === 0 ? 0.55 : 0.34;

        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          const t = u * escape.boreT;
          const center = this.boreCurve.getPointAt(Math.min(1, t));
          const boreR = 0.04 + t * 0.28;
          const swirl = phaseAngle + u * Math.PI * (octaveOpen ? 5.2 : 3.0);

          pts.push(
            new THREE.Vector3(
              center.x + Math.cos(swirl) * boreR * spreadScale,
              center.y + Math.sin(swirl) * boreR * spreadScale * 0.45,
              center.z + Math.sin(swirl) * boreR * spreadScale
            )
          );
        }

        // Extensión orgánica de salida del viento por la chimenea abierta o la boca de la campana
        const fanAngle = ((r - (ribbonCount - 1) / 2) / ribbonCount) * 1.15;
        const exitLen = escape.isBell ? 2.35 : 1.75;
        const sideAxis = new THREE.Vector3(0, 1, 0);
        const tangentOut = escape.dir.clone().normalize();
        const lateral = new THREE.Vector3().crossVectors(tangentOut, sideAxis).normalize();

        const e1 = escape.pos
          .clone()
          .addScaledVector(tangentOut, exitLen * 0.38)
          .addScaledVector(lateral, Math.sin(fanAngle) * (escape.isBell ? 0.48 : 0.24))
          .add(new THREE.Vector3(0, Math.cos(phaseAngle) * 0.16, 0));

        const e2 = escape.pos
          .clone()
          .addScaledVector(tangentOut, exitLen)
          .addScaledVector(lateral, Math.sin(fanAngle) * (escape.isBell ? 1.15 : 0.62))
          .add(new THREE.Vector3(0, Math.cos(phaseAngle) * 0.38 + 0.18, 0));

        pts.push(escape.pos.clone(), e1, e2);

        const windCurve = new THREE.CatmullRomCurve3(pts);
        const tex = this.baseWindTex.clone();
        tex.needsUpdate = true;
        tex.repeat.set(escape.isBell ? 3.4 : 2.3, 1);
        tex.offset.x = r * 0.17;
        this.windTextures.push({ tex, speed: 1.05 + (r % 3) * 0.22, isStaticIntake: false });

        const thickness = r % 2 === 0 ? 0.062 : 0.042;
        const ribbonGeo = new THREE.TubeGeometry(windCurve, 72, thickness, 10, false);
        const ribbonMat = new THREE.MeshBasicMaterial({
          color: r % 2 === 0 ? 0xd9f4ff : 0xf0fbff,
          map: tex,
          transparent: true,
          opacity: r % 2 === 0 ? 0.46 : 0.34,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });

        this.windRibbonsContainer.add(new THREE.Mesh(ribbonGeo, ribbonMat));
      }

      // Si la llave de octava está abierta, agregamos dos finas hebras de viento saliendo del tudel
      if (octaveOpen) {
        const oct = this.keyObjects["octava"];
        [-0.08, 0.08].forEach((offset, idx) => {
          const pA = oct.escapePos.clone().addScaledVector(oct.escapeDir, -0.05);
          const pB = oct.escapePos
            .clone()
            .addScaledVector(oct.escapeDir, 0.55)
            .add(new THREE.Vector3(offset, 0.12, offset));
          const pC = oct.escapePos
            .clone()
            .addScaledVector(oct.escapeDir, 1.25)
            .add(new THREE.Vector3(offset * 2.4, 0.26, offset * 2));

          const tex = this.baseWindTex.clone();
          tex.needsUpdate = true;
          tex.repeat.set(1.6, 1);
          this.windTextures.push({ tex, speed: 1.7 + idx * 0.25, isStaticIntake: false });

          const octMesh = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pA, pB, pC]), 24, 0.028, 8, false),
            new THREE.MeshBasicMaterial({
              color: 0xe6f8ff,
              map: tex,
              transparent: true,
              opacity: 0.56,
              depthWrite: false,
              blending: THREE.AdditiveBlending
            })
          );
          this.windRibbonsContainer.add(octMesh);
        });
      }
    }

    /* ----------------------------------------------------------------------
       6. API PÚBLICA PARA LA INTERFAZ
       ---------------------------------------------------------------------- */
    setKeyState(keyId, isClosed) {
      if (!(keyId in this.keyClosedState)) return;
      this.keyClosedState[keyId] = isClosed;
      this._rebuildWindRibbons();
    }

    setAllKeys(closedList) {
      const set = new Set(closedList);
      ["si", "la", "sol", "fa", "mi", "re", "campana_grave"].forEach((id) => {
        this.keyClosedState[id] = set.has(id);
      });
      this._rebuildWindRibbons();
    }

    toggleKey(keyId) {
      if (!(keyId in this.keyClosedState)) return false;
      this.keyClosedState[keyId] = !this.keyClosedState[keyId];
      this._rebuildWindRibbons();
      return this.keyClosedState[keyId];
    }

    getKeyStates() {
      return Object.assign({}, this.keyClosedState);
    }

    getActiveEscapeInfo() {
      const order = ["si", "la", "sol", "fa", "mi", "re", "campana_grave"];
      for (let i = 0; i < order.length; i++) {
        const id = order[i];
        if (!this.keyClosedState[id]) {
          const obj = this.keyObjects[id];
          return {
            keyId: id,
            isBell: false,
            boreT: obj.boreT,
            pos: obj.escapePos,
            dir: obj.escapeDir
          };
        }
      }
      return {
        keyId: "campana_boca",
        isBell: true,
        boreT: 1.0,
        pos: this.bellEscapePos,
        dir: this.bellEscapeDir
      };
    }

    setAirflow(enabled) {
      this.airflowOn = enabled;
      this.airflowGroup.visible = enabled;

      this.brassShellMats.forEach((mat) => {
        mat.transparent = enabled;
        mat.opacity = enabled ? 0.36 : 1.0;
        mat.depthWrite = !enabled;
        mat.needsUpdate = true;
      });
    }

    focusPart(partId, focusCfg) {
      this.selectedPart = partId;
      if (focusCfg) {
        this.targetCamera.targetX = focusCfg.targetX;
        this.targetCamera.targetY = focusCfg.targetY;
        this.targetCamera.yaw = focusCfg.yaw;
        this.targetCamera.pitch = focusCfg.pitch;
        this.targetCamera.dist = focusCfg.dist;
      }
    }

    clearFocus() {
      this.selectedPart = null;
    }

    _computeDefaultCamera() {
      const w = (this.container && this.container.clientWidth) || window.innerWidth;
      const h = (this.container && this.container.clientHeight) || window.innerHeight;
      const aspect = w / Math.max(1, h);

      // En móviles verticales alejamos levemente la cámara para que entre boquilla y campana completas
      const isPortrait = aspect < 0.88;
      const dist = isPortrait
        ? Math.min(20.5, Math.max(15.2, 13.4 * (0.94 / Math.max(0.46, aspect))))
        : 13.4;

      return {
        yaw: 0.22,
        pitch: 0.03,
        dist,
        targetX: isPortrait ? 0.22 : 0.28,
        targetY: isPortrait ? 0.22 : 0.35,
        targetZ: 0
      };
    }

    _updateDrawerOffsets() {
      const w = (this.container && this.container.clientWidth) || window.innerWidth;
      const h = (this.container && this.container.clientHeight) || window.innerHeight;
      const isMobileBottomSheet = w <= 900 && h > 540;

      if (!this.isDrawerOpen) {
        this.drawerOffsetX = 0;
        this.drawerOffsetY = 0;
      } else if (isMobileBottomSheet) {
        // En celular vertical el panel sale desde abajo: subimos el saxo para que siga visible
        this.drawerOffsetX = 0;
        this.drawerOffsetY = -1.85;
      } else {
        this.drawerOffsetX = 1.1;
        this.drawerOffsetY = 0;
      }
    }

    resetView() {
      this.defaultCamera = this._computeDefaultCamera();
      Object.assign(this.targetCamera, this.defaultCamera);
    }

    zoomBy(delta) {
      this.targetCamera.dist = Math.max(3.2, Math.min(23, this.targetCamera.dist + delta));
    }

    setDrawerOpen(isOpen) {
      this.isDrawerOpen = Boolean(isOpen);
      this._updateDrawerOffsets();
    }

    _clearActiveHighlight() {
      if (!this.activeHighlight) return;
      this.activeHighlight.meshes.forEach((m) => {
        if (m.material && m.material.emissive) {
          m.material.emissive.setHex(0x000000);
          m.material.emissiveIntensity = 1.0;
        }
      });
      this.activeHighlight = null;
    }

    // Enfoca una pieza/llave específica y la hace brillar (y pulsar si es móvil)
    highlightTarget(targetId) {
      const target = this.highlightTargets[targetId];
      if (!target) return;

      this._clearActiveHighlight();

      // Clonamos el material solo en la pieza enfocada para que no brille nada ajeno
      target.meshes.forEach((m) => {
        if (!m.userData._isolatedMat && m.material && m.material.clone) {
          m.material = m.material.clone();
          m.userData._isolatedMat = true;
        }
      });

      this.activeHighlight = {
        id: targetId,
        meshes: target.meshes,
        keyId: target.keyId,
        start: this.clock.getElapsedTime(),
        duration: 3.0
      };

      if (target.focus) {
        this.focusPart(this.selectedPart, target.focus);
      }
    }

    /* ----------------------------------------------------------------------
       7. CONTROLES DE CÁMARA (mouse + 1 dedo rotar + 2 dedos pinch-to-zoom)
       ---------------------------------------------------------------------- */
    _bindEvents() {
      const dom = this.renderer.domElement;

      dom.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;

        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (this.activePointers.size === 1) {
          this.isDragging = true;
          this.isPinching = false;
          this.dragMoved = false;
          this.pointerDownPos = { x: e.clientX, y: e.clientY };
          this.lastPointer = { x: e.clientX, y: e.clientY };
          dom.style.cursor = "grabbing";
        } else if (this.activePointers.size === 2) {
          // Dos dedos activos: pasamos a modo zoom táctil (pinch)
          this.isPinching = true;
          this.isDragging = false;
          this.dragMoved = true;
          const pts = Array.from(this.activePointers.values());
          this.prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        }
      });

      window.addEventListener("pointermove", (e) => {
        if (this.activePointers.has(e.pointerId)) {
          this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }

        // Gesto pinch con 2 dedos para acercar o alejar en celulares y tablets
        if (this.isPinching && this.activePointers.size === 2) {
          const pts = Array.from(this.activePointers.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (this.prevPinchDist !== null) {
            const delta = (this.prevPinchDist - dist) * 0.045;
            this.zoomBy(delta);
          }
          this.prevPinchDist = dist;
          return;
        }

        if (this.isDragging && this.activePointers.size === 1) {
          const dx = e.clientX - this.lastPointer.x;
          const dy = e.clientY - this.lastPointer.y;
          this.lastPointer = { x: e.clientX, y: e.clientY };

          const threshold = e.pointerType === "touch" ? 9 : 5;
          if (
            Math.hypot(
              e.clientX - this.pointerDownPos.x,
              e.clientY - this.pointerDownPos.y
            ) > threshold
          ) {
            this.dragMoved = true;
          }

          this.targetCamera.yaw -= dx * 0.0085;
          this.targetCamera.pitch = Math.max(
            -1.15,
            Math.min(1.15, this.targetCamera.pitch + dy * 0.0065)
          );
          return;
        }

        if (e.pointerType === "mouse") {
          const hit = this._raycast(e);
          this.hoveredKeyId =
            hit && hit.object.userData.keyId ? hit.object.userData.keyId : null;
          dom.style.cursor = hit ? "pointer" : "grab";
        }
      });

      const handlePointerEnd = (e) => {
        const wasSingleTap =
          this.isDragging && !this.isPinching && !this.dragMoved && this.activePointers.size === 1;

        this.activePointers.delete(e.pointerId);

        if (this.activePointers.size < 2) {
          this.isPinching = false;
          this.prevPinchDist = null;
        }

        if (this.activePointers.size === 1) {
          // Si levantó un dedo después del pinch, retoma suavemente el arrastre sin saltos
          const remaining = Array.from(this.activePointers.values())[0];
          this.lastPointer = { x: remaining.x, y: remaining.y };
          this.isDragging = true;
          this.dragMoved = true;
          return;
        }

        this.isDragging = false;
        dom.style.cursor = "grab";

        if (wasSingleTap) {
          const hit = this._raycast(e);
          if (hit) {
            const { partId, keyId } = hit.object.userData;
            if (keyId && this.callbacks.onKeyClick) {
              this.callbacks.onKeyClick(keyId);
            } else if (partId && this.callbacks.onPartClick) {
              this.callbacks.onPartClick(partId);
            }
          } else if (this.callbacks.onEmptyClick) {
            this.callbacks.onEmptyClick();
          }
        }
      };

      window.addEventListener("pointerup", handlePointerEnd);
      window.addEventListener("pointercancel", handlePointerEnd);

      dom.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          this.zoomBy(e.deltaY * 0.007);
        },
        { passive: false }
      );

      dom.addEventListener("dblclick", () => {
        this.resetView();
      });

      window.addEventListener("resize", () => {
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
        this.defaultCamera = this._computeDefaultCamera();
        this._updateDrawerOffsets();
        if (!this.selectedPart) {
          this.targetCamera.dist = this.defaultCamera.dist;
          this.targetCamera.targetX = this.defaultCamera.targetX;
          this.targetCamera.targetY = this.defaultCamera.targetY;
        }
      });
    }

    _raycast(e) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
      return hits.length > 0 ? hits[0] : null;
    }

    /* ----------------------------------------------------------------------
       8. BUCLE DE ANIMACIÓN EN TIEMPO REAL
       ---------------------------------------------------------------------- */
    _animate() {
      requestAnimationFrame(() => this._animate());

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.getElapsedTime();

      const ease = 1 - Math.exp(-8 * dt);
      this.cameraState.yaw += (this.targetCamera.yaw - this.cameraState.yaw) * ease;
      this.cameraState.pitch += (this.targetCamera.pitch - this.cameraState.pitch) * ease;
      this.cameraState.dist += (this.targetCamera.dist - this.cameraState.dist) * ease;
      this.cameraState.targetX +=
        (this.targetCamera.targetX + this.drawerOffsetX - this.cameraState.targetX) * ease;
      this.cameraState.targetY +=
        (this.targetCamera.targetY + this.drawerOffsetY - this.cameraState.targetY) * ease;

      const rHoriz = this.cameraState.dist * Math.cos(this.cameraState.pitch);
      this.camera.position.set(
        this.cameraState.targetX + Math.sin(this.cameraState.yaw) * rHoriz,
        this.cameraState.targetY + Math.sin(this.cameraState.pitch) * this.cameraState.dist,
        Math.cos(this.cameraState.yaw) * rHoriz
      );
      this.camera.lookAt(
        this.cameraState.targetX,
        this.cameraState.targetY,
        this.cameraState.targetZ
      );

      if (this.callbacks.onCameraOrbit) {
        this.callbacks.onCameraOrbit(this.cameraState.yaw, this.cameraState.pitch);
      }

      // Animación suave de las llaves articuladas (+ pulso mecánico si está resaltada)
      const hl = this.activeHighlight;
      let hlProgress = 0;
      let hlWave = 0;
      if (hl) {
        hlProgress = (elapsed - hl.start) / hl.duration;
        if (hlProgress >= 1) {
          this._clearActiveHighlight();
        } else {
          const fade = hlProgress > 0.72 ? (1 - hlProgress) / 0.28 : 1;
          hlWave = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(hlProgress * Math.PI * 5))) * fade;
          hl.meshes.forEach((m) => {
            if (m.material && m.material.emissive) {
              m.material.emissive.setHex(0xf4f366);
              m.material.emissiveIntensity = 0.85 * hlWave;
            }
          });
        }
      }

      Object.keys(this.keyObjects).forEach((id) => {
        const k = this.keyObjects[id];
        const isClosed = this.keyClosedState[id];
        let goalAngle = isClosed ? 0 : k.openAngle;

        // Si el usuario cliqueó esta llave desde el texto, la movemos suavemente para mostrarla
        if (this.activeHighlight && this.activeHighlight.keyId === id) {
          const demoLift = Math.sin(hlProgress * Math.PI * 3) * 0.5 + 0.5;
          goalAngle = k.openAngle * (0.35 + 0.65 * demoLift);
        }

        k.currentAngle += (goalAngle - k.currentAngle) * (1 - Math.exp(-14 * dt));
        k.pivot.rotation[k.axis] = k.currentAngle;

        const isHighlightedKey = this.activeHighlight && this.activeHighlight.keyId === id;
        if (!isHighlightedKey) {
          const isHover = this.hoveredKeyId === id;
          k.cupMat.emissive.setHex(isHover ? 0x4b4a14 : 0x000000);
        }
      });

      // Micro-vibración de la caña cuando el viento fluye
      if (this.reedMesh) {
        this.reedMesh.rotation.z = this.airflowOn
          ? 0.09 + Math.sin(elapsed * 65) * 0.032
          : 0.09;
      }

      // Desplazamiento continuo de las cintas de viento celeste muy clarito
      if (this.airflowOn) {
        const octaveOpen = !this.keyClosedState["octava"];
        const speedMult = octaveOpen ? 1.45 : 1.0;

        this.windTextures.forEach((item) => {
          item.tex.offset.x -= dt * item.speed * speedMult;
        });

        const escape = this.getActiveEscapeInfo();
        const qAlign = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 0, 1),
          escape.dir
        );
        const baseScale = escape.isBell ? 2.0 : 0.72;

        this.windWaveRings.forEach((ring) => {
          ring.userData.phase = (ring.userData.phase + dt * 0.58 * speedMult) % 1;
          const p = ring.userData.phase;
          ring.position
            .copy(escape.pos)
            .addScaledVector(escape.dir, p * (escape.isBell ? 1.7 : 1.15));
          ring.quaternion.copy(qAlign);
          const s = baseScale * (0.45 + p * 1.45);
          ring.scale.set(s, s, s);
          ring.material.opacity = (1 - p) * 0.36;
        });
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  global.Saxo3D = Saxo3D;
})(window);
