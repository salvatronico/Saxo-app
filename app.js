/* ==========================================================================
   CONTROLADOR INTERACTIVO FULLSCREEN (app.js)
   Conecta el saxofón realista, el fondo desenfocado del estudio años 80,
   las llaves móviles, las cápsulas satélite periféricas y paneles Liquid Glass.
   ========================================================================== */

const viewport = document.getElementById("viewport");
const studioBackdrop = document.getElementById("studio-backdrop");
const canvasHost = document.getElementById("sax-canvas-host");
const railParts = document.getElementById("rail-parts");
const btnFisonomia = document.getElementById("btn-fisonomia");
const btnAirflow = document.getElementById("btn-airflow");
const btnMechanics = document.getElementById("btn-mechanics");
const btnScore = document.getElementById("btn-score");
const btnSound = document.getElementById("btn-sound");
const btnSoundLabel = document.getElementById("btn-sound-label");
const btnZoomIn = document.getElementById("btn-zoom-in");
const btnZoomOut = document.getElementById("btn-zoom-out");
const btnResetView = document.getElementById("btn-reset-view");

const infoDrawer = document.getElementById("info-drawer");
const drawerKicker = document.getElementById("drawer-kicker");
const drawerBody = document.getElementById("drawer-body");
const btnCloseDrawer = document.getElementById("btn-close-drawer");

// Cápsulas satélite periféricas
const satExplain = document.getElementById("sat-explain");
const satColumn = document.getElementById("sat-column");
const satWave = document.getElementById("sat-wave");
const satBadge = document.getElementById("sat-badge");
const satTitle = document.getElementById("sat-title");
const satDesc = document.getElementById("sat-desc");
const satPct = document.getElementById("sat-pct");
const satBar = document.getElementById("sat-bar");
const satHole = document.getElementById("sat-hole");
const satRegister = document.getElementById("sat-register");
const satWavePath = document.getElementById("sat-wave-path");

// Aplicamos la fotografía del estudio de los 80 como fondo desenfocado si está cargada
if (studioBackdrop && window.STUDIO_ENV_DATA_URI) {
  studioBackdrop.style.backgroundImage = `url("${window.STUDIO_ENV_DATA_URI}")`;
}

const estado = {
  panelAbierto: null,   // null | "parte" | "fisonomia" | "mecanica" | "partitura"
  parteActiva: null,
  flujoActivo: false,
  notaActivaId: "sol",
  tonalidadId: "do_mayor",
  ultimaLlaveTocada: null,
  waveFreq: 1.8
};

const saxAudio = new SaxAudio();

function obtenerNotaActual() {
  const escape = saxo3D.getActiveEscapeInfo();
  const octavaAbierta = !saxo3D.getKeyStates().octava;
  const mapa = NOTAS_POR_ESCAPE[escape.keyId] || NOTAS_POR_ESCAPE.fa;
  const datos = octavaAbierta ? mapa.octava : mapa.fundamental;
  return Object.assign({}, datos, {
    octavaAbierta,
    escapeKeyId: escape.keyId,
    presetId: mapa.presetId
  });
}

function reproducirNotaActual(duracion) {
  if (!saxAudio.isEnabled()) return;
  const nota = obtenerNotaActual();
  saxAudio.playNote(nota.freqHz, duracion || 1.05);
}

const saxo3D = new Saxo3D(canvasHost, {
  onPartClick: (partId) => {
    abrirParte(partId);
  },
  onKeyClick: (keyId) => {
    const quedoCerrada = saxo3D.toggleKey(keyId);
    const notaActual = obtenerNotaActual();
    estado.notaActivaId = notaActual.presetId;
    estado.ultimaLlaveTocada = { id: keyId, cerrada: quedoCerrada };

    if (!estado.flujoActivo) {
      estado.flujoActivo = true;
      saxo3D.setAirflow(true);
      actualizarVisibilidadFlujo();
    }

    reproducirNotaActual(1.0);
    actualizarSatelitesFlujo();
    if (estado.panelAbierto === "mecanica") {
      renderizarPanelMecanica();
    } else if (estado.panelAbierto === "partitura") {
      renderizarPanelPartitura();
    }
  },
  onEmptyClick: () => {
    if (estado.panelAbierto) cerrarPanel();
  },
  onCameraOrbit: (yaw, pitch) => {
    // Paralaje suave del estudio desenfocado al rotar el saxofón
    if (studioBackdrop) {
      const px = Math.sin(yaw) * 28;
      const py = pitch * 18;
      studioBackdrop.style.transform = `scale(1.1) translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
    }
  }
});

/* --------------------------------------------------------------------------
   1. BOTONES PEQUEÑOS DE LA BARRA LATERAL IZQUIERDA
   -------------------------------------------------------------------------- */
function crearBotonesLaterales() {
  railParts.innerHTML = "";

  PARTES_SAXO.forEach((parte) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "bubble-btn";
    boton.dataset.partId = parte.id;
    boton.title = `Enfocar y explorar ${parte.nombre}`;
    boton.innerHTML = `
      <span class="bubble-btn__icon">${parte.numero}</span>
      <span class="bubble-btn__label">${parte.etiquetaCorta}</span>
    `;

    boton.addEventListener("click", () => {
      if (estado.panelAbierto === "parte" && estado.parteActiva === parte.id) {
        cerrarPanel();
      } else {
        abrirParte(parte.id);
      }
    });

    railParts.appendChild(boton);
  });
}

/* --------------------------------------------------------------------------
   1B. RESALTAR AUTOMÁTICAMENTE MENCIONES DE LLAVES Y PIEZAS EN LOS PANELES
   -------------------------------------------------------------------------- */
const REFERENCIAS_PIEZAS = [
  { patron: "protectores metálicos plateados", target: "protectores" },
  { patron: "protectores calados plateados", target: "protectores" },
  { patron: "protectores plateados", target: "protectores" },
  { patron: "arco plateado articulado", target: "octava" },
  { patron: "chimenea de octava", target: "octava" },
  { patron: "llave de octava", target: "octava" },
  { patron: "zapatillas de cuero", target: "zapatillas" },
  { patron: "zapatilla de cuero", target: "zapatillas" },
  { patron: "zapatillas grandes", target: "campana_grave" },
  { patron: "cazoletas inferiores", target: "campana_grave" },
  { patron: "chimeneas de gran diámetro", target: "campana_grave" },
  { patron: "llaves de palma", target: "palma" },
  { patron: "mesa de meñique", target: "menique" },
  { patron: "laterales", target: "laterales" },
  { patron: "abrazadera metálica", target: "abrazadera" },
  { patron: "abrazadera dorada", target: "abrazadera" },
  { patron: "abrazadera", target: "abrazadera" },
  { patron: "boquilla de ebonita", target: "boquilla" },
  { patron: "boquilla", target: "boquilla" },
  { patron: "caña simple", target: "cana" },
  { patron: "lengüeta de madera", target: "cana" },
  { patron: "corcho natural", target: "corcho" },
  { patron: "corcho superior", target: "corcho" },
  { patron: "codo en U", target: "codo" },
  { patron: "boca acampanada", target: "campana" },
  { patron: "boca de la campana", target: "campana" }
];

const REGEX_REFERENCIAS = new RegExp(
  "(" +
    REFERENCIAS_PIEZAS.map((r) =>
      r.patron.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    ).join("|") +
    ")",
  "gi"
);

function enriquecerConReferencias(texto) {
  // Primero convertimos las listas de teclas (Si, La, Sol) y (Fa, Mi, Re) en botones exactos
  let html = texto
    .replace(
      /\(Si, La, Sol\)/g,
      '(<button type="button" class="part-ref" data-highlight-target="si">Si</button>, ' +
        '<button type="button" class="part-ref" data-highlight-target="la">La</button>, ' +
        '<button type="button" class="part-ref" data-highlight-target="sol">Sol</button>)'
    )
    .replace(
      /\(Fa, Mi, Re\)/g,
      '(<button type="button" class="part-ref" data-highlight-target="fa">Fa</button>, ' +
        '<button type="button" class="part-ref" data-highlight-target="mi">Mi</button>, ' +
        '<button type="button" class="part-ref" data-highlight-target="re">Re</button>)'
    );

  // Luego resaltamos frases de piezas solo fuera de etiquetas HTML ya creadas
  return html
    .split(/(<[^>]+>)/g)
    .map((segmento) => {
      if (segmento.startsWith("<")) return segmento;
      return segmento.replace(REGEX_REFERENCIAS, (match) => {
        const lower = match.toLowerCase();
        const found = REFERENCIAS_PIEZAS.find((r) => r.patron.toLowerCase() === lower);
        if (!found) return match;
        return `<button type="button" class="part-ref" data-highlight-target="${found.target}" title="Ver y resaltar en el saxofón">${match}</button>`;
      });
    })
    .join("");
}

function conectarReferenciasClicables() {
  drawerBody.querySelectorAll("[data-highlight-target]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const target = btn.dataset.highlightTarget;
      saxo3D.highlightTarget(target);

      btn.classList.add("is-pinged");
      setTimeout(() => btn.classList.remove("is-pinged"), 420);
    });
  });
}

/* --------------------------------------------------------------------------
   2. PANELES FLOTANTES iOS LIQUID GLASS
   -------------------------------------------------------------------------- */
function abrirParte(idParte) {
  const parte = PARTES_SAXO.find((item) => item.id === idParte);
  if (!parte) return;

  estado.panelAbierto = "parte";
  estado.parteActiva = idParte;
  saxo3D.focusPart(idParte, parte.cameraFocus);

  drawerKicker.textContent = parte.orden;
  drawerKicker.className = "bubble-tag bubble-tag--yellow";

  const listaPiezas = parte.piezasClave
    .map((p) => `<li>${enriquecerConReferencias(p)}</li>`)
    .join("");

  drawerBody.innerHTML = `
    <h2 class="drawer-title">${parte.nombre}</h2>
    <p class="drawer-subtitle">${parte.subtitulo}</p>
    <div class="drawer-rule"></div>
    <p class="drawer-tip"><span class="drawer-tip__dot"></span>Tocá cualquier pieza resaltada para iluminarla en el saxofón</p>

    <div class="drawer-block">
      <h3>Anatomía y comportamiento</h3>
      <p>${enriquecerConReferencias(parte.resumen)}</p>
    </div>

    <div class="drawer-block drawer-block--yellow">
      <h3>Flujo del aire en esta zona</h3>
      <p>${enriquecerConReferencias(parte.flujoAire)}</p>
    </div>

    <div class="drawer-block">
      <h3>Piezas clave</h3>
      <ul class="drawer-list">${listaPiezas}</ul>
    </div>
  `;

  conectarReferenciasClicables();
  mostrarDrawer();
  sincronizarBotones();
}

function abrirFisonomia() {
  if (estado.panelAbierto === "fisonomia") {
    cerrarPanel();
    return;
  }

  estado.panelAbierto = "fisonomia";
  estado.parteActiva = null;
  saxo3D.resetView();

  drawerKicker.textContent = "Fisonomía y acústica";
  drawerKicker.className = "bubble-tag bubble-tag--pink";

  const tarjetasHtml = FISONOMIA_GENERAL.tarjetas
    .map(
      (card, idx) => `
      <div class="drawer-block ${idx === 0 ? "drawer-block--yellow" : ""}">
        <h3>${card.etiqueta} · ${card.titulo}</h3>
        <p>${enriquecerConReferencias(card.texto)}</p>
      </div>
    `
    )
    .join("");

  drawerBody.innerHTML = `
    <h2 class="drawer-title">${FISONOMIA_GENERAL.titulo}</h2>
    <p class="drawer-subtitle">${FISONOMIA_GENERAL.subtitulo}</p>
    <div class="drawer-rule"></div>
    <p class="drawer-tip"><span class="drawer-tip__dot"></span>Tocá cualquier pieza resaltada para iluminarla en el saxofón</p>
    <p class="drawer-subtitle" style="color: #08080a; font-weight: 600;">
      ${enriquecerConReferencias(FISONOMIA_GENERAL.intro)}
    </p>
    ${tarjetasHtml}
  `;

  conectarReferenciasClicables();
  mostrarDrawer();
  sincronizarBotones();
}

function abrirPanelMecanica() {
  if (estado.panelAbierto === "mecanica") {
    cerrarPanel();
    return;
  }

  estado.panelAbierto = "mecanica";
  estado.parteActiva = null;
  saxo3D.focusPart(null, { targetX: 0.25, targetY: 0.25, yaw: 0.36, pitch: 0.04, dist: 11.4 });

  if (!estado.flujoActivo) {
    estado.flujoActivo = true;
    saxo3D.setAirflow(true);
    actualizarVisibilidadFlujo();
  }

  drawerKicker.textContent = "Mecánica en vivo · Llaves y huecos";
  drawerKicker.className = "bubble-tag bubble-tag--yellow";

  renderizarPanelMecanica();
  mostrarDrawer();
  actualizarSatelitesFlujo();
  sincronizarBotones();
}

function renderizarPanelMecanica() {
  const estadosLlaves = saxo3D.getKeyStates();
  const escape = saxo3D.getActiveEscapeInfo();
  const octavaAbierta = !estadosLlaves["octava"];

  const botonesNotas = NOTAS_LAB.map(
    (nota) => `
      <button
        type="button"
        class="note-pill ${estado.notaActivaId === nota.id ? "is-active" : ""}"
        data-note-id="${nota.id}"
      >
        ${nota.etiqueta}
      </button>
    `
  ).join("");

  const filasLlaves = LLAVES_SAXO.filter((l) => l.id !== "octava")
    .map((llave) => {
      const cerrada = estadosLlaves[llave.id];
      const esPrimerEscape = !cerrada && escape.keyId === llave.id;
      const chipClase = cerrada
        ? "key-state-chip--closed"
        : esPrimerEscape
          ? "key-state-chip--escape"
          : "key-state-chip--open";
      const chipTexto = cerrada
        ? "Cerrada"
        : esPrimerEscape
          ? "Sale aire"
          : "Abierta";

      return `
        <button type="button" class="key-row" data-toggle-key="${llave.id}">
          <span>
            <span class="key-row__name">${llave.nombre}</span>
            <span class="key-row__zone">${llave.zona}</span>
          </span>
          <span class="key-state-chip ${chipClase}">${chipTexto}</span>
        </button>
      `;
    })
    .join("");

  drawerBody.innerHTML = `
    <h2 class="drawer-title">Cómo actúan las llaves</h2>
    <p class="drawer-subtitle">
      Elegí una nota o tocá cualquier llave (aquí o directo sobre el instrumento) para ver levantarse las zapatillas y observar por qué hueco escapa el viento.
    </p>
    <div class="drawer-rule"></div>

    <div class="drawer-block">
      <h3>Probar notas (sonido real en Mi♭)</h3>
      <div class="notes-grid">${botonesNotas}</div>
      <button
        type="button"
        id="btn-octave-switch"
        class="octave-toggle ${octavaAbierta ? "is-open" : ""}"
      >
        <span>Llave de octava (+8ª en el tudel)</span>
        <span>${octavaAbierta ? "Abierta · +8ª" : "Cerrada"}</span>
      </button>
      <div class="audio-actions" style="margin-top: 8px;">
        <button type="button" id="btn-play-now" class="audio-btn audio-btn--primary">Escuchar nota</button>
        <button type="button" id="btn-sustain-now" class="audio-btn audio-btn--sustain ${saxAudio.isSustaining() ? "is-active" : ""}">
          ${saxAudio.isSustaining() ? "Detener soplo" : "Sostener soplo"}
        </button>
      </div>
    </div>

    <div class="drawer-block drawer-block--yellow">
      <h3>Control individual de chimeneas</h3>
      <div class="keys-stack">${filasLlaves}</div>
    </div>
  `;

  drawerBody.querySelectorAll("[data-note-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nota = NOTAS_LAB.find((n) => n.id === btn.dataset.noteId);
      if (!nota) return;
      estado.notaActivaId = nota.id;
      estado.ultimaLlaveTocada = null;
      saxo3D.setAllKeys(nota.cerradas);
      reproducirNotaActual(1.1);
      renderizarPanelMecanica();
      actualizarSatelitesFlujo();
    });
  });

  const btnOct = document.getElementById("btn-octave-switch");
  if (btnOct) {
    btnOct.addEventListener("click", () => {
      const quedoCerrada = saxo3D.toggleKey("octava");
      estado.ultimaLlaveTocada = { id: "octava", cerrada: quedoCerrada };
      reproducirNotaActual(1.0);
      renderizarPanelMecanica();
      actualizarSatelitesFlujo();
    });
  }

  conectarControlesAudioPanel(renderizarPanelMecanica);

  drawerBody.querySelectorAll("[data-toggle-key]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.toggleKey;
      const quedoCerrada = saxo3D.toggleKey(id);
      estado.notaActivaId = obtenerNotaActual().presetId;
      estado.ultimaLlaveTocada = { id, cerrada: quedoCerrada };
      reproducirNotaActual(1.0);
      renderizarPanelMecanica();
      actualizarSatelitesFlujo();
    });
  });
}

function conectarControlesAudioPanel(reRenderFn) {
  const btnPlay = document.getElementById("btn-play-now");
  const btnSustain = document.getElementById("btn-sustain-now");

  if (btnPlay) {
    btnPlay.addEventListener("click", () => {
      if (!saxAudio.isEnabled()) {
        saxAudio.setEnabled(true);
        actualizarBotonSonido();
      }
      if (saxAudio.isSustaining()) saxAudio.stop(0.05);
      reproducirNotaActual(1.25);
      if (reRenderFn) reRenderFn();
    });
  }

  if (btnSustain) {
    btnSustain.addEventListener("click", () => {
      if (saxAudio.isSustaining()) {
        saxAudio.stop(0.15);
      } else {
        if (!saxAudio.isEnabled()) {
          saxAudio.setEnabled(true);
          actualizarBotonSonido();
        }
        if (!estado.flujoActivo) {
          estado.flujoActivo = true;
          saxo3D.setAirflow(true);
          actualizarVisibilidadFlujo();
          actualizarSatelitesFlujo();
        }
        saxAudio.startSustained(obtenerNotaActual().freqHz);
      }
      if (reRenderFn) reRenderFn();
    });
  }
}

/* --------------------------------------------------------------------------
   2B. APARTADO GRÁFICO DE PARTITURA, PENTAGRAMA Y TONALIDAD EN Mi♭
   -------------------------------------------------------------------------- */
function renderizarPentagramaSvg(nota, tonalidad) {
  // Línea inferior Mi4 (step 0) en y = 88; cada paso diatónico sube 5.5px
  const stepToY = (step) => 88 - step * 5.5;
  const noteY = stepToY(nota.staffStep);
  const noteX = 228;

  // 5 líneas principales del pentagrama (steps 0, 2, 4, 6, 8)
  const lineasBase = [0, 2, 4, 6, 8]
    .map((s) => `<line class="staff-line" x1="14" y1="${stepToY(s)}" x2="326" y2="${stepToY(s)}" />`)
    .join("");

  // Líneas adicionales automáticas arriba o abajo del pentagrama
  const adicionales = [];
  if (nota.staffStep <= -2) {
    for (let s = -2; s >= nota.staffStep; s -= 2) {
      adicionales.push(
        `<line class="staff-ledger" x1="${noteX - 18}" y1="${stepToY(s)}" x2="${noteX + 18}" y2="${stepToY(s)}" />`
      );
    }
  } else if (nota.staffStep >= 10) {
    for (let s = 10; s <= nota.staffStep; s += 2) {
      adicionales.push(
        `<line class="staff-ledger" x1="${noteX - 18}" y1="${stepToY(s)}" x2="${noteX + 18}" y2="${stepToY(s)}" />`
      );
    }
  }

  // Armadura de clave de la tonalidad elegida
  const armaduraSvg = (tonalidad.armadura || [])
    .map((alt, idx) => {
      const ax = 78 + idx * 14;
      const ay = stepToY(alt.step) + 6;
      return `<text class="staff-accidental" x="${ax}" y="${ay}">${alt.tipo}</text>`;
    })
    .join("");

  // Plica hacia arriba debajo de Si4 (step < 4) o hacia abajo desde Si4 (step >= 4)
  const plicaAbajo = nota.staffStep >= 4;
  const stemX = plicaAbajo ? noteX - 7.5 : noteX + 7.5;
  const stemY2 = plicaAbajo ? noteY + 34 : noteY - 34;

  const alteracionNota = nota.alteracion
    ? `<text class="staff-accidental" x="${noteX - 24}" y="${noteY + 6}">${nota.alteracion}</text>`
    : "";

  return `
    <svg class="staff-svg" viewBox="0 0 340 132" role="img" aria-label="Pentagrama en clave de Sol mostrando ${nota.escrita}">
      ${lineasBase}
      <!-- Clave de Sol vectorial (anclada sobre la 2ª línea Sol4, independiente de fuentes del sistema) -->
      <g fill="none" stroke="#0a0a0c" stroke-linecap="round" stroke-linejoin="round">
        <path
          stroke-width="2.4"
          d="M 44 102 C 36 105, 31 99, 34 94 C 37 90, 42 93, 40 97
             M 44 102 L 48 25 C 49 18, 56 18, 56 26 C 56 38, 34 52, 34 69
             C 34 83, 46 89, 55 83 C 62 78, 61 67, 52 65 C 44 63, 40 70, 44 76"
        />
        <circle cx="37.5" cy="96.5" r="2.6" fill="#0a0a0c" stroke="none" />
      </g>
      ${armaduraSvg}
      ${adicionales.join("")}
      ${alteracionNota}
      <circle class="staff-note-halo" cx="${noteX}" cy="${noteY}" r="14" />
      <ellipse class="staff-note-head" cx="${noteX}" cy="${noteY}" rx="8.5" ry="6.2" transform="rotate(-18 ${noteX} ${noteY})" />
      <line class="staff-note-stem" x1="${stemX}" y1="${noteY}" x2="${stemX}" y2="${stemY2}" />
    </svg>
  `;
}

function abrirPanelPartitura() {
  if (estado.panelAbierto === "partitura") {
    cerrarPanel();
    return;
  }

  estado.panelAbierto = "partitura";
  estado.parteActiva = null;

  drawerKicker.textContent = "Partitura y tonalidad · Mi♭";
  drawerKicker.className = "bubble-tag bubble-tag--yellow";

  renderizarPanelPartitura();
  mostrarDrawer();
  sincronizarBotones();
}

function renderizarPanelPartitura() {
  const nota = obtenerNotaActual();
  const tonalidad =
    TONALIDADES_SAXO.find((t) => t.id === estado.tonalidadId) || TONALIDADES_SAXO[0];

  const botonesNotas = NOTAS_LAB.map(
    (n) => `
      <button
        type="button"
        class="note-pill ${nota.presetId === n.id ? "is-active" : ""}"
        data-score-note="${n.id}"
      >
        ${n.etiqueta}
      </button>
    `
  ).join("");

  const botonesTonalidad = TONALIDADES_SAXO.map(
    (t) => `
      <button
        type="button"
        class="tonality-pill ${t.id === tonalidad.id ? "is-active" : ""}"
        data-tonality-id="${t.id}"
      >
        <strong>${t.escrita} → ${t.concierto}</strong>
        <span>Armadura: ${t.simbolo}</span>
      </button>
    `
  ).join("");

  drawerBody.innerHTML = `
    <h2 class="drawer-title">Partitura y tonalidad</h2>
    <p class="drawer-subtitle">
      Mirá en tiempo real dónde se escribe cada llave en el pentagrama y qué nota real suena en concierto.
    </p>
    <div class="drawer-rule"></div>

    <div class="staff-card">
      ${renderizarPentagramaSvg(nota, tonalidad)}
    </div>

    <div class="pitch-compare">
      <div class="pitch-box">
        <span class="pitch-box__label">Escrita (Saxo alto)</span>
        <strong class="pitch-box__value">${nota.escrita}</strong>
        <span class="pitch-box__meta">Cifrado ${nota.cifrado}${nota.octavaAbierta ? " · +8ª" : ""}</span>
      </div>
      <div class="pitch-box">
        <span class="pitch-box__label">Sonido real (Concierto)</span>
        <strong class="pitch-box__value">${nota.concierto}</strong>
        <span class="pitch-box__meta">${nota.cifradoConcierto} · ${nota.freqHz.toFixed(1)} Hz</span>
      </div>
    </div>

    <div class="audio-actions">
      <button type="button" id="btn-play-now" class="audio-btn audio-btn--primary">Escuchar nota</button>
      <button type="button" id="btn-sustain-now" class="audio-btn audio-btn--sustain ${saxAudio.isSustaining() ? "is-active" : ""}">
        ${saxAudio.isSustaining() ? "Detener soplo" : "Sostener soplo"}
      </button>
    </div>

    <div class="drawer-block">
      <h3>Tocar escala en el saxofón</h3>
      <div class="notes-grid">${botonesNotas}</div>
      <button
        type="button"
        id="btn-score-octave"
        class="octave-toggle ${nota.octavaAbierta ? "is-open" : ""}"
      >
        <span>Llave de octava (+8ª)</span>
        <span>${nota.octavaAbierta ? "Abierta · +8ª" : "Cerrada"}</span>
      </button>
    </div>

    <div class="drawer-block">
      <h3>Tonalidad y armadura de clave</h3>
      <div class="tonality-grid">${botonesTonalidad}</div>
      <p style="margin-top: 8px;">${tonalidad.explicacion}</p>
    </div>
  `;

  conectarControlesAudioPanel(renderizarPanelPartitura);

  drawerBody.querySelectorAll("[data-score-note]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const n = NOTAS_LAB.find((item) => item.id === btn.dataset.scoreNote);
      if (!n) return;
      estado.notaActivaId = n.id;
      estado.ultimaLlaveTocada = null;
      saxo3D.setAllKeys(n.cerradas);
      reproducirNotaActual(1.1);
      renderizarPanelPartitura();
      actualizarSatelitesFlujo();
    });
  });

  const btnScoreOct = document.getElementById("btn-score-octave");
  if (btnScoreOct) {
    btnScoreOct.addEventListener("click", () => {
      const quedoCerrada = saxo3D.toggleKey("octava");
      estado.ultimaLlaveTocada = { id: "octava", cerrada: quedoCerrada };
      reproducirNotaActual(1.0);
      renderizarPanelPartitura();
      actualizarSatelitesFlujo();
    });
  }

  drawerBody.querySelectorAll("[data-tonality-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      estado.tonalidadId = btn.dataset.tonalityId;
      renderizarPanelPartitura();
    });
  });
}

function mostrarDrawer() {
  infoDrawer.classList.add("is-open");
  infoDrawer.setAttribute("aria-hidden", "false");
  viewport.classList.add("has-drawer");
  saxo3D.setDrawerOpen(true);
}

function cerrarPanel() {
  estado.panelAbierto = null;
  estado.parteActiva = null;
  infoDrawer.classList.remove("is-open");
  infoDrawer.setAttribute("aria-hidden", "true");
  viewport.classList.remove("has-drawer");
  saxo3D.setDrawerOpen(false);
  saxo3D.clearFocus();
  sincronizarBotones();
}

function sincronizarBotones() {
  railParts.querySelectorAll(".bubble-btn").forEach((btn) => {
    btn.classList.toggle(
      "is-active",
      estado.panelAbierto === "parte" && btn.dataset.partId === estado.parteActiva
    );
  });

  const esFiso = estado.panelAbierto === "fisonomia";
  btnFisonomia.classList.toggle("is-active", esFiso);
  btnFisonomia.setAttribute("aria-expanded", String(esFiso));

  const esMec = estado.panelAbierto === "mecanica";
  btnMechanics.classList.toggle("is-active", esMec);
  btnMechanics.setAttribute("aria-expanded", String(esMec));

  const esPartitura = estado.panelAbierto === "partitura";
  btnScore.classList.toggle("is-active", esPartitura);
  btnScore.setAttribute("aria-expanded", String(esPartitura));
}

function actualizarBotonSonido() {
  const on = saxAudio.isEnabled();
  btnSound.classList.toggle("is-sound-on", on);
  btnSound.classList.toggle("is-muted", !on);
  btnSound.setAttribute("aria-pressed", String(on));
  btnSoundLabel.textContent = on ? "Sonido: sí" : "Silenciado";
}

function actualizarVisibilidadFlujo() {
  btnAirflow.classList.toggle("is-active", estado.flujoActivo);
  btnAirflow.setAttribute("aria-pressed", String(estado.flujoActivo));

  satExplain.hidden = !estado.flujoActivo;
  satColumn.hidden = !estado.flujoActivo;
  satWave.hidden = !estado.flujoActivo;
}

/* --------------------------------------------------------------------------
   3. ACTUALIZACIÓN DE LAS 3 CÁPSULAS SATÉLITE PERIFÉRICAS
   -------------------------------------------------------------------------- */
function actualizarSatelitesFlujo() {
  if (!estado.flujoActivo) return;

  const estadosLlaves = saxo3D.getKeyStates();
  const escape = saxo3D.getActiveEscapeInfo();
  const octavaAbierta = !estadosLlaves["octava"];

  let titulo = "";
  let descripcion = "";
  let pct = 100;
  let freq = 0.85;
  let textoHueco = "Escape: Campana";

  if (escape.isBell) {
    pct = 100;
    freq = 0.82;
    textoHueco = "Escape: Campana";
  } else {
    const infoEscape = LLAVES_SAXO.find((l) => l.id === escape.keyId);
    if (infoEscape) {
      pct = infoEscape.columnaPct;
      freq = infoEscape.frecuenciaHz;
      textoHueco = `Escape: ${infoEscape.notaCorta}`;
    }
  }

  if (octavaAbierta) {
    freq *= 1.85;
  }
  estado.waveFreq = freq;

  const notaPreset = NOTAS_LAB.find((n) => n.id === estado.notaActivaId);

  if (estado.ultimaLlaveTocada) {
    const llaveObj = LLAVES_SAXO.find((l) => l.id === estado.ultimaLlaveTocada.id);
    titulo = llaveObj
      ? `${llaveObj.nombre} (${estado.ultimaLlaveTocada.cerrada ? "Cerrada" : "Abierta"})`
      : "Combinación libre";
    descripcion = llaveObj
      ? estado.ultimaLlaveTocada.cerrada
        ? llaveObj.explicacionCerrada
        : llaveObj.explicacionAbierta
      : "";
  } else if (notaPreset) {
    titulo = octavaAbierta
      ? `${notaPreset.etiqueta} · Octava alta (+8ª)`
      : notaPreset.nombreCompleto;
    descripcion = octavaAbierta
      ? `${notaPreset.resumen} La chimenea de octava del tudel está abierta y duplica la frecuencia de la onda.`
      : notaPreset.resumen;
  } else {
    titulo = escape.isBell
      ? "Tubo completo sellado"
      : `Columna hasta ${textoHueco}`;
    descripcion =
      "La corriente de aire recorre el interior cónico hasta encontrar la primera zapatilla abierta, donde libera la onda sonora.";
  }

  satBadge.textContent = octavaAbierta ? "Octava +8ª" : "Flujo de aire";
  satTitle.textContent = titulo;
  satDesc.textContent = descripcion;

  satPct.textContent = `${pct}% del tubo`;
  satBar.style.width = `${pct}%`;
  satHole.textContent = textoHueco;

  satRegister.textContent = octavaAbierta ? "Octava alta (+8ª)" : "Fundamental";
}

let wavePhase = 0;
function animarOndaSatelite() {
  requestAnimationFrame(animarOndaSatelite);
  if (!estado.flujoActivo || !satWavePath) return;

  wavePhase += 0.08 * estado.waveFreq;
  const pts = [];
  for (let x = 0; x <= 180; x += 5) {
    const y = 17 + Math.sin((x / 180) * Math.PI * 2 * (1.2 + estado.waveFreq) - wavePhase) * 10;
    pts.push(`${x === 0 ? "M" : "L"} ${x} ${y.toFixed(1)}`);
  }
  satWavePath.setAttribute("d", pts.join(" "));
}

/* --------------------------------------------------------------------------
   4. EVENTOS DE INTERFAZ Y TECLADO
   -------------------------------------------------------------------------- */
btnFisonomia.addEventListener("click", abrirFisonomia);
btnMechanics.addEventListener("click", abrirPanelMecanica);
btnScore.addEventListener("click", abrirPanelPartitura);
btnCloseDrawer.addEventListener("click", cerrarPanel);

btnSound.addEventListener("click", () => {
  const nuevoEstado = !saxAudio.isEnabled();
  saxAudio.setEnabled(nuevoEstado);
  actualizarBotonSonido();
  if (nuevoEstado) {
    reproducirNotaActual(0.85);
  }
  if (estado.panelAbierto === "mecanica") renderizarPanelMecanica();
  if (estado.panelAbierto === "partitura") renderizarPanelPartitura();
});

btnAirflow.addEventListener("click", () => {
  estado.flujoActivo = !estado.flujoActivo;
  saxo3D.setAirflow(estado.flujoActivo);
  actualizarVisibilidadFlujo();
  if (estado.flujoActivo) {
    actualizarSatelitesFlujo();
  }
});

btnZoomIn.addEventListener("click", () => saxo3D.zoomBy(-2.0));
btnZoomOut.addEventListener("click", () => saxo3D.zoomBy(2.0));
btnResetView.addEventListener("click", () => saxo3D.resetView());

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && estado.panelAbierto) cerrarPanel();
  if (e.key === "+" || e.key === "=") saxo3D.zoomBy(-1.6);
  if (e.key === "-") saxo3D.zoomBy(1.6);
});

crearBotonesLaterales();
actualizarVisibilidadFlujo();
actualizarBotonSonido();
animarOndaSatelite();

console.log("Saxofón Alto · Atlas Interactivo cargado correctamente.");
