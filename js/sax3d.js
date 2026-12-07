/* ==========================================================================
   MOTOR 3D FOTORREALISTA 2K Y CINEMÁTICA REAL DEL SAXOFÓN ALTO (js/sax3d.js)
   - Fidelidad geométrica y de orientación cilíndrica basada en el saxofón
     alto Yamaha de referencia (boquilla a la izquierda, campana a la derecha,
     nácares frontales-derechos, llaves laterales y meñique derecho al frente-
     izquierdo, llaves de palma arriba-derecha, mesa de meñique izquierdo junto
     a la campana y protectores plateados estampados y calados con bisel).
   - Materiales PBR 2K provistos por SaxTextures2K (Normal Maps RGB Sobel,
     grabado floral 2K en V, corcho celular, nácar cóncavo, caña rebajada y
     cuero plisado con huella de asiento).
   - Las 21 teclas reales de ejecución son interactuables: al presionarlas,
     deprimen su botón/espátula, rotan físicamente su varilla sobre los postes,
     accionan los puentes acoplados (doble octava automática, Do cruzado, Bis,
     Fa♯, Sol♯ articulado y arrastre Si♭->Si grave) y mueven las 22 cazoletas
     / chimeneas sincronizadas con el flujo de viento celeste.
   ========================================================================== */

(function (global) {
  /* ------------------------------------------------------------------------
     1. GENERADOR DE TUBO CÓNICO DE ALTA DENSIDAD SIN TORSIÓN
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

    // Unificamos las normales a lo largo de la costura UV (j=0 y j=radialSegments)
    // para que los tubos y la campana sean 100% lisos y sin línea de unión visible
    const normAttr = geom.attributes.normal;
    for (let i = 0; i <= tubularSegments; i++) {
      const a = i * row;
      const b = i * row + radialSegments;
      const nx = normAttr.getX(a) + normAttr.getX(b);
      const ny = normAttr.getY(a) + normAttr.getY(b);
      const nz = normAttr.getZ(a) + normAttr.getZ(b);
      const len = Math.hypot(nx, ny, nz) || 1;
      normAttr.setXYZ(a, nx / len, ny / len, nz / len);
      normAttr.setXYZ(b, nx / len, ny / len, nz / len);
    }
    normAttr.needsUpdate = true;

    return geom;
  }

  // Geometría cóncava real para botones de nácar (dished pearl inlay)
  function createConcavePearlGeometry(radius, thickness) {
    const pts = [
      new THREE.Vector2(0.001, thickness * 0.28),
      new THREE.Vector2(radius * 0.38, thickness * 0.31),
      new THREE.Vector2(radius * 0.72, thickness * 0.41),
      new THREE.Vector2(radius * 0.94, thickness * 0.52),
      new THREE.Vector2(radius, thickness * 0.44),
      new THREE.Vector2(radius, 0),
      new THREE.Vector2(0.001, 0)
    ];
    return new THREE.LatheGeometry(pts, 28);
  }

  // Textura etérea para cintas de viento celeste muy clarito
  function createWindRibbonTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 512, 128);

    const streaks = [
      { x: 10, y: 64, len: 220, h: 36, a: 0.72 },
      { x: 245, y: 42, len: 195, h: 26, a: 0.56 },
      { x: 135, y: 84, len: 245, h: 28, a: 0.52 },
      { x: 335, y: 68, len: 165, h: 32, a: 0.62 }
    ];

    streaks.forEach((s) => {
      const grad = ctx.createLinearGradient(s.x, 0, s.x + s.len, 0);
      grad.addColorStop(0.0, "rgba(218, 245, 255, 0)");
      grad.addColorStop(0.28, `rgba(210, 242, 255, ${s.a})`);
      grad.addColorStop(0.65, `rgba(240, 252, 255, ${s.a * 0.92})`);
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
     2. CLASE PRINCIPAL: Saxo3D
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
      this.hoveredTouchId = null;

      // Registros cinemáticos separados:
      // - touchObjects[touchId]: la tecla/espátula/nácar que presiona el dedo + varilla asociada
      // - cupObjects[cupId]: la cazoleta + zapatilla que sella o destapa una chimenea acústica
      // - rodObjects[rodId]: varillas longitudinales que giran visiblemente sobre sus postes
      this.touchObjects = {};
      this.cupObjects = {};
      this.rodObjects = {};
      this.partMeshes = {};
      this.brassShellMats = [];
      this.interactiveMeshes = [];
      this.highlightTargets = {};
      this.activeHighlight = null;

      // Conjunto real de teclas presionadas por las manos (inicio: Sol4 -> k1 + k2 + k3)
      this.pressedTouches = new Set(["k1", "k2", "k3"]);
      this.acousticState = resolverAcusticaSaxo(this.pressedTouches);

      this._lastWindSignature = "";
      this.windTextures = [];
      this.windWaveRings = [];

      this._initRenderer();
      this._initLights();
      this._buildMaterials();
      this._buildSaxophone();
      this._buildWindAirflowSystem();
      this._recomputeKinematics();
      this._bindEvents();

      this.clock = new THREE.Clock();
      this._animate();
    }

    _computeDefaultCamera() {
      const w = (this.container && this.container.clientWidth) || window.innerWidth;
      const h = (this.container && this.container.clientHeight) || window.innerHeight;
      const aspect = w / Math.max(1, h);
      const isPortrait = aspect < 0.88;
      const dist = isPortrait
        ? Math.min(20.8, Math.max(15.2, 13.3 * (0.94 / Math.max(0.46, aspect))))
        : 13.3;

      // Ángulo de catálogo Yamaha idéntico a la foto de referencia
      return {
        yaw: 0.08,
        pitch: 0.02,
        dist,
        targetX: isPortrait ? 0.18 : 0.24,
        targetY: isPortrait ? 0.2 : 0.32,
        targetZ: 0
      };
    }

    _initRenderer() {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(33, w / h, 0.08, 100);

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.92;
      this.renderer.physicallyCorrectLights = true;

      this.maxAniso = this.renderer.capabilities.getMaxAnisotropy
        ? Math.min(16, this.renderer.capabilities.getMaxAnisotropy())
        : 8;

      this.container.appendChild(this.renderer.domElement);

      global.SaxTextures2K.buildPhotorealStudioHDRI(this.renderer, (envTex) => {
        this.scene.environment = envTex;
      });

      this.raycaster = new THREE.Raycaster();
      this.pointerNDC = new THREE.Vector2();
    }

    _initLights() {
      // Iluminación envolvente cálida y equilibrada: brillo sedoso sin sombras duras ni destellos quemados
      const hemi = new THREE.HemisphereLight(0xfff5e6, 0x5c4834, 1.05);
      this.scene.add(hemi);

      // Luz principal difusa de estudio con sombra proyectada suave
      const keyLight = new THREE.DirectionalLight(0xffeed6, 1.12);
      keyLight.position.set(-5.8, 7.2, 10.6);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 25;
      keyLight.shadow.camera.left = -4.2;
      keyLight.shadow.camera.right = 4.8;
      keyLight.shadow.camera.top = 6.2;
      keyLight.shadow.camera.bottom = -5.2;
      keyLight.shadow.bias = -0.00035;
      keyLight.shadow.normalBias = 0.022;
      keyLight.shadow.radius = 4.6;
      this.scene.add(keyLight);

      // Relleno lateral derecho suave (sin segunda sombra dura) para modelar volumen y grabado
      const fillRight = new THREE.DirectionalLight(0xfff2df, 0.78);
      fillRight.position.set(8.6, 4.2, 8.0);
      this.scene.add(fillRight);

      // Contraluz suave superior-trasero para perfilar la silueta sin quemar cantos
      const rimBack = new THREE.DirectionalLight(0xe6eef9, 0.5);
      rimBack.position.set(1.6, 9.2, -9.2);
      this.scene.add(rimBack);

      // Rebote cálido inferior de madera para iluminar la curva del codo
      const floorWarm = new THREE.DirectionalLight(0xdca86c, 0.44);
      floorWarm.position.set(0.6, -9.2, 5.2);
      this.scene.add(floorWarm);
    }

    _buildMaterials() {
      this.mats = global.SaxTextures2K.buildSaxMaterialBank2K(this.maxAniso);
      this.brassShellMats = [
        this.mats.brassNeck,
        this.mats.brassBody,
        this.mats.brassBell
      ];
    }

    _tagPart(obj, partId, touchId) {
      obj.traverse((child) => {
        if (child.isMesh) {
          child.userData.partId = partId;
          if (touchId) child.userData.touchId = touchId;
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

    _registerHighlight(id, objects, focus, touchId) {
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
      this.highlightTargets[id] = { meshes, focus, touchId: touchId || null };
    }

    /* ----------------------------------------------------------------------
       GEOMETRÍA ANALÍTICA DEL CONO Y HELPERS LIBRES DE COLISIONES
       θ = 0 apunta a +Z (frente a cámara), +π/2 apunta a +X (lado campana),
       -π/2 apunta a -X (lado músico / boquilla).
       ---------------------------------------------------------------------- */
    _bodyRadiusAtY(y) {
      const t = (3.38 - y) / (3.38 - -2.86);
      return 0.212 + Math.max(0, Math.min(1, t)) * (0.478 - 0.212);
    }

    _bodyPoint(y, theta, extraR) {
      const r = this._bodyRadiusAtY(y) + (extraR || 0);
      return new THREE.Vector3(Math.sin(theta) * r, y, Math.cos(theta) * r);
    }

    _bodyNormal(theta) {
      return new THREE.Vector3(Math.sin(theta), 0, Math.cos(theta));
    }

    // Costilla longitudinal de latón (rib plate) soldada sobre el cuerpo bajo una fila de postes
    _addBrassRibStrip(parent, yTop, yBot, theta, width) {
      const steps = 16;
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const y = yTop + (yBot - yTop) * (i / steps);
        pts.push(this._bodyPoint(y, theta, 0.008));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const rib = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 20, width || 0.028, 8, false),
        this.mats.brassHardware
      );
      rib.scale.set(1, 1, 0.55);
      parent.add(rib);
      return rib;
    }

    // Poste dorado torneado con base soldada + esfera perforada para el eje de varilla
    _addTurnedPost(parent, y, theta, height) {
      const start = this._bodyPoint(y, theta, -0.005);
      const normal = this._bodyNormal(theta);

      const post = new THREE.Group();
      post.position.copy(start);
      post.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

      const foot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.038, 0.056, 0.032, 16),
        this.mats.brassHardware
      );
      foot.position.y = 0.015;
      post.add(foot);

      const ao = new THREE.Mesh(
        new THREE.TorusGeometry(0.056, 0.007, 8, 18),
        this.mats.solderAO
      );
      ao.rotation.x = Math.PI / 2;
      ao.position.y = 0.005;
      post.add(ao);

      const waist = new THREE.Mesh(
        new THREE.CylinderGeometry(0.021, 0.032, height, 14),
        this.mats.brassHardware
      );
      waist.position.y = height * 0.5;
      post.add(waist);

      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.037, 16, 12),
        this.mats.brassHardware
      );
      ball.position.y = height;
      post.add(ball);

      parent.add(post);
      return this._bodyPoint(y, theta, height);
    }

    // Varilla plateada articulada real que GIRA sobre su propio eje cuando se acciona su tecla
    _createRotatingRod(parent, rodId, pTop, pBot, radius, postAnglesY) {
      const axis = new THREE.Vector3().subVectors(pBot, pTop);
      const len = axis.length();
      const mid = new THREE.Vector3().addVectors(pTop, pBot).multiplyScalar(0.5);
      const dir = axis.clone().normalize();

      const holder = new THREE.Group();
      holder.position.copy(mid);
      holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

      // Grupo interno que rota alrededor de su eje local Y (la línea exacta de la varilla)
      const spinner = new THREE.Group();
      holder.add(spinner);

      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, len, 16),
        this.mats.silver
      );
      spinner.add(shaft);

      // Ranura/chaveta longitudinal y tornillos de extremo para que el giro de la varilla sea visible
      const spline = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 0.45, len * 0.92, radius * 0.55),
        this.mats.brassHardware
      );
      spline.position.set(radius * 0.82, 0, 0);
      spinner.add(spline);

      [-len * 0.5, len * 0.5].forEach((ey) => {
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(radius * 1.22, radius * 1.22, 0.025, 14),
          this.mats.steelBlueSpring
        );
        cap.position.y = ey;
        spinner.add(cap);
      });

      parent.add(holder);

      if (postAnglesY) {
        postAnglesY.forEach((cfg) => {
          this._addTurnedPost(parent, cfg.y, cfg.theta, cfg.offset);
        });
      }

      this.rodObjects[rodId] = {
        holder,
        spinner,
        pTop,
        pBot,
        dir,
        mid,
        currentAngle: 0,
        goalAngle: 0
      };
      return this.rodObjects[rodId];
    }

    // Brazo curvo libre de colisiones entre dos puntos exteriores al tubo
    _createCurvedArm(pStart, pEnd, midPushDir, midPushAmt, radius, mat) {
      const mid = new THREE.Vector3()
        .addVectors(pStart, pEnd)
        .multiplyScalar(0.5)
        .addScaledVector(midPushDir, midPushAmt);
      const curve = new THREE.CatmullRomCurve3([pStart, mid, pEnd]);
      return new THREE.Mesh(
        new THREE.TubeGeometry(curve, 14, radius || 0.019, 10, false),
        mat || this.mats.silver
      );
    }

    // Construye una chimenea de latón + cazoleta plateada articulada con zapatilla de cuero 2K y resonador
    _buildBodyToneHoleAndCup(parent, spec) {
      // spec: { cupId, y, thetaCup, cupR, thetaHinge, hingeOffset, boreT, restClosed }
      const chimneyH = spec.chimneyH || 0.125;
      const chimneyR = spec.cupR * 0.81;
      const normalCup = this._bodyNormal(spec.thetaCup);
      const surfCup = this._bodyPoint(spec.y, spec.thetaCup, -0.008);
      const rimPos = this._bodyPoint(spec.y, spec.thetaCup, chimneyH);

      // Grupo fijo de la chimenea soldada al cuerpo
      const chGroup = new THREE.Group();
      chGroup.position.copy(surfCup);
      chGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normalCup);

      const wall = new THREE.Mesh(
        new THREE.CylinderGeometry(chimneyR, chimneyR * 1.09, chimneyH + 0.008, 32, 1, true),
        this.mats.brassHardware
      );
      wall.position.y = (chimneyH + 0.008) * 0.5;
      chGroup.add(wall);

      const ao = new THREE.Mesh(
        new THREE.TorusGeometry(chimneyR * 1.08, 0.012, 8, 28),
        this.mats.solderAO
      );
      ao.rotation.x = Math.PI / 2;
      ao.position.y = 0.01;
      chGroup.add(ao);

      const rolledLip = new THREE.Mesh(
        new THREE.TorusGeometry(chimneyR, 0.013, 10, 32),
        this.mats.brassHardware
      );
      rolledLip.rotation.x = Math.PI / 2;
      rolledLip.position.y = chimneyH;
      chGroup.add(rolledLip);

      const darkBore = new THREE.Mesh(
        new THREE.CircleGeometry(chimneyR * 0.93, 28),
        this.mats.holeDark
      );
      darkBore.rotation.x = -Math.PI / 2;
      darkBore.position.y = chimneyH * 0.92;
      chGroup.add(darkBore);

      parent.add(chGroup);

      // Bisagra articulada sobre su varilla correspondiente (eje vertical Y)
      const hingeWorld = this._bodyPoint(spec.y, spec.thetaHinge, spec.hingeOffset);
      const pivot = new THREE.Group();
      pivot.position.copy(hingeWorld);

      // Manguito cilíndrico que abraza la varilla
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, spec.sleeveLen || 0.16, 16),
        this.mats.silver
      );
      pivot.add(sleeve);

      // Posición local del asiento de la cazoleta respecto al eje de bisagra
      const seatWorld = rimPos.clone().addScaledVector(normalCup, 0.018);
      const seatLocal = seatWorld.clone().sub(hingeWorld);

      // Cazoleta plateada abombada de dos niveles (estilo Yamaha real)
      const cupHolder = new THREE.Group();
      cupHolder.position.copy(seatLocal);
      cupHolder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normalCup);

      const cupMat = this.mats.silver.clone();
      const skirt = new THREE.Mesh(
        new THREE.CylinderGeometry(spec.cupR * 0.93, spec.cupR, 0.044, 34),
        cupMat
      );
      skirt.position.y = 0.024;
      cupHolder.add(skirt);

      const dome = new THREE.Mesh(
        new THREE.CylinderGeometry(spec.cupR * 0.56, spec.cupR * 0.93, 0.028, 32),
        cupMat
      );
      dome.position.y = 0.058;
      cupHolder.add(dome);

      // Zapatilla de cuero 2K + resonador abovedado con remache central
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(spec.cupR * 0.9, spec.cupR * 0.9, 0.028, 28),
        this.mats.padLeather
      );
      pad.position.y = 0.004;
      cupHolder.add(pad);

      const resonator = new THREE.Mesh(
        new THREE.CylinderGeometry(spec.cupR * 0.46, spec.cupR * 0.52, 0.012, 24),
        this.mats.silver
      );
      resonator.position.y = -0.011;
      cupHolder.add(resonator);

      const rivet = new THREE.Mesh(
        new THREE.SphereGeometry(spec.cupR * 0.12, 12, 10),
        this.mats.brassHardware
      );
      rivet.position.y = -0.015;
      cupHolder.add(rivet);

      pivot.add(cupHolder);

      // Brazo curvo exterior desde el manguito hasta el lomo de la cazoleta (cero choque con el cono)
      const midAngle = (spec.thetaCup + spec.thetaHinge) * 0.5;
      const outMidDir = this._bodyNormal(midAngle);
      const armEndLocal = seatLocal.clone().addScaledVector(normalCup, 0.052);
      pivot.add(
        this._createCurvedArm(
          new THREE.Vector3(0, 0, 0),
          armEndLocal,
          outMidDir,
          0.075,
          0.02,
          cupMat
        )
      );

      parent.add(pivot);

      // Dirección de giro para ABRIR hacia afuera (alejándose radialmente del tubo):
      // Cross((0,1,0), hinge->cup) · normalCup determina el signo exacto del ángulo Y!
      const crossDot =
        seatLocal.z * normalCup.x - seatLocal.x * normalCup.z;
      const openSign = crossDot >= 0 ? 1 : -1;
      const openAngle = openSign * (spec.openMag || 0.34);

      this.cupObjects[spec.cupId] = {
        pivot,
        axis: "y",
        openAngle,
        currentAngle: spec.restClosed ? 0 : openAngle,
        cupMat,
        padMesh: pad,
        escapePos: rimPos.clone().addScaledVector(normalCup, 0.05),
        escapeDir: normalCup.clone(),
        boreT: spec.boreT,
        rodId: spec.rodId || null
      };

      return { pivot, cupHolder, cupMat, pad, rimPos, normalCup, hingeWorld };
    }

    _buildSaxophone() {
      this.saxRoot = new THREE.Group();
      this.scene.add(this.saxRoot);

      // Curvas maestras del instrumento (proporciones fieles al Yamaha Alto de referencia)
      this.neckCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.46, 4.82, 0),
        new THREE.Vector3(-0.90, 4.54, 0),
        new THREE.Vector3(-0.28, 4.08, 0),
        new THREE.Vector3(0.0, 3.38, 0)
      ]);
      this.neckRadiusAtT = (t) => 0.134 + t * (0.212 - 0.134);

      // Curva de codo y campana con apertura diagonal real fiel al saxofón alto Yamaha
      this.bowBellCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0,  -2.86, 0),
        new THREE.Vector3(0.12, -3.86, 0),
        new THREE.Vector3(0.74, -4.22, 0),
        new THREE.Vector3(1.36, -3.84, 0),
        new THREE.Vector3(1.50, -2.74, 0),
        new THREE.Vector3(1.62, -1.58, 0),
        new THREE.Vector3(1.80, -0.84, 0),
        new THREE.Vector3(2.14, -0.44, 0)
      ]);
      // Perfil C2 continuo (sin quiebres ni pinzamientos) con campana acampanada elegante
      this.bowBellRadiusAtT = (t) => {
        const cone = 0.478 + t * 0.255;
        const u = Math.max(0, (t - 0.56) / 0.44);
        const flare = u * u * u * 0.31;
        return cone + flare;
      };

      const p0 = this.neckCurve.getPointAt(0);
      const tOut = this.neckCurve.getTangentAt(0).clone().negate().normalize();
      this.mouthpieceTipPos = p0.clone().addScaledVector(tOut, 1.08);
      this.mouthpieceInDir = tOut.clone().negate();

      this.boreCurve = new THREE.CatmullRomCurve3([
        this.mouthpieceTipPos.clone(),
        p0.clone(),
        this.neckCurve.getPointAt(0.45),
        this.neckCurve.getPointAt(0.82),
        new THREE.Vector3(0.0, 3.38, 0),
        new THREE.Vector3(0.0, 1.5, 0),
        new THREE.Vector3(0.0, -0.5, 0),
        new THREE.Vector3(0.0, -2.86, 0),
        this.bowBellCurve.getPointAt(0.22),
        this.bowBellCurve.getPointAt(0.38),
        this.bowBellCurve.getPointAt(0.52),
        this.bowBellCurve.getPointAt(0.68),
        this.bowBellCurve.getPointAt(0.85),
        this.bowBellCurve.getPointAt(1.0)
      ]);

      this._buildNeckAndMouthpiece();
      this._buildBodyAndFullKeywork();
      this._buildBowBellAndFiligreeGuards();
    }

    /* ----------------------------------------------------------------------
       01 & 02 · BOQUILLA, CAÑA, ABRAZADERA MOLETEADA, TUDEL Y OCTAVA SUPERIOR
       ---------------------------------------------------------------------- */
    _buildNeckAndMouthpiece() {
      const neckGroup = new THREE.Group();
      const mouthGroup = new THREE.Group();

      // Tubo cónico dorado 2K del tudel (alta densidad 72×48)
      const neckMesh = new THREE.Mesh(
        createConicalTube(this.neckCurve, 72, 48, this.neckRadiusAtT),
        this.mats.brassNeck
      );
      neckGroup.add(neckMesh);

      // Espiga inferior de encastre del tudel
      const tenonRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.218, 0.016, 12, 36),
        this.mats.brassHardware
      );
      tenonRing.rotation.x = Math.PI / 2;
      tenonRing.position.set(0, 3.4, 0);
      neckGroup.add(tenonRing);

      // Marco ortonormal colineal exacto en la punta del tudel
      const p0 = this.neckCurve.getPointAt(0);
      const tOut = this.neckCurve.getTangentAt(0).clone().negate().normalize();
      const yUp = new THREE.Vector3(tOut.y, -tOut.x, 0).normalize();
      const zSide = new THREE.Vector3().crossVectors(tOut, yUp).normalize();
      const mpQuat = new THREE.Quaternion().setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(tOut, yUp, zSide)
      );

      // Corcho celular 2K continuo
      const collarMount = new THREE.Group();
      collarMount.position.copy(p0);
      collarMount.quaternion.copy(mpQuat);

      const corkProfile = [
        new THREE.Vector2(0.135, -0.35),
        new THREE.Vector2(0.153, -0.32),
        new THREE.Vector2(0.153, 0.07),
        new THREE.Vector2(0.145, 0.1)
      ];
      const corkGeo = new THREE.LatheGeometry(corkProfile, 40);
      corkGeo.rotateZ(-Math.PI / 2);
      const corkMesh = new THREE.Mesh(corkGeo, this.mats.cork);
      collarMount.add(corkMesh);
      neckGroup.add(collarMount);

      // Boquilla de ebonita torneada con tabla plana inferior y compensador superior
      const mpMount = new THREE.Group();
      mpMount.position.copy(p0);
      mpMount.quaternion.copy(mpQuat);

      const mpProfile = [
        new THREE.Vector2(0.152, 0.0),
        new THREE.Vector2(0.181, 0.02),
        new THREE.Vector2(0.183, 0.2),
        new THREE.Vector2(0.178, 0.38),
        new THREE.Vector2(0.165, 0.55),
        new THREE.Vector2(0.138, 0.74),
        new THREE.Vector2(0.095, 0.92),
        new THREE.Vector2(0.052, 1.05),
        new THREE.Vector2(0.022, 1.095),
        new THREE.Vector2(0.001, 1.1)
      ];
      const mpGeo = new THREE.LatheGeometry(mpProfile, 48);
      mpGeo.rotateZ(-Math.PI / 2);
      const mpPos = mpGeo.attributes.position;
      for (let i = 0; i < mpPos.count; i++) {
        const px = mpPos.getX(i);
        const py = mpPos.getY(i);
        if (px > 0.42) {
          const k = Math.min(1, (px - 0.42) / 0.66);
          if (py > 0) {
            mpPos.setY(i, py * (1 - k * 0.52));
          } else {
            // Tabla inferior plana real donde asienta la caña
            mpPos.setY(i, Math.max(-0.138 + k * 0.095, py * (1 - k * 0.22)));
          }
        }
      }
      mpGeo.computeVertexNormals();
      const mpBodyMesh = new THREE.Mesh(mpGeo, this.mats.ebonite);
      mpMount.add(mpBodyMesh);

      const bitePadMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.29, 0.013, 0.135),
        this.mats.bitePad
      );
      bitePadMesh.position.set(0.76, 0.09, 0);
      bitePadMesh.rotation.z = -0.25;
      mpMount.add(bitePadMesh);

      const mpRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.183, 0.009, 12, 36),
        this.mats.brassHardware
      );
      mpRing.rotation.y = Math.PI / 2;
      mpRing.position.set(0.045, 0, 0);
      mpMount.add(mpRing);

      // Caña Arundo donax 2K con perfil ahusado real hacia la punta
      const reedGeo = new THREE.BoxGeometry(0.86, 0.026, 0.162, 12, 1, 1);
      const rPos = reedGeo.attributes.position;
      for (let i = 0; i < rPos.count; i++) {
        const rx = rPos.getX(i); // -0.43 (talón) a +0.43 (punta)
        const u = (rx + 0.43) / 0.86;
        if (rPos.getY(i) < 0) {
          rPos.setY(i, -0.013 * (1 - u * 0.78));
        }
      }
      reedGeo.computeVertexNormals();
      this.reedMesh = new THREE.Mesh(reedGeo, this.mats.reed);
      this.reedMesh.position.set(0.63, -0.136, 0);
      this.reedMesh.rotation.z = 0.088;
      mpMount.add(this.reedMesh);

      // Abrazadera dorada Yamaha con placa puente y 2 tornillos con moleteado 2K
      const ligatureMeshes = [];
      const ligBridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.022, 0.14),
        this.mats.brassHardware
      );
      ligBridge.position.set(0.41, -0.186, 0);
      mpMount.add(ligBridge);
      ligatureMeshes.push(ligBridge);

      [0.31, 0.51].forEach((bx, idx) => {
        const rB = idx === 0 ? 0.187 : 0.174;
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(rB, rB + 0.004, 0.088, 36, 1, true),
          this.mats.brassHardware
        );
        band.rotation.z = Math.PI / 2;
        band.position.set(bx, -0.005, 0);
        mpMount.add(band);
        ligatureMeshes.push(band);

        // Orejetas inferiores + tornillo transversal moleteado (fiel a la foto)
        const lugL = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.075, 0.03),
          this.mats.brassHardware
        );
        lugL.position.set(bx, -rB - 0.032, 0.055);
        mpMount.add(lugL);
        ligatureMeshes.push(lugL);

        const lugR = lugL.clone();
        lugR.position.z = -0.055;
        mpMount.add(lugR);
        ligatureMeshes.push(lugR);

        const screwShaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.018, 0.018, 0.21, 14),
          this.mats.brassHardware
        );
        screwShaft.rotation.x = Math.PI / 2;
        screwShaft.position.set(bx, -rB - 0.042, 0);
        mpMount.add(screwShaft);
        ligatureMeshes.push(screwShaft);

        const thumbHead = new THREE.Mesh(
          new THREE.CylinderGeometry(0.048, 0.048, 0.052, 22),
          this.mats.brassKnurled
        );
        thumbHead.rotation.x = Math.PI / 2;
        thumbHead.position.set(bx, -rB - 0.042, 0.115);
        mpMount.add(thumbHead);
        ligatureMeshes.push(thumbHead);
      });

      mouthGroup.add(mpMount);

      // Placa triangular de refuerzo bajo el tudel (Yamaha neck gusset)
      const zAxis = new THREE.Vector3(0, 0, 1);
      const gussetPts = [0.26, 0.56, 0.84].map((t) => {
        const pt = this.neckCurve.getPointAt(t);
        const tan = this.neckCurve.getTangentAt(t).normalize();
        const outUp = new THREE.Vector3().crossVectors(zAxis, tan).normalize();
        return pt.clone().addScaledVector(outUp, -(this.neckRadiusAtT(t) + 0.025));
      });
      const gussetShape = new THREE.Shape();
      gussetShape.moveTo(gussetPts[0].x, gussetPts[0].y);
      gussetShape.quadraticCurveTo(
        gussetPts[1].x - 0.08,
        gussetPts[1].y - 0.12,
        gussetPts[2].x,
        gussetPts[2].y
      );
      gussetShape.quadraticCurveTo(
        gussetPts[1].x + 0.03,
        gussetPts[1].y + 0.02,
        gussetPts[0].x,
        gussetPts[0].y
      );
      const gussetGeo = new THREE.ExtrudeGeometry(gussetShape, {
        depth: 0.03,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2
      });
      gussetGeo.translate(0, 0, -0.015);
      neckGroup.add(new THREE.Mesh(gussetGeo, this.mats.brassHardware));

      // Chimenea de octava del tudel + anillo y arco plateado envolvente (vent_oct_neck)
      const pipT = 0.42;
      const pipCenter = this.neckCurve.getPointAt(pipT);
      const pipTan = this.neckCurve.getTangentAt(pipT).normalize();
      const pipOut = new THREE.Vector3().crossVectors(zAxis, pipTan).normalize();
      const pipSurf = pipCenter.clone().addScaledVector(pipOut, this.neckRadiusAtT(pipT) - 0.006);
      const pipTop = pipCenter.clone().addScaledVector(pipOut, this.neckRadiusAtT(pipT) + 0.082);

      const pipMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.052, 0.09, 20),
        this.mats.brassHardware
      );
      pipMesh.position.copy(pipSurf.clone().lerp(pipTop, 0.5));
      pipMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pipOut);
      neckGroup.add(pipMesh);

      const pipHole = new THREE.Mesh(
        new THREE.CircleGeometry(0.032, 16),
        this.mats.holeDark
      );
      pipHole.position.copy(pipTop.clone().addScaledVector(pipOut, 0.002));
      pipHole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pipOut);
      neckGroup.add(pipHole);

      // Pivote lateral del mecanismo de octava del tudel con anillo circular que abraza el cuello
      const ringCenter = this.neckCurve.getPointAt(0.76);
      const ringTan = this.neckCurve.getTangentAt(0.76).normalize();
      const octPivotPos = ringCenter.clone().add(new THREE.Vector3(0.24, 0.05, 0));
      const octPivot = new THREE.Group();
      octPivot.position.copy(octPivotPos);

      // Anillo plateado que rodea el tudel sin tocarlo (holgura +0.055)
      const neckRing = new THREE.Mesh(
        new THREE.TorusGeometry(this.neckRadiusAtT(0.76) + 0.058, 0.022, 12, 32),
        this.mats.silver
      );
      neckRing.position.copy(ringCenter.clone().sub(octPivotPos));
      neckRing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ringTan);
      octPivot.add(neckRing);

      // horquilla inferior que recibe el empuje del pin de octava del cuerpo
      const lowerForkPts = [
        new THREE.Vector3(-0.22, -0.34, 0).sub(new THREE.Vector3(0, 0, 0)),
        new THREE.Vector3(-0.08, -0.18, 0.06),
        new THREE.Vector3(0, 0, 0)
      ];
      octPivot.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowerForkPts), 16, 0.022, 10, false),
          this.mats.silver
        )
      );

      // Brazo plano/esculpido superior hacia la chimenea del tudel
      const archWorldPts = [
        octPivotPos.clone(),
        this.neckCurve.getPointAt(0.62).add(new THREE.Vector3(0.24, 0.25, 0)),
        pipTop.clone().addScaledVector(pipOut, 0.048)
      ];
      const archLocalPts = archWorldPts.map((p) => p.clone().sub(octPivotPos));
      const archMesh = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archLocalPts), 28, 0.028, 12, false),
        this.mats.silver
      );
      archMesh.scale.set(1, 1, 1.35);
      octPivot.add(archMesh);

      const octCupMat = this.mats.silver.clone();
      const octCup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.074, 0.084, 0.04, 24),
        octCupMat
      );
      octCup.position.copy(pipTop.clone().addScaledVector(pipOut, 0.03).sub(octPivotPos));
      octCup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pipOut);
      octPivot.add(octCup);

      const octPad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.02, 20),
        this.mats.padLeather
      );
      octPad.position.copy(pipTop.clone().addScaledVector(pipOut, 0.011).sub(octPivotPos));
      octPad.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pipOut);
      octPivot.add(octPad);

      neckGroup.add(octPivot);

      this.cupObjects["vent_oct_neck"] = {
        pivot: octPivot,
        axis: "z",
        openAngle: -0.22,
        currentAngle: 0,
        cupMat: octCupMat,
        padMesh: octPad,
        escapePos: pipTop.clone().addScaledVector(pipOut, 0.04),
        escapeDir: pipOut.clone(),
        boreT: 0.14
      };

      this._tagPart(mouthGroup, "boquilla");
      this._tagPart(neckGroup, "tudel");
      this._tagPart(octPivot, "tudel", "oct");
      this.saxRoot.add(mouthGroup);
      this.saxRoot.add(neckGroup);

      this._registerHighlight("boquilla", [mpBodyMesh, mpRing, bitePadMesh], {
        targetX: -1.85, targetY: 5.02, yaw: 0.1, pitch: 0.05, dist: 3.7
      });
      this._registerHighlight("cana", [this.reedMesh], {
        targetX: -1.88, targetY: 4.9, yaw: -0.18, pitch: -0.22, dist: 3.3
      });
      this._registerHighlight("abrazadera", ligatureMeshes, {
        targetX: -1.75, targetY: 4.94, yaw: 0.15, pitch: -0.08, dist: 3.4
      });
      this._registerHighlight("corcho", [corkMesh], {
        targetX: -1.28, targetY: 4.74, yaw: 0.12, pitch: 0.08, dist: 3.5
      });
      this._registerHighlight("octava", [octPivot, pipMesh], {
        targetX: -0.45, targetY: 4.35, yaw: 0.14, pitch: 0.16, dist: 3.8
      }, "oct");
    }

    /* ----------------------------------------------------------------------
       03 · CUERPO CÓNICO 2K + COSTILLAS + VARILLAS GIRATORIAS + 21 TECLAS REALES
       ---------------------------------------------------------------------- */
    _buildBodyAndFullKeywork() {
      const group = new THREE.Group();

      const bodyCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 3.38, 0),
        new THREE.Vector3(0, 0.25, 0),
        new THREE.Vector3(0, -2.86, 0)
      ]);

      const bodyMesh = new THREE.Mesh(
        createConicalTube(bodyCurve, 84, 64, (t) => 0.212 + t * (0.478 - 0.212)),
        this.mats.brassBody
      );
      group.add(bodyMesh);

      // Collar receptor del tudel con ranura de apriete, tornillo moleteado y porta-atril
      const receiver = new THREE.Mesh(
        new THREE.CylinderGeometry(0.244, 0.248, 0.28, 40),
        this.mats.brassHardware
      );
      receiver.position.set(0, 3.28, 0);
      group.add(receiver);

      [3.4, 3.16].forEach((ry) => {
        const bead = new THREE.Mesh(
          new THREE.TorusGeometry(0.25, 0.018, 12, 40),
          this.mats.brassHardware
        );
        bead.rotation.x = Math.PI / 2;
        bead.position.set(0, ry, 0);
        group.add(bead);
      });

      const tenonScrew = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.056, 0.048, 20),
        this.mats.brassKnurled
      );
      tenonScrew.rotation.z = Math.PI / 2;
      tenonScrew.position.set(0.34, 3.29, 0.08);
      group.add(tenonScrew);

      const lyreSocket = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.13, 0.09),
        this.mats.brassHardware
      );
      lyreSocket.position.set(-0.26, 3.24, 0.11);
      group.add(lyreSocket);

      // Aro torneado doble en la unión cuerpo-codo
      [-2.79, -2.85].forEach((by, idx) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.492 + idx * 0.008, 0.032, 14, 48),
          this.mats.brassHardware
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, by, 0);
        group.add(ring);
      });

      // Costillas longitudinales de latón (ribbed construction) bajo las filas de postes
      const ribMeshes = [
        this._addBrassRibStrip(group, 2.88, -2.55, -0.18, 0.026),
        this._addBrassRibStrip(group, 2.82, -2.48, -0.82, 0.026),
        this._addBrassRibStrip(group, 2.65, -2.35, -1.16, 0.024),
        this._addBrassRibStrip(group, 2.75, -0.65, 1.05, 0.024)
      ];

      // --- SISTEMA DE VARILLAS PLATEADAS QUE ROTAN REALMENTE CON CADA TECLA ---
      // 1. Eje principal superior (mano izquierda 1, Bis, 2, 3) y eje inferior (mano derecha 4, 5, 6)
      this._createRotatingRod(
        group,
        "rod_upper_stack",
        this._bodyPoint(2.74, -0.18, 0.2),
        this._bodyPoint(0.95, -0.18, 0.2),
        0.023,
        [
          { y: 2.74, theta: -0.18, offset: 0.2 },
          { y: 1.82, theta: -0.18, offset: 0.2 },
          { y: 0.95, theta: -0.18, offset: 0.2 }
        ]
      );

      this._createRotatingRod(
        group,
        "rod_lower_stack",
        this._bodyPoint(0.42, -0.18, 0.21),
        this._bodyPoint(-1.96, -0.18, 0.21),
        0.024,
        [
          { y: 0.42, theta: -0.18, offset: 0.21 },
          { y: -0.75, theta: -0.18, offset: 0.21 },
          { y: -1.96, theta: -0.18, offset: 0.21 }
        ]
      );

      // 2. Varillas largas izquierdas de la foto (llaves laterales + Mi♭ y Do grave del meñique derecho)
      this._createRotatingRod(
        group,
        "rod_side_keys",
        this._bodyPoint(2.58, -0.82, 0.22),
        this._bodyPoint(-0.42, -0.82, 0.22),
        0.021,
        [
          { y: 2.58, theta: -0.82, offset: 0.22 },
          { y: 1.1, theta: -0.82, offset: 0.22 },
          { y: -0.42, theta: -0.82, offset: 0.22 }
        ]
      );

      this._createRotatingRod(
        group,
        "rod_low_Eb",
        this._bodyPoint(-0.55, -0.86, 0.23),
        this._bodyPoint(-2.58, -0.86, 0.23),
        0.022,
        [
          { y: -0.55, theta: -0.86, offset: 0.23 },
          { y: -2.58, theta: -0.86, offset: 0.23 }
        ]
      );

      this._createRotatingRod(
        group,
        "rod_low_C",
        this._bodyPoint(-0.68, -1.16, 0.25),
        this._bodyPoint(-2.72, -1.16, 0.25),
        0.023,
        [
          { y: -0.68, theta: -1.16, offset: 0.25 },
          { y: -1.72, theta: -1.16, offset: 0.25 },
          { y: -2.72, theta: -1.16, offset: 0.25 }
        ]
      );

      // 3. Varilla trasera del mecanismo automático de doble octava (lado músico θ = -1.48)
      this._createRotatingRod(
        group,
        "rod_octave",
        this._bodyPoint(3.06, -1.46, 0.16),
        this._bodyPoint(1.96, -1.46, 0.16),
        0.019,
        [
          { y: 3.06, theta: -1.46, offset: 0.16 },
          { y: 1.96, theta: -1.46, offset: 0.16 }
        ]
      );

      // 4. Varillas derechas (llaves de palma + Sol♯ + transmisión larga a campana de Si, Si♭ y Do♯ grave)
      this._createRotatingRod(
        group,
        "rod_palm",
        this._bodyPoint(2.96, 1.05, 0.21),
        this._bodyPoint(1.42, 1.05, 0.21),
        0.021,
        [
          { y: 2.96, theta: 1.05, offset: 0.21 },
          { y: 1.42, theta: 1.05, offset: 0.21 }
        ]
      );

      this._createRotatingRod(
        group,
        "rod_gsharp",
        this._bodyPoint(1.02, 0.92, 0.21),
        this._bodyPoint(0.18, 0.92, 0.21),
        0.02,
        [
          { y: 1.02, theta: 0.92, offset: 0.21 },
          { y: 0.18, theta: 0.92, offset: 0.21 }
        ]
      );

      this._createRotatingRod(
        group,
        "rod_bell_lowB",
        this._bodyPoint(0.48, 1.04, 0.24),
        this._bodyPoint(-2.72, 1.04, 0.24),
        0.023,
        [
          { y: 0.48, theta: 1.04, offset: 0.24 },
          { y: -1.12, theta: 1.04, offset: 0.24 },
          { y: -2.72, theta: 1.04, offset: 0.24 }
        ]
      );

      this._createRotatingRod(
        group,
        "rod_bell_lowBb",
        this._bodyPoint(0.32, 1.22, 0.25),
        this._bodyPoint(-2.76, 1.22, 0.25),
        0.022,
        [
          { y: 0.32, theta: 1.22, offset: 0.25 },
          { y: -2.76, theta: 1.22, offset: 0.25 }
        ]
      );

      // Resortes de aguja de acero azulado pavonado junto a las costillas
      [2.3, 1.6, 0.85, 0.05, -0.75, -1.65, -2.2].forEach((sy, idx) => {
        const th = idx % 2 === 0 ? -0.24 : -0.88;
        const p1 = this._bodyPoint(sy + 0.22, th, 0.13);
        const p2 = this._bodyPoint(sy - 0.18, th, 0.15);
        group.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.LineCurve3(p1, p2), 4, 0.0065, 6, false),
            this.mats.steelBlueSpring
          )
        );
      });

      // --- HARDWARE DEL LADO DEL MÚSICO (-X, θ ≈ -π/2: apoyo de pulgar, correa y gancho) ---
      const leftThumbRest = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.155, 0.046, 28),
        this.mats.ebonite
      );
      leftThumbRest.position.copy(this._bodyPoint(1.86, -1.56, 0.025));
      leftThumbRest.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        this._bodyNormal(-1.56)
      );
      group.add(leftThumbRest);

      // TECLA INTERACTIVA: Palanca de pulgar de Octava (oct) + Chimenea de octava del cuerpo (vent_oct_body)
      const octThumbPivot = new THREE.Group();
      const octThumbBase = this._bodyPoint(1.98, -1.48, 0.15);
      octThumbPivot.position.copy(octThumbBase);

      const octThumbMat = this.mats.silver.clone();
      const octThumbKey = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.052, 0.18, 10, 16),
        octThumbMat
      );
      octThumbKey.scale.set(0.65, 1, 1.25);
      octThumbKey.position.set(-0.04, 0.12, -0.02);
      octThumbKey.rotation.z = 0.14;
      octThumbPivot.add(octThumbKey);
      group.add(octThumbPivot);
      this._tagPart(octThumbPivot, "cuerpo", "oct");

      this.touchObjects["oct"] = {
        pivot: octThumbPivot,
        axis: "z",
        pressAngle: -0.22,
        currentAngle: 0,
        mat: octThumbMat,
        rodId: "rod_octave",
        rodAngle: 0.36
      };

      // Chimenea pequeña de octava del cuerpo (se abre automáticamente con Octava + Sol presionada!)
      this._buildBodyToneHoleAndCup(group, {
        cupId: "vent_oct_body",
        y: 2.62,
        thetaCup: -1.12,
        cupR: 0.068,
        chimneyH: 0.075,
        thetaHinge: -1.46,
        hingeOffset: 0.16,
        sleeveLen: 0.1,
        openMag: 0.28,
        boreT: 0.29,
        restClosed: true,
        rodId: "rod_octave"
      });

      // Anilla de correa y gancho curvo de pulgar derecho (visibles al borde izquierdo igual que la foto)
      const strapRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.105, 0.024, 14, 26),
        this.mats.brassHardware
      );
      strapRing.position.copy(this._bodyPoint(0.36, -1.58, 0.095));
      group.add(strapRing);

      const hookBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.135, 0.135, 0.028, 22),
        this.mats.brassHardware
      );
      hookBase.position.copy(this._bodyPoint(-0.92, -1.56, 0.018));
      hookBase.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        this._bodyNormal(-1.56)
      );
      group.add(hookBase);

      const thumbHook = new THREE.Mesh(
        new THREE.TorusGeometry(0.175, 0.038, 14, 28, Math.PI * 1.18),
        this.mats.ebonite
      );
      thumbHook.position.copy(this._bodyPoint(-0.95, -1.56, 0.175));
      thumbHook.rotation.set(0.15, 0.08, 1.35);
      group.add(thumbHook);

      // --- CAZOLETAS Y CHIMENEAS ACÚSTICAS DEL CUERPO (15 chimeneas en el cuerpo) ---
      const allPadMeshes = [];

      // Chimeneas agudas de palma y laterales en la sección superior
      const auxUpperCups = [
        { cupId: "cup_palm_F",  y: 2.98, thetaCup: 0.76,  cupR: 0.112, thetaHinge: 1.05, hingeOffset: 0.21, boreT: 0.27, restClosed: true, rodId: "rod_palm" },
        { cupId: "cup_palm_Eb", y: 2.76, thetaCup: 0.84,  cupR: 0.118, thetaHinge: 1.05, hingeOffset: 0.21, boreT: 0.285, restClosed: true, rodId: "rod_palm" },
        { cupId: "cup_side_E",  y: 2.66, thetaCup: -0.46, cupR: 0.114, thetaHinge: -0.82, hingeOffset: 0.22, boreT: 0.295, restClosed: true, rodId: "rod_side_keys" },
        { cupId: "cup_palm_D",  y: 2.52, thetaCup: 0.88,  cupR: 0.124, thetaHinge: 1.05, hingeOffset: 0.21, boreT: 0.305, restClosed: true, rodId: "rod_palm" },
        { cupId: "cup_side_C",  y: 2.08, thetaCup: -0.48, cupR: 0.128, thetaHinge: -0.82, hingeOffset: 0.22, boreT: 0.34, restClosed: true, rodId: "rod_side_keys" },
        { cupId: "cup_side_Bb", y: 1.48, thetaCup: -0.48, cupR: 0.138, thetaHinge: -0.82, hingeOffset: 0.22, boreT: 0.385, restClosed: true, rodId: "rod_side_keys" }
      ];
      auxUpperCups.forEach((cfg) => {
        const res = this._buildBodyToneHoleAndCup(group, cfg);
        allPadMeshes.push(res.pad);
      });

      // Columna frontal-derecha de cazoletas principales + puentes acoplados (θ_cup = +0.50, fiel a la foto Yamaha)
      const frontStackCups = [
        { cupId: "cup_B",          y: 2.44, cupR: 0.152, boreT: 0.315, restClosed: false, rodId: "rod_upper_stack" },
        { cupId: "cup_C_aux",      y: 1.98, cupR: 0.160, boreT: 0.350, restClosed: false, rodId: "rod_upper_stack" },
        { cupId: "cup_A",          y: 1.50, cupR: 0.172, boreT: 0.385, restClosed: false, rodId: "rod_upper_stack" },
        { cupId: "cup_G",          y: 1.00, cupR: 0.184, boreT: 0.420, restClosed: false, rodId: "rod_upper_stack" },
        { cupId: "cup_Gsharp",     y: 0.56, cupR: 0.190, boreT: 0.455, restClosed: true,  rodId: "rod_gsharp", thetaCup: 0.64, thetaHinge: 0.92, hingeOffset: 0.21 },
        { cupId: "cup_F",          y: 0.06, cupR: 0.212, boreT: 0.495, restClosed: false, rodId: "rod_lower_stack" },
        { cupId: "cup_Fsharp_aux", y: -0.44, cupR: 0.218, boreT: 0.530, restClosed: false, rodId: "rod_lower_stack" },
        { cupId: "cup_E",          y: -0.94, cupR: 0.236, boreT: 0.570, restClosed: false, rodId: "rod_lower_stack" },
        { cupId: "cup_D",          y: -1.52, cupR: 0.256, boreT: 0.615, restClosed: false, rodId: "rod_lower_stack" },
        { cupId: "cup_low_Eb",     y: -2.14, cupR: 0.274, boreT: 0.660, restClosed: true,  rodId: "rod_low_Eb", thetaCup: 0.42, thetaHinge: -0.86, hingeOffset: 0.23 }
      ];

      frontStackCups.forEach((cfg) => {
        const res = this._buildBodyToneHoleAndCup(group, {
          cupId: cfg.cupId,
          y: cfg.y,
          thetaCup: cfg.thetaCup !== undefined ? cfg.thetaCup : 0.5,
          cupR: cfg.cupR,
          thetaHinge: cfg.thetaHinge !== undefined ? cfg.thetaHinge : -0.18,
          hingeOffset: cfg.hingeOffset !== undefined ? cfg.hingeOffset : 0.205,
          boreT: cfg.boreT,
          restClosed: cfg.restClosed,
          rodId: cfg.rodId
        });
        allPadMeshes.push(res.pad);
      });

      // --- CONSTRUCCIÓN DE LAS TECLAS ERGONÓMICAS QUE TOCAN LOS DEDOS ---
      // Helper para crear una tecla frontal con nácar cóncavo 2K en bisel plateado
      const addPearlTouchKey = (cfg) => {
        // cfg: { touchId, y, theta, extraOut, pearlR, rodId, rodAngle, pressAngle }
        const hingePos = this._bodyPoint(cfg.y, -0.18, 0.205);
        const pivot = new THREE.Group();
        pivot.position.copy(hingePos);

        const normal = this._bodyNormal(cfg.theta);
        const btnWorld = this._bodyPoint(cfg.y, cfg.theta, cfg.extraOut || 0.25);
        const btnLocal = btnWorld.clone().sub(hingePos);

        const bezelMat = this.mats.silver.clone();
        const holder = new THREE.Group();
        holder.position.copy(btnLocal);
        holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

        const bezel = new THREE.Mesh(
          new THREE.CylinderGeometry(cfg.pearlR * 1.12, cfg.pearlR * 1.16, 0.036, 30),
          bezelMat
        );
        holder.add(bezel);

        const pearl = new THREE.Mesh(
          createConcavePearlGeometry(cfg.pearlR, 0.042),
          this.mats.pearl
        );
        pearl.position.y = 0.012;
        holder.add(pearl);

        pivot.add(holder);
        pivot.add(
          this._createCurvedArm(
            new THREE.Vector3(0, 0, 0),
            btnLocal,
            this._bodyNormal((cfg.theta - 0.18) * 0.5),
            0.055,
            0.018,
            bezelMat
          )
        );

        group.add(pivot);
        this._tagPart(pivot, "cuerpo", cfg.touchId);

        this.touchObjects[cfg.touchId] = {
          pivot,
          axis: "y",
          pressAngle: cfg.pressAngle || -0.16,
          currentAngle: 0,
          mat: bezelMat,
          rodId: cfg.rodId,
          rodAngle: cfg.rodAngle || -0.34
        };

        this._registerHighlight(
          cfg.highlightAlias || cfg.touchId,
          [pivot],
          { targetX: 0.1, targetY: cfg.y, yaw: 0.16, pitch: 0.03, dist: 4.3 },
          cfg.touchId
        );
        return pivot;
      };

      // Teclas frontales con nácar cóncavo intercaladas entre las cazoletas plateadas (sin superposición, idéntico a la foto Yamaha)
      addPearlTouchKey({ touchId: "frontF", y: 2.68, theta: 0.34, pearlR: 0.078, extraOut: 0.255, rodId: "rod_upper_stack", rodAngle: -0.26 });
      addPearlTouchKey({ touchId: "k1", highlightAlias: "si", y: 2.21, theta: 0.36, pearlR: 0.104, extraOut: 0.265, rodId: "rod_upper_stack", rodAngle: -0.34 });
      addPearlTouchKey({ touchId: "bis", y: 1.96, theta: 0.28, pearlR: 0.076, extraOut: 0.268, rodId: "rod_upper_stack", rodAngle: -0.30 });
      addPearlTouchKey({ touchId: "k2", highlightAlias: "la", y: 1.72, theta: 0.36, pearlR: 0.106, extraOut: 0.270, rodId: "rod_upper_stack", rodAngle: -0.34 });
      addPearlTouchKey({ touchId: "k3", highlightAlias: "sol", y: 1.24, theta: 0.68, pearlR: 0.106, extraOut: 0.275, rodId: "rod_upper_stack", rodAngle: -0.34 });
      addPearlTouchKey({ touchId: "k4", highlightAlias: "fa", y: -0.19, theta: 0.28, pearlR: 0.102, extraOut: 0.282, rodId: "rod_lower_stack", rodAngle: -0.34 });
      addPearlTouchKey({ touchId: "k5", highlightAlias: "mi", y: -1.21, theta: 0.28, pearlR: 0.104, extraOut: 0.288, rodId: "rod_lower_stack", rodAngle: -0.34 });
      addPearlTouchKey({ touchId: "k6", highlightAlias: "re", y: -1.82, theta: 0.28, pearlR: 0.106, extraOut: 0.294, rodId: "rod_lower_stack", rodAngle: -0.34 });

      // 3 LLAVES DE PALMA IZQUIERDA INTERACTUABLES (palmD, palmEb, palmF — arriba a la derecha en la foto)
      const palmGroupAll = new THREE.Group();
      [
        { id: "palmD",  y: 2.24, theta: 1.14, len: 0.32, rz: -0.26 },
        { id: "palmEb", y: 1.92, theta: 1.24, len: 0.34, rz: -0.32 },
        { id: "palmF",  y: 1.62, theta: 1.32, len: 0.30, rz: -0.28 }
      ].forEach((pk) => {
        const hinge = this._bodyPoint(pk.y, 1.05, 0.21);
        const pivot = new THREE.Group();
        pivot.position.copy(hinge);

        const mat = this.mats.silver.clone();
        const spoonPos = this._bodyPoint(pk.y + 0.08, pk.theta, 0.27).sub(hinge);

        // Cuchara ergonómica esculpida en forma de lágrima
        const sh = new THREE.Shape();
        sh.moveTo(0, -pk.len * 0.5);
        sh.quadraticCurveTo(0.085, -pk.len * 0.1, 0.055, pk.len * 0.45);
        sh.quadraticCurveTo(0, pk.len * 0.58, -0.045, pk.len * 0.42);
        sh.quadraticCurveTo(-0.065, -pk.len * 0.15, 0, -pk.len * 0.5);

        const spoonGeo = new THREE.ExtrudeGeometry(sh, {
          depth: 0.026,
          bevelEnabled: true,
          bevelThickness: 0.01,
          bevelSize: 0.008,
          bevelSegments: 3
        });
        const spoon = new THREE.Mesh(spoonGeo, mat);
        spoon.position.copy(spoonPos);
        spoon.rotation.set(0.12, pk.theta - Math.PI * 0.5, pk.rz);
        pivot.add(spoon);

        pivot.add(
          this._createCurvedArm(
            new THREE.Vector3(0, 0, 0),
            spoonPos,
            this._bodyNormal(pk.theta),
            0.03,
            0.017,
            mat
          )
        );

        palmGroupAll.add(pivot);
        this._tagPart(pivot, "cuerpo", pk.id);

        this.touchObjects[pk.id] = {
          pivot,
          axis: "y",
          pressAngle: 0.18,
          currentAngle: 0,
          mat,
          rodId: "rod_palm",
          rodAngle: 0.36
        };
      });
      group.add(palmGroupAll);

      // 3 LLAVES LATERALES DERECHAS INTERACTUABLES (sideE, sideC, sideBb — borde izquierdo-frontal en la foto)
      const sideGroupAll = new THREE.Group();
      [
        { id: "sideE",  y: 0.36, len: 0.21 },
        { id: "sideC",  y: 0.08, len: 0.21 },
        { id: "sideBb", y: -0.20, len: 0.21 }
      ].forEach((sk) => {
        const hinge = this._bodyPoint(sk.y, -0.82, 0.22);
        const pivot = new THREE.Group();
        pivot.position.copy(hinge);

        const mat = this.mats.silver.clone();
        const padLocal = this._bodyPoint(sk.y, -0.64, 0.26).sub(hinge);
        const lever = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.044, sk.len, 8, 14),
          mat
        );
        lever.scale.set(0.62, 1, 1.25);
        lever.position.copy(padLocal);
        lever.rotation.y = -0.64;
        pivot.add(lever);

        pivot.add(
          this._createCurvedArm(
            new THREE.Vector3(0, 0, 0),
            padLocal,
            this._bodyNormal(-0.72),
            0.025,
            0.016,
            mat
          )
        );

        sideGroupAll.add(pivot);
        this._tagPart(pivot, "cuerpo", sk.id);

        this.touchObjects[sk.id] = {
          pivot,
          axis: "y",
          pressAngle: -0.18,
          currentAngle: 0,
          mat,
          rodId: "rod_side_keys",
          rodAngle: -0.35
        };
      });
      group.add(sideGroupAll);

      // MESA DE MEÑIQUE IZQUIERDO DE 4 ESPÁTULAS CON RODILLOS (gSharp, lowB, lowCsharp, lowBb — justo sobre el labio de la campana)
      const leftPinkyGroup = new THREE.Group();
      [
        { id: "gSharp",    y: 0.58,  theta: 0.96, w: 0.20, h: 0.105, rodId: "rod_gsharp",     roller: false },
        { id: "lowB",      y: 0.43,  theta: 0.92, w: 0.19, h: 0.105, rodId: "rod_bell_lowB",  roller: true  },
        { id: "lowCsharp", y: 0.43,  theta: 1.10, w: 0.17, h: 0.105, rodId: "rod_bell_lowB",  roller: false },
        { id: "lowBb",     y: 0.27,  theta: 0.97, w: 0.21, h: 0.115, rodId: "rod_bell_lowBb", roller: true  }
      ].forEach((sp) => {
        const hinge = this._bodyPoint(sp.y, 1.04, 0.24);
        const pivot = new THREE.Group();
        pivot.position.copy(hinge);

        const mat = this.mats.silver.clone();
        const platePos = this._bodyPoint(sp.y, sp.theta, 0.29).sub(hinge);

        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(sp.w, sp.h, 0.036),
          mat
        );
        plate.position.copy(platePos);
        plate.rotation.y = sp.theta;
        pivot.add(plate);

        if (sp.roller) {
          const roller = new THREE.Mesh(
            new THREE.CylinderGeometry(0.021, 0.021, sp.w * 0.84, 16),
            this.mats.rollerEbonite
          );
          roller.rotation.z = Math.PI / 2;
          roller.rotation.y = sp.theta;
          roller.position.copy(platePos).add(new THREE.Vector3(0, -sp.h * 0.48, 0.012));
          pivot.add(roller);
        }

        pivot.add(
          this._createCurvedArm(
            new THREE.Vector3(0, 0, 0),
            platePos,
            this._bodyNormal(sp.theta),
            0.025,
            0.016,
            mat
          )
        );

        leftPinkyGroup.add(pivot);
        this._tagPart(pivot, "cuerpo", sp.id);

        this.touchObjects[sp.id] = {
          pivot,
          axis: "y",
          pressAngle: 0.16,
          currentAngle: 0,
          mat,
          rodId: sp.rodId,
          rodAngle: 0.35
        };
      });
      group.add(leftPinkyGroup);

      // DOBLE MEDIA LUNA CON RODILLOS DEL MEÑIQUE DERECHO (lowEb arriba, lowC abajo — esquina inferior izquierda de la foto!)
      const rightPinkyGroup = new THREE.Group();
      [
        { id: "lowEb", y: -2.04, isTop: true,  rodId: "rod_low_Eb" },
        { id: "lowC",  y: -2.21, isTop: false, rodId: "rod_low_C"  }
      ].forEach((rp) => {
        const hinge = this._bodyPoint(rp.y, -0.86, 0.23);
        const pivot = new THREE.Group();
        pivot.position.copy(hinge);

        const mat = this.mats.silver.clone();
        const padPos = this._bodyPoint(rp.y, -0.58, 0.29).sub(hinge);

        // Media luna en D esculpida con ExtrudeGeometry (idéntica al círculo partido de la foto Yamaha)
        const dShape = new THREE.Shape();
        const rD = 0.135;
        if (rp.isTop) {
          dShape.absarc(0, 0, rD, 0.08, Math.PI - 0.08, false);
          dShape.closePath();
        } else {
          dShape.absarc(0, 0, rD, Math.PI + 0.08, Math.PI * 2 - 0.08, false);
          dShape.closePath();
        }
        const dGeo = new THREE.ExtrudeGeometry(dShape, {
          depth: 0.028,
          bevelEnabled: true,
          bevelThickness: 0.008,
          bevelSize: 0.008,
          bevelSegments: 3
        });
        const crescent = new THREE.Mesh(dGeo, mat);
        crescent.position.copy(padPos);
        crescent.rotation.y = -0.58;
        pivot.add(crescent);

        const roller = new THREE.Mesh(
          new THREE.CylinderGeometry(0.023, 0.023, rD * 1.65, 16),
          this.mats.rollerEbonite
        );
        roller.rotation.z = Math.PI / 2;
        roller.rotation.y = -0.58;
        roller.position.copy(padPos).add(new THREE.Vector3(0, rp.isTop ? -0.022 : 0.022, 0.018));
        pivot.add(roller);

        pivot.add(
          this._createCurvedArm(
            new THREE.Vector3(0, 0, 0),
            padPos,
            this._bodyNormal(-0.7),
            0.03,
            0.017,
            mat
          )
        );

        rightPinkyGroup.add(pivot);
        this._tagPart(pivot, "cuerpo", rp.id);

        this.touchObjects[rp.id] = {
          pivot,
          axis: "y",
          pressAngle: -0.17,
          currentAngle: 0,
          mat,
          rodId: rp.rodId,
          rodAngle: -0.36
        };
      });
      group.add(rightPinkyGroup);

      this._tagPart(group, "cuerpo");
      // Re-aplicamos touchId específico a cada tecla interactuable
      Object.keys(this.touchObjects).forEach((tid) => {
        if (tid !== "oct") {
          this._tagPart(this.touchObjects[tid].pivot, "cuerpo", tid);
        }
      });
      this._tagPart(octThumbPivot, "cuerpo", "oct");

      this._registerHighlight("costillas", ribMeshes, {
        targetX: -0.1, targetY: 0.65, yaw: -0.34, pitch: 0.05, dist: 5.2
      });
      this._registerHighlight(
        "varillas",
        Object.keys(this.rodObjects).map((rid) => this.rodObjects[rid].holder),
        { targetX: 0.05, targetY: 0.45, yaw: -0.24, pitch: 0.04, dist: 5.6 },
        "k2"
      );
      this._registerHighlight(
        "octava_cuerpo",
        [this.cupObjects["vent_oct_body"].pivot, octThumbPivot],
        { targetX: -0.25, targetY: 2.35, yaw: -0.45, pitch: 0.1, dist: 4.1 },
        "oct"
      );
      this._registerHighlight("palma", [palmGroupAll], {
        targetX: 0.35, targetY: 1.95, yaw: 0.45, pitch: 0.08, dist: 4.2
      }, "palmD");
      this._registerHighlight("laterales", [sideGroupAll], {
        targetX: -0.25, targetY: 0.08, yaw: -0.35, pitch: 0.03, dist: 4.2
      }, "sideC");
      this._registerHighlight("menique", [leftPinkyGroup, rightPinkyGroup], {
        targetX: 0.25, targetY: -0.85, yaw: 0.22, pitch: 0.02, dist: 5.2
      }, "gSharp");
      this._registerHighlight("zapatillas", allPadMeshes, {
        targetX: 0.08, targetY: 0.35, yaw: 0.38, pitch: 0.04, dist: 4.7
      }, "k4");

      this.saxRoot.add(group);
    }

    /* ----------------------------------------------------------------------
       04 · CODO, CAMPANA GRABADA 2K, 4 CAZOLETAS GRAVES Y PROTECTOR CALADO YAMAHA
       ---------------------------------------------------------------------- */
    _buildBowBellAndFiligreeGuards() {
      const group = new THREE.Group();

      // Malla de alta definición (128×76) totalmente lisa para codo y campana diagonal
      const bowBellMesh = new THREE.Mesh(
        createConicalTube(this.bowBellCurve, 128, 76, this.bowBellRadiusAtT),
        this.mats.brassBell
      );
      group.add(bowBellMesh);

      // Revestimiento interior concéntrico exacto acompañando toda la boca diagonal de la campana
      const innerBellPts = [];
      for (let i = 0; i <= 10; i++) {
        const t = 0.64 + (i / 10) * 0.36;
        innerBellPts.push(this.bowBellCurve.getPointAt(t));
      }
      const innerBellCurve = new THREE.CatmullRomCurve3(innerBellPts);
      group.add(
        new THREE.Mesh(
          createConicalTube(
            innerBellCurve,
            44,
            64,
            (s) => this.bowBellRadiusAtT(0.64 + s * 0.36) - 0.016
          ),
          this.mats.bellInner
        )
      );

      // Labio enrollado continuo en el corte diagonal de la boca de la campana
      const bellEnd = this.bowBellCurve.getPointAt(1.0);
      const bellTan = this.bowBellCurve.getTangentAt(1.0).normalize();
      const bellRim = new THREE.Mesh(
        new THREE.TorusGeometry(this.bowBellRadiusAtT(1.0) - 0.004, 0.044, 24, 72),
        this.mats.brassHardware
      );
      bellRim.position.copy(bellEnd);
      bellRim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), bellTan);
      group.add(bellRim);

      // Abrazadera desmontable entre codo y campana
      const bellJointPt = this.bowBellCurve.getPointAt(0.60);
      const bellJoint = new THREE.Mesh(
        new THREE.TorusGeometry(this.bowBellRadiusAtT(0.60) + 0.012, 0.036, 16, 48),
        this.mats.brassHardware
      );
      bellJoint.position.copy(bellJointPt);
      bellJoint.rotation.x = Math.PI / 2;
      group.add(bellJoint);

      // Abrazadera circular decorativa cuerpo-campana (pared a pared sin colisión)
      const braceY = -1.86;
      const xBodyWall = this._bodyRadiusAtY(braceY);
      const bellPtAtBrace = this.bowBellCurve.getPointAt(0.74);
      const xBellWall = bellPtAtBrace.x - this.bowBellRadiusAtT(0.74);
      const braceLen = Math.max(0.18, xBellWall - xBodyWall);
      const braceMidX = (xBodyWall + xBellWall) * 0.5;

      const braceRing = new THREE.Mesh(
        new THREE.TorusGeometry(braceLen * 0.34, 0.028, 14, 32),
        this.mats.brassHardware
      );
      braceRing.position.set(braceMidX, braceY, 0);
      group.add(braceRing);

      [xBodyWall + 0.06, xBellWall - 0.06].forEach((bx) => {
        const stud = new THREE.Mesh(
          new THREE.CylinderGeometry(0.038, 0.048, 0.14, 16),
          this.mats.brassHardware
        );
        stud.rotation.z = Math.PI / 2;
        stud.position.set(bx, braceY, 0);
        group.add(stud);
      });

      // Helper para puntos exteriores sobre el codo/campana en ángulo θ (θ = 0 frente +Z, -0.35 hacia el cuerpo)
      const zAxis = new THREE.Vector3(0, 0, 1);
      const bowSurfaceFrame = (t, theta, extraR) => {
        const center = this.bowBellCurve.getPointAt(t);
        const tan = this.bowBellCurve.getTangentAt(t).normalize();
        const inPlaneN = new THREE.Vector3().crossVectors(zAxis, tan).normalize();
        const normal = new THREE.Vector3(
          Math.sin(theta) * inPlaneN.x + Math.cos(theta) * zAxis.x,
          Math.sin(theta) * inPlaneN.y + Math.cos(theta) * zAxis.y,
          Math.sin(theta) * inPlaneN.z + Math.cos(theta) * zAxis.z
        ).normalize();
        const r = this.bowBellRadiusAtT(t) + (extraR || 0);
        return {
          pos: center.clone().addScaledVector(normal, r),
          normal,
          center
        };
      };

      // --- 4 GRANDES CAZOLETAS GRAVES REALES (Do, Do♯ en la curva inferior del codo; Si y Si♭ en la campana frontal!) ---
      const graveSpecs = [
        { cupId: "cup_low_C",      t: 0.23, theta: 0.16,  cupR: 0.275, boreT: 0.74, restClosed: false, rodId: "rod_low_C",      touchLink: "lowC" },
        { cupId: "cup_low_Csharp", t: 0.36, theta: 0.04,  cupR: 0.285, boreT: 0.81, restClosed: true,  rodId: "rod_bell_lowB",  touchLink: "lowCsharp" },
        { cupId: "cup_low_B",      t: 0.65, theta: -0.24, cupR: 0.315, boreT: 0.89, restClosed: false, rodId: "rod_bell_lowB",  touchLink: "lowB" },
        { cupId: "cup_low_Bb",     t: 0.78, theta: -0.25, cupR: 0.345, boreT: 0.95, restClosed: false, rodId: "rod_bell_lowBb", touchLink: "lowBb" }
      ];

      const gravePivots = [];

      graveSpecs.forEach((gs) => {
        const chimneyH = 0.135;
        const chimneyR = gs.cupR * 0.82;
        const fSurf = bowSurfaceFrame(gs.t, gs.theta, -0.008);
        const fRim = bowSurfaceFrame(gs.t, gs.theta, chimneyH);

        const chGroup = new THREE.Group();
        chGroup.position.copy(fSurf.pos);
        chGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), fSurf.normal);

        const wall = new THREE.Mesh(
          new THREE.CylinderGeometry(chimneyR, chimneyR * 1.1, chimneyH + 0.008, 34, 1, true),
          this.mats.brassHardware
        );
        wall.position.y = (chimneyH + 0.008) * 0.5;
        chGroup.add(wall);

        const lip = new THREE.Mesh(
          new THREE.TorusGeometry(chimneyR, 0.015, 10, 34),
          this.mats.brassHardware
        );
        lip.rotation.x = Math.PI / 2;
        lip.position.y = chimneyH;
        chGroup.add(lip);

        const hole = new THREE.Mesh(
          new THREE.CircleGeometry(chimneyR * 0.92, 28),
          this.mats.holeDark
        );
        hole.rotation.x = -Math.PI / 2;
        hole.position.y = chimneyH * 0.92;
        chGroup.add(hole);
        group.add(chGroup);

        // Bisagra desplazada hacia el interior de la U para abrir limpiamente hacia afuera (+Z)
        const hingeFrame = bowSurfaceFrame(gs.t, gs.theta - 0.55, 0.19);
        const pivot = new THREE.Group();
        pivot.position.copy(hingeFrame.pos);

        const seatWorld = fRim.pos.clone().addScaledVector(fRim.normal, 0.018);
        const seatLocal = seatWorld.clone().sub(hingeFrame.pos);

        const cupHolder = new THREE.Group();
        cupHolder.position.copy(seatLocal);
        cupHolder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), fRim.normal);

        const cupMat = this.mats.silver.clone();
        const skirt = new THREE.Mesh(
          new THREE.CylinderGeometry(gs.cupR * 0.93, gs.cupR, 0.052, 36),
          cupMat
        );
        skirt.position.y = 0.026;
        cupHolder.add(skirt);

        const dome = new THREE.Mesh(
          new THREE.CylinderGeometry(gs.cupR * 0.54, gs.cupR * 0.93, 0.032, 34),
          cupMat
        );
        dome.position.y = 0.066;
        cupHolder.add(dome);

        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(gs.cupR * 0.9, gs.cupR * 0.9, 0.032, 30),
          this.mats.padLeather
        );
        pad.position.y = 0.004;
        cupHolder.add(pad);

        const res = new THREE.Mesh(
          new THREE.CylinderGeometry(gs.cupR * 0.48, gs.cupR * 0.52, 0.014, 24),
          this.mats.silver
        );
        res.position.y = -0.012;
        cupHolder.add(res);

        pivot.add(cupHolder);
        pivot.add(
          this._createCurvedArm(
            new THREE.Vector3(0, 0, 0),
            seatLocal.clone().addScaledVector(fRim.normal, 0.058),
            fRim.normal,
            0.07,
            0.024,
            cupMat
          )
        );

        group.add(pivot);
        this._tagPart(pivot, "campana", gs.touchLink);
        gravePivots.push(pivot);

        const crossDot = seatLocal.z * fRim.normal.x - seatLocal.x * fRim.normal.z;
        const openSign = crossDot >= 0 ? 1 : -1;
        const openAngle = openSign * 0.25;

        this.cupObjects[gs.cupId] = {
          pivot,
          axis: "y",
          openAngle,
          currentAngle: gs.restClosed ? 0 : openAngle,
          cupMat,
          padMesh: pad,
          escapePos: fRim.pos.clone().addScaledVector(fRim.normal, 0.06),
          escapeDir: fRim.normal.clone(),
          boreT: gs.boreT,
          rodId: gs.rodId
        };
      });

      // --- PROTECTOR PLATEADO ESTAMPADO, BISELADO Y CALADO ESTILO YAMAHA (ExtrudeGeometry) ---
      const guardsGroup = new THREE.Group();

      // 1. Placa calada vertical de las llaves de campana (Low B y Low Bb, idéntica a la foto Yamaha)
      const fB = bowSurfaceFrame(0.65, -0.24, 0.36);
      const fBb = bowSurfaceFrame(0.78, -0.25, 0.36);
      const bellGuardMid = fB.pos.clone().lerp(fBb.pos, 0.5);

      const bgShape = new THREE.Shape();
      bgShape.moveTo(-0.28, -0.92);
      bgShape.bezierCurveTo(0.28, -0.95, 0.36, -0.35, 0.34, 0.18);
      bgShape.bezierCurveTo(0.32, 0.72, 0.16, 0.96, -0.24, 1.02);
      bgShape.bezierCurveTo(-0.34, 0.62, -0.26, 0.15, -0.30, -0.32);
      bgShape.bezierCurveTo(-0.32, -0.62, -0.34, -0.82, -0.28, -0.92);

      // Calados interiores en S estilizados (holes) de la chapa plateada Yamaha
      const holeTop = new THREE.Path();
      holeTop.absellipse(0.02, 0.66, 0.12, 0.19, 0, Math.PI * 2, true, -0.2);
      bgShape.holes.push(holeTop);

      const holeMid = new THREE.Path();
      holeMid.absellipse(0.04, 0.0, 0.13, 0.22, 0, Math.PI * 2, true, 0.12);
      bgShape.holes.push(holeMid);

      const holeBot = new THREE.Path();
      holeBot.absellipse(0.02, -0.62, 0.12, 0.18, 0, Math.PI * 2, true, 0.2);
      bgShape.holes.push(holeBot);

      const bgGeo = new THREE.ExtrudeGeometry(bgShape, {
        depth: 0.032,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 4
      });
      const bellGuardPlate = new THREE.Mesh(bgGeo, this.mats.silver);
      bellGuardPlate.position.copy(bellGuardMid);
      bellGuardPlate.rotation.set(-0.04, -0.18, -0.12);
      guardsGroup.add(bellGuardPlate);

      // Medallones circulares de tope con fieltro granate regulable sobre Low Bb y Low B
      [0.42, -0.36].forEach((dy) => {
        const capGroup = new THREE.Group();
        capGroup.position.set(0.03, dy, 0.028);
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.175, 0.034, 28),
          this.mats.silver
        );
        disc.rotation.x = Math.PI / 2;
        capGroup.add(disc);

        const felt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.045, 20),
          this.mats.feltRed
        );
        felt.rotation.x = Math.PI / 2;
        felt.position.z = -0.028;
        capGroup.add(felt);
        bellGuardPlate.add(capGroup);
      });

      // 2. Protector plateado curvo calado inferior del codo (Low C y Low C# en la base de la foto)
      const fC = bowSurfaceFrame(0.32, 0.08, 0.36);
      const bowShape = new THREE.Shape();
      bowShape.moveTo(-0.56, 0.28);
      bowShape.bezierCurveTo(-0.36, -0.34, 0.24, -0.44, 0.62, 0.16);
      bowShape.bezierCurveTo(0.46, 0.34, 0.16, 0.12, -0.06, 0.10);
      bowShape.bezierCurveTo(-0.28, 0.08, -0.42, 0.34, -0.56, 0.28);

      const bowHole1 = new THREE.Path();
      bowHole1.absellipse(-0.24, -0.04, 0.12, 0.08, 0, Math.PI * 2, true, -0.4);
      bowShape.holes.push(bowHole1);

      const bowHole2 = new THREE.Path();
      bowHole2.absellipse(0.26, -0.06, 0.13, 0.08, 0, Math.PI * 2, true, 0.4);
      bowShape.holes.push(bowHole2);

      const bowGuardGeo = new THREE.ExtrudeGeometry(bowShape, {
        depth: 0.03,
        bevelEnabled: true,
        bevelThickness: 0.011,
        bevelSize: 0.011,
        bevelSegments: 4
      });
      const bowGuardPlate = new THREE.Mesh(bowGuardGeo, this.mats.silver);
      bowGuardPlate.position.copy(fC.pos);
      bowGuardPlate.rotation.set(0.08, 0.08, -0.14);
      guardsGroup.add(bowGuardPlate);

      const bowCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.175, 0.034, 28),
        this.mats.silver
      );
      bowCap.rotation.x = Math.PI / 2;
      bowCap.position.set(0.0, -0.12, 0.026);
      bowGuardPlate.add(bowCap);

      // Patas cilíndricas plateadas con tornillos dorados conectando los protectores al latón
      [
        { t: 0.21, th: 0.12 },
        { t: 0.43, th: 0.02 },
        { t: 0.60, th: -0.23 },
        { t: 0.83, th: -0.25 }
      ].forEach((leg) => {
        const sPt = bowSurfaceFrame(leg.t, leg.th, -0.008).pos;
        const ePt = bowSurfaceFrame(leg.t, leg.th, 0.35).pos;
        guardsGroup.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.LineCurve3(sPt, ePt), 4, 0.034, 14, false),
            this.mats.silver
          )
        );
        const capScrew = new THREE.Mesh(
          new THREE.CylinderGeometry(0.038, 0.038, 0.028, 16),
          this.mats.brassKnurled
        );
        capScrew.rotation.x = Math.PI / 2;
        capScrew.position.copy(ePt).add(new THREE.Vector3(0, 0, 0.02));
        guardsGroup.add(capScrew);
      });

      group.add(guardsGroup);

      this._tagPart(group, "campana");
      graveSpecs.forEach((gs, idx) => {
        this._tagPart(gravePivots[idx], "campana", gs.touchLink);
      });

      this._registerHighlight("campana_grave", gravePivots, {
        targetX: 0.92, targetY: -2.45, yaw: 0.18, pitch: -0.04, dist: 5.2
      }, "lowBb");
      this._registerHighlight("protectores", [guardsGroup], {
        targetX: 0.98, targetY: -2.55, yaw: 0.22, pitch: -0.04, dist: 5.3
      });
      this._registerHighlight("codo", [bowBellMesh], {
        targetX: 0.76, targetY: -3.55, yaw: 0.15, pitch: -0.12, dist: 5.7
      });
      this._registerHighlight("campana", [bellRim, bowBellMesh], {
        targetX: 1.85, targetY: -0.9, yaw: 0.28, pitch: 0.2, dist: 5.3
      });

      this.saxRoot.add(group);

      this.bellEscapePos = bellEnd.clone();
      this.bellEscapeDir = bellTan.clone();
    }

    /* ----------------------------------------------------------------------
       05 · SISTEMA DE FLUJO DE VIENTO CELESTE TRANSLÚCIDO SINCRONIZADO
       ---------------------------------------------------------------------- */
    _buildWindAirflowSystem() {
      this.airflowGroup = new THREE.Group();
      this.airflowGroup.visible = false;
      this.saxRoot.add(this.airflowGroup);

      this.baseWindTex = createWindRibbonTexture();
      this.windRibbonsContainer = new THREE.Group();
      this.airflowGroup.add(this.windRibbonsContainer);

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

        intakeGroup.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pStart, pMid, pEnd]), 24, 0.032, 10, false),
            new THREE.MeshBasicMaterial({
              color: 0xdff6ff,
              map: tex,
              transparent: true,
              opacity: 0.52,
              depthWrite: false,
              blending: THREE.AdditiveBlending
            })
          )
        );
      });
      this.airflowGroup.add(intakeGroup);

      this._rebuildWindRibbons();
    }

    _rebuildWindRibbons() {
      if (!this.windRibbonsContainer) return;
      const escape = this.getActiveEscapeInfo();
      const octNeck = this.acousticState.openOctNeck;
      const octBody = this.acousticState.openOctBody;
      const signature = `${escape.cupId}|${octNeck}|${octBody}`;
      if (signature === this._lastWindSignature) return;
      this._lastWindSignature = signature;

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

      const ribbonCount = 6;
      const samples = 30;
      const octaveOpen = octNeck || octBody;

      for (let r = 0; r < ribbonCount; r++) {
        const pts = [];
        const phaseAngle = (r / ribbonCount) * Math.PI * 2;
        const spreadScale = r % 2 === 0 ? 0.54 : 0.33;

        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          const t = u * escape.boreT;
          const center = this.boreCurve.getPointAt(Math.min(1, t));
          const boreR = 0.04 + t * 0.27;
          const swirl = phaseAngle + u * Math.PI * (octaveOpen ? 5.2 : 3.0);

          pts.push(
            new THREE.Vector3(
              center.x + Math.cos(swirl) * boreR * spreadScale,
              center.y + Math.sin(swirl) * boreR * spreadScale * 0.45,
              center.z + Math.sin(swirl) * boreR * spreadScale
            )
          );
        }

        const fanAngle = ((r - (ribbonCount - 1) / 2) / ribbonCount) * 1.15;
        const exitLen = escape.isBell ? 2.35 : 1.72;
        const tangentOut = escape.dir.clone().normalize();
        let lateral = new THREE.Vector3().crossVectors(tangentOut, new THREE.Vector3(0, 1, 0));
        if (lateral.lengthSq() < 0.01) lateral.set(1, 0, 0);
        lateral.normalize();

        const e1 = escape.pos
          .clone()
          .addScaledVector(tangentOut, exitLen * 0.38)
          .addScaledVector(lateral, Math.sin(fanAngle) * (escape.isBell ? 0.48 : 0.24))
          .add(new THREE.Vector3(0, Math.cos(phaseAngle) * 0.15, 0));

        const e2 = escape.pos
          .clone()
          .addScaledVector(tangentOut, exitLen)
          .addScaledVector(lateral, Math.sin(fanAngle) * (escape.isBell ? 1.12 : 0.6))
          .add(new THREE.Vector3(0, Math.cos(phaseAngle) * 0.36 + 0.16, 0));

        pts.push(escape.pos.clone(), e1, e2);

        const tex = this.baseWindTex.clone();
        tex.needsUpdate = true;
        tex.repeat.set(escape.isBell ? 3.4 : 2.3, 1);
        tex.offset.x = r * 0.17;
        this.windTextures.push({ tex, speed: 1.05 + (r % 3) * 0.22, isStaticIntake: false });

        const ribbonGeo = new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(pts),
          74,
          r % 2 === 0 ? 0.06 : 0.04,
          10,
          false
        );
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

      // Hebra fina de escape en la chimenea de octava activa (tudel o cuerpo según el balancín!)
      const activeOctCup = octNeck
        ? this.cupObjects["vent_oct_neck"]
        : octBody
          ? this.cupObjects["vent_oct_body"]
          : null;

      if (activeOctCup) {
        [-0.07, 0.07].forEach((offset, idx) => {
          const pA = activeOctCup.escapePos.clone().addScaledVector(activeOctCup.escapeDir, -0.04);
          const pB = activeOctCup.escapePos
            .clone()
            .addScaledVector(activeOctCup.escapeDir, 0.52)
            .add(new THREE.Vector3(offset, 0.1, offset));
          const pC = activeOctCup.escapePos
            .clone()
            .addScaledVector(activeOctCup.escapeDir, 1.18)
            .add(new THREE.Vector3(offset * 2.2, 0.24, offset * 2));

          const tex = this.baseWindTex.clone();
          tex.needsUpdate = true;
          tex.repeat.set(1.6, 1);
          this.windTextures.push({ tex, speed: 1.7 + idx * 0.25, isStaticIntake: false });

          this.windRibbonsContainer.add(
            new THREE.Mesh(
              new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pA, pB, pC]), 24, 0.026, 8, false),
              new THREE.MeshBasicMaterial({
                color: 0xe6f8ff,
                map: tex,
                transparent: true,
                opacity: 0.58,
                depthWrite: false,
                blending: THREE.AdditiveBlending
              })
            )
          );
        });
      }
    }

    /* ----------------------------------------------------------------------
       06 · API PÚBLICA DEL SISTEMA DE EJECUCIÓN CON LAS TECLAS REALES
       ---------------------------------------------------------------------- */
    _recomputeKinematics() {
      this.acousticState = resolverAcusticaSaxo(this.pressedTouches);

      // Calculamos el ángulo objetivo de cada varilla según si alguna de sus teclas está pisada
      Object.keys(this.rodObjects).forEach((rid) => {
        this.rodObjects[rid].goalAngle = 0;
      });
      this.pressedTouches.forEach((tid) => {
        const tObj = this.touchObjects[tid];
        if (tObj && tObj.rodId && this.rodObjects[tObj.rodId]) {
          this.rodObjects[tObj.rodId].goalAngle = tObj.rodAngle;
        }
      });
      // Si se pisa lowBb, arrastra mecánicamente también la varilla de lowB!
      if (this.pressedTouches.has("lowBb") && this.rodObjects["rod_bell_lowB"]) {
        this.rodObjects["rod_bell_lowB"].goalAngle = 0.35;
      }

      this._rebuildWindRibbons();
      return this.acousticState;
    }

    setPressedTouches(touchList) {
      this.pressedTouches = new Set(touchList || []);
      return this._recomputeKinematics();
    }

    setTouchPressed(touchId, isPressed) {
      if (isPressed) {
        this.pressedTouches.add(touchId);
      } else {
        this.pressedTouches.delete(touchId);
      }
      return this._recomputeKinematics();
    }

    toggleTouch(touchId) {
      if (this.pressedTouches.has(touchId)) {
        this.pressedTouches.delete(touchId);
      } else {
        this.pressedTouches.add(touchId);
      }
      this._recomputeKinematics();
      return this.pressedTouches.has(touchId);
    }

    getPressedTouches() {
      return Array.from(this.pressedTouches);
    }

    getAcousticState() {
      return this.acousticState;
    }

    getActiveEscapeInfo() {
      const cupId = this.acousticState.escapeCupId;
      if (cupId === "campana_boca" || !this.cupObjects[cupId]) {
        return {
          cupId: "campana_boca",
          isBell: true,
          boreT: 1.0,
          pos: this.bellEscapePos,
          dir: this.bellEscapeDir
        };
      }
      const c = this.cupObjects[cupId];
      return {
        cupId,
        isBell: false,
        boreT: c.boreT,
        pos: c.escapePos,
        dir: c.escapeDir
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

    _updateDrawerOffsets() {
      const w = (this.container && this.container.clientWidth) || window.innerWidth;
      const h = (this.container && this.container.clientHeight) || window.innerHeight;
      const isMobileBottomSheet = w <= 900 && h > 540;

      if (!this.isDrawerOpen) {
        this.drawerOffsetX = 0;
        this.drawerOffsetY = 0;
      } else if (isMobileBottomSheet) {
        this.drawerOffsetX = 0;
        this.drawerOffsetY = -1.7;
      } else {
        this.drawerOffsetX = 0.95;
        this.drawerOffsetY = 0;
      }
    }

    resetView() {
      this.defaultCamera = this._computeDefaultCamera();
      Object.assign(this.targetCamera, this.defaultCamera);
    }

    zoomBy(delta) {
      this.targetCamera.dist = Math.max(2.9, Math.min(23, this.targetCamera.dist + delta));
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

    highlightTarget(targetId) {
      const target = this.highlightTargets[targetId];
      if (!target) return;

      this._clearActiveHighlight();

      target.meshes.forEach((m) => {
        if (!m.userData._isolatedMat && m.material && m.material.clone) {
          m.material = m.material.clone();
          m.userData._isolatedMat = true;
        }
      });

      this.activeHighlight = {
        id: targetId,
        meshes: target.meshes,
        touchId: target.touchId,
        start: this.clock.getElapsedTime(),
        duration: 3.0
      };

      if (target.focus) {
        this.focusPart(this.selectedPart, target.focus);
      }
    }

    /* ----------------------------------------------------------------------
       07 · EVENTOS DE ROTACIÓN, PINCH-ZOOM Y TOQUE DIRECTO SOBRE TECLAS REALES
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

        if (this.isPinching && this.activePointers.size === 2) {
          const pts = Array.from(this.activePointers.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (this.prevPinchDist !== null) {
            this.zoomBy((this.prevPinchDist - dist) * 0.045);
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
          const nextHover =
            hit && hit.object.userData.touchId ? hit.object.userData.touchId : null;
          if (nextHover !== this.hoveredTouchId) {
            this.hoveredTouchId = nextHover;
            if (this.callbacks.onTouchHover) {
              this.callbacks.onTouchHover(nextHover, e.clientX, e.clientY);
            }
          } else if (nextHover && this.callbacks.onTouchHover) {
            this.callbacks.onTouchHover(nextHover, e.clientX, e.clientY);
          }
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
            const { partId, touchId } = hit.object.userData;
            if (touchId && this.callbacks.onTouchClick) {
              this.callbacks.onTouchClick(touchId);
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
      if (hits.length === 0) return null;
      // Priorizamos el impacto sobre una tecla interactuable si el rayo roza tecla y tubo
      const touchHit = hits.find((h) => Boolean(h.object.userData.touchId));
      return touchHit || hits[0];
    }

    /* ----------------------------------------------------------------------
       08 · BUCLE DE ANIMACIÓN CINEMÁTICA (60 FPS)
       Anima simultáneamente:
       1. Teclas pisadas (con arrastre acoplado de Bis y Si♭->Si grave)
       2. Rotación física de las 10 varillas longitudinales sobre sus postes
       3. Apertura/cierre exacto de las 22 cazoletas/zapatillas
       4. Flujo de viento celeste y vibración de la caña
       ---------------------------------------------------------------------- */
    _animate() {
      requestAnimationFrame(() => this._animate());

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.getElapsedTime();

      const easeCam = 1 - Math.exp(-8 * dt);
      this.cameraState.yaw += (this.targetCamera.yaw - this.cameraState.yaw) * easeCam;
      this.cameraState.pitch += (this.targetCamera.pitch - this.cameraState.pitch) * easeCam;
      this.cameraState.dist += (this.targetCamera.dist - this.cameraState.dist) * easeCam;
      this.cameraState.targetX +=
        (this.targetCamera.targetX + this.drawerOffsetX - this.cameraState.targetX) * easeCam;
      this.cameraState.targetY +=
        (this.targetCamera.targetY + this.drawerOffsetY - this.cameraState.targetY) * easeCam;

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

      // Resaltado luminoso si el usuario pidió localizar una pieza desde el texto
      const hl = this.activeHighlight;
      let hlProgress = 0;
      if (hl) {
        hlProgress = (elapsed - hl.start) / hl.duration;
        if (hlProgress >= 1) {
          this._clearActiveHighlight();
        } else {
          const fade = hlProgress > 0.72 ? (1 - hlProgress) / 0.28 : 1;
          const wave = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(hlProgress * Math.PI * 5))) * fade;
          hl.meshes.forEach((m) => {
            if (m.material && m.material.emissive) {
              m.material.emissive.setHex(0xf4f366);
              m.material.emissiveIntensity = 0.85 * wave;
            }
          });
        }
      }

      const mechEase = 1 - Math.exp(-16 * dt);

      // 1. Animación de las 21 teclas que pisan las manos (con arrastres mecánicos reales)
      Object.keys(this.touchObjects).forEach((tid) => {
        const t = this.touchObjects[tid];
        let pressed = this.pressedTouches.has(tid);
        // En un saxofón real, pisar Si♭ grave arrastra físicamente hacia abajo la espátula de Si grave
        if (tid === "lowB" && this.pressedTouches.has("lowBb")) pressed = true;

        let goal = pressed ? t.pressAngle : 0;
        if (this.activeHighlight && this.activeHighlight.touchId === tid) {
          const demo = Math.sin(hlProgress * Math.PI * 4) * 0.5 + 0.5;
          goal = t.pressAngle * demo;
        }

        t.currentAngle += (goal - t.currentAngle) * mechEase;
        t.pivot.rotation[t.axis] = t.currentAngle;

        const isHl = this.activeHighlight && this.activeHighlight.touchId === tid;
        if (!isHl && t.mat && t.mat.emissive) {
          if (this.hoveredTouchId === tid) {
            t.mat.emissive.setHex(0x585414);
          } else if (pressed) {
            t.mat.emissive.setHex(0x282408);
          } else {
            t.mat.emissive.setHex(0x000000);
          }
        }
      });

      // 2. Rotación física real de las 10 varillas longitudinales sobre sus postes
      Object.keys(this.rodObjects).forEach((rid) => {
        const rod = this.rodObjects[rid];
        rod.currentAngle += (rod.goalAngle - rod.currentAngle) * mechEase;
        rod.spinner.rotation.y = rod.currentAngle;
      });

      // 3. Apertura y cierre exacto de las 22 cazoletas/zapatillas según resolverAcusticaSaxo
      const cupsClosed = this.acousticState.cupsClosed;
      Object.keys(this.cupObjects).forEach((cid) => {
        const c = this.cupObjects[cid];
        const isClosed = cupsClosed[cid] !== false;
        const goal = isClosed ? 0 : c.openAngle;
        c.currentAngle += (goal - c.currentAngle) * mechEase;
        c.pivot.rotation[c.axis] = c.currentAngle;
      });

      // 4. Vibración física de la caña
      if (this.reedMesh) {
        this.reedMesh.rotation.z = this.airflowOn
          ? 0.088 + Math.sin(elapsed * 68) * 0.028
          : 0.088;
      }

      // 5. Desplazamiento fluido de las cintas de viento celeste
      if (this.airflowOn) {
        const speedMult = this.acousticState.octavaAbierta ? 1.45 : 1.0;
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
