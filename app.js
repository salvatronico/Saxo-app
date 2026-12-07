/* ==========================================================================
   CONTROLADOR INTERACTIVO FULLSCREEN (app.js)
   Conecta el saxofón alto fotorrealista 2K, las 21 teclas y 10 varillas
   articuladas, categorías UX ordenadas, flujo de viento celeste, sonido en
   Mi♭, partitura oscura y paneles iOS 26 Liquid Glass gris hierro oscuro.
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
const touchTooltip = document.getElementById("touch-tooltip");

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

if (studioBackdrop && window.STUDIO_ENV_DATA_URI) {
  studioBackdrop.style.backgroundImage = `url("${window.STUDIO_ENV_DATA_URI}")`;
}

// Índices rápidos de las 21 teclas reales y sus atajos de teclado físico
const MAPA_TECLAS_ID = {};
const MAPA_ATAJOS_CODIGO = {};
TECLAS_EJECUCION.forEach((t) => {
  MAPA_TECLAS_ID[t.id] = t;
  if (t.atajo) {
    MAPA_ATAJOS_CODIGO[t.atajo] = t;
  }
});

// Nombres legibles de las salidas acústicas
const NOMBRES_ESCAPE_CAZOLETA = {
  cup_palm_F: "Palma Fa",
  cup_side_E: "Lateral Mi",
  cup_palm_Eb: "Palma Mi♭",
  cup_palm_D: "Palma Re",
  cup_B: "1 · Si",
  cup_side_C: "Lateral Do",
  cup_C_aux: "Puente Do / Si♭",
  cup_A: "2 · La",
  cup_side_Bb: "Lateral Si♭",
  cup_G: "3 · Sol",
  cup_Gsharp: "Sol♯",
  cup_F: "4 · Fa",
  cup_Fsharp_aux: "Puente Fa♯",
  cup_E: "5 · Mi",
  cup_D: "6 · Re",
  cup_low_Eb: "Mi♭ grave",
  cup_low_C: "Do grave",
  cup_low_Csharp: "Do♯ grave",
  cup_low_B: "Si grave",
  cup_low_Bb: "Si♭ grave",
  campana_boca: "Campana"
};

// Catálogo descriptivo de las 10 varillas móviles para la pestaña "Varillas"
const CATALOGO_VARILLAS = [
  { id: "rod_upper_stack", nombre: "Eje frontal superior", teclas: ["frontF", "k1", "bis", "k2", "k3"], desc: "Cazoletas Si, Do auxiliar, La y Sol", hl: "si" },
  { id: "rod_lower_stack", nombre: "Eje frontal inferior", teclas: ["k4", "k5", "k6"], desc: "Cazoletas Fa, puente Fa♯, Mi y Re", hl: "fa" },
  { id: "rod_octave", nombre: "Varilla doble octava", teclas: ["oct"], desc: "Balancín automático cuerpo / tudel", hl: "octava" },
  { id: "rod_palm", nombre: "Varilla llaves de palma", teclas: ["palmD", "palmEb", "palmF"], desc: "Chimeneas agudas Re6, Mi♭6 y Fa6", hl: "palma" },
  { id: "rod_side_keys", nombre: "Varilla llaves laterales", teclas: ["sideBb", "sideC", "sideE"], desc: "Palancas derechas Si♭, Do y Mi ag.", hl: "laterales" },
  { id: "rod_gsharp", nombre: "Eje articulado Sol♯", teclas: ["gSharp"], desc: "Puente retenido por la mano derecha", hl: "menique" },
  { id: "rod_low_Eb", nombre: "Varilla Mi♭ grave", teclas: ["lowEb"], desc: "Cazoleta grande en la base del cuerpo", hl: "menique" },
  { id: "rod_low_C", nombre: "Varilla Do grave", teclas: ["lowC"], desc: "Transmisión larga hasta el codo", hl: "codo" },
  { id: "rod_bell_lowB", nombre: "Varilla campana Si / Do♯", teclas: ["lowB", "lowCsharp", "lowBb"], desc: "Arrastrada también por Si♭ grave", hl: "campana_grave" },
  { id: "rod_bell_lowBb", nombre: "Varilla campana Si♭", teclas: ["lowBb"], desc: "Cazoleta mayor del extremo de campana", hl: "campana_grave" }
];

const estado = {
  panelAbierto: null,   // null | "parte" | "fisonomia" | "mecanica" | "partitura"
  parteActiva: null,
  tabMecanica: "manos", // "manos" | "escala" | "varillas"
  tabPartitura: "escala", // "escala" | "tonalidad"
  flujoActivo: false,
  tonalidadId: "do_mayor",
  modoTeclado: "vivo",  // "vivo" | "fijar"
  ultimaTeclaAccionada: null,
  waveFreq: 1.8
};

const teclasTecladoActivas = new Set();
const saxAudio = new SaxAudio();

/* --------------------------------------------------------------------------
   0. LECTURA ACÚSTICA Y SONIDO EN TIEMPO REAL
   -------------------------------------------------------------------------- */
function obtenerEstadoAcusticoUI() {
  const ac = saxo3D.getAcousticState();
  const escapeNombre = NOMBRES_ESCAPE_CAZOLETA[ac.escapeCupId] || "Campana";
  let octavaTexto = "Octava cerrada";
  if (ac.openOctNeck) {
    octavaTexto = "Octava tudel (+8ª)";
  } else if (ac.openOctBody) {
    octavaTexto = "Octava cuerpo (+8ª)";
  }

  const digExacta =
    DIGITACIONES_REALES.find(
      (d) =>
        d.teclas.length === ac.teclasPresionadas.length &&
        d.teclas.every((tid) => ac.teclasPresionadas.includes(tid))
    ) || DIGITACIONES_REALES.find((d) => d.midi === ac.writtenMidi);

  return Object.assign({}, ac, {
    escapeNombre,
    octavaTexto,
    digitacionId: digExacta ? digExacta.id : null
  });
}

function reproducirNotaActual(duracion) {
  if (!saxAudio.isEnabled()) return;
  const ac = saxo3D.getAcousticState();
  saxAudio.playNote(ac.freqHz, duracion || 0.95);
}

function ocultarTooltipTecla() {
  if (touchTooltip) {
    touchTooltip.hidden = true;
  }
}

function actualizarTooltipTecla(touchId, clientX, clientY) {
  if (!touchTooltip) return;
  if (!touchId || !MAPA_TECLAS_ID[touchId]) {
    touchTooltip.hidden = true;
    return;
  }

  const tecla = MAPA_TECLAS_ID[touchId];
  const presionadas = new Set(saxo3D.getPressedTouches());
  const estaPisada = presionadas.has(touchId);
  const arrastradaPorSib = !estaPisada && touchId === "lowB" && presionadas.has("lowBb");

  let textoEstado = "";
  if (estaPisada) {
    textoEstado =
      tecla.reposo === "abierta"
        ? "Presionada · cierra su cazoleta"
        : "Presionada · abre su chimenea";
  } else if (arrastradaPorSib) {
    textoEstado = "Acoplada · arrastrada por Si♭ grave";
  } else {
    textoEstado =
      tecla.reposo === "abierta"
        ? "En reposo · cazoleta abierta"
        : "En reposo · cerrada por resorte";
  }

  touchTooltip.innerHTML = `
    <div class="touch-tooltip__top">
      <span class="touch-tooltip__name">${tecla.etiqueta}</span>
      <span class="touch-tooltip__kbd">${tecla.atajoLabel}</span>
    </div>
    <span class="touch-tooltip__finger">${tecla.dedo}</span>
    <span class="touch-tooltip__state">${textoEstado}</span>
  `;
  touchTooltip.hidden = false;

  const pad = 12;
  const w = 224;
  const h = 68;
  const x = Math.min(window.innerWidth - w - pad, Math.max(pad, clientX + 14));
  const y = Math.min(window.innerHeight - h - pad, Math.max(pad, clientY - 16));
  touchTooltip.style.transform = `translate3d(${x}px, ${y}px, 0)`;
}

function notificarCambioMecanico(duracionAudio) {
  if (!estado.flujoActivo) {
    estado.flujoActivo = true;
    saxo3D.setAirflow(true);
    actualizarVisibilidadFlujo();
  }

  reproducirNotaActual(duracionAudio || 0.95);
  actualizarSatelitesFlujo();

  if (estado.panelAbierto === "mecanica") {
    renderizarPanelMecanica();
  } else if (estado.panelAbierto === "partitura") {
    renderizarPanelPartitura();
  }
}

const saxo3D = new Saxo3D(canvasHost, {
  onPartClick: (partId) => {
    ocultarTooltipTecla();
    abrirParte(partId);
  },
  onTouchClick: (touchId) => {
    const quedoPresionada = saxo3D.toggleTouch(touchId);
    estado.ultimaTeclaAccionada = { id: touchId, presionada: quedoPresionada };
    notificarCambioMecanico(0.95);
  },
  onTouchHover: (touchId, clientX, clientY) => {
    actualizarTooltipTecla(touchId, clientX, clientY);
  },
  onEmptyClick: () => {
    ocultarTooltipTecla();
    if (estado.panelAbierto) cerrarPanel();
  },
  onCameraOrbit: (yaw, pitch) => {
    if (studioBackdrop) {
      const px = Math.sin(yaw) * 28;
      const py = pitch * 18;
      studioBackdrop.style.transform = `scale(1.1) translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
    }
  }
});

canvasHost.addEventListener("pointerdown", ocultarTooltipTecla);

/* --------------------------------------------------------------------------
   1. BOTONES COMPACTOS DE LA BARRA LATERAL IZQUIERDA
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
   1B. RESALTAR AUTOMÁTICAMENTE MENCIONES DE TECLAS, VARILLAS Y PIEZAS
   -------------------------------------------------------------------------- */
const REFERENCIAS_PIEZAS = [
  { patron: "chimenea de octava del cuerpo", target: "octava_cuerpo" },
  { patron: "octava del cuerpo", target: "octava_cuerpo" },
  { patron: "chimenea de octava superior", target: "octava" },
  { patron: "chimenea superior del tudel", target: "octava" },
  { patron: "chimeneas de octava", target: "octava" },
  { patron: "zapatilla de octava superior", target: "octava" },
  { patron: "tecla de octava", target: "octava" },
  { patron: "llave de octava", target: "octava" },
  { patron: "costillas longitudinales", target: "costillas" },
  { patron: "varillas plateadas", target: "varillas" },
  { patron: "ejes concéntricos", target: "varillas" },
  { patron: "varillas", target: "varillas" },
  { patron: "protectores plateados estampados y calados", target: "protectores" },
  { patron: "protectores plateados biselados", target: "protectores" },
  { patron: "protectores plateados", target: "protectores" },
  { patron: "zapatillas de cuero", target: "zapatillas" },
  { patron: "cazoletas mayores", target: "campana_grave" },
  { patron: "chimeneas de gran diámetro", target: "campana_grave" },
  { patron: "llaves de palma", target: "palma" },
  { patron: "llaves laterales", target: "laterales" },
  { patron: "doble espátula de meñique derecho", target: "menique" },
  { patron: "mesa de meñique izquierdo", target: "menique" },
  { patron: "mesa del meñique izquierdo", target: "menique" },
  { patron: "mesa de meñique", target: "menique" },
  { patron: "abrazadera metálica dorada", target: "abrazadera" },
  { patron: "abrazadera dorada", target: "abrazadera" },
  { patron: "abrazadera", target: "abrazadera" },
  { patron: "boquilla de ebonita", target: "boquilla" },
  { patron: "boquilla", target: "boquilla" },
  { patron: "caña simple", target: "cana" },
  { patron: "lengüeta de madera", target: "cana" },
  { patron: "lengüeta vibrante", target: "cana" },
  { patron: "corcho natural", target: "corcho" },
  { patron: "codo desmontable", target: "codo" },
  { patron: "codo en U", target: "codo" },
  { patron: "campana grabada", target: "campana" },
  { patron: "campana acampanada", target: "campana" },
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
  let html = texto
    .replace(
      /\(Si, Bis, La, Sol\)/g,
      '(<button type="button" class="part-ref" data-highlight-target="si">Si</button>, ' +
        '<button type="button" class="part-ref" data-highlight-target="bis">Bis</button>, ' +
        '<button type="button" class="part-ref" data-highlight-target="la">La</button>, ' +
        '<button type="button" class="part-ref" data-highlight-target="sol">Sol</button>)'
    )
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

  return html
    .split(/(<[^>]+>)/g)
    .map((segmento) => {
      if (segmento.startsWith("<")) return segmento;
      return segmento.replace(REGEX_REFERENCIAS, (match) => {
        const lower = match.toLowerCase();
        const found = REFERENCIAS_PIEZAS.find((r) => r.patron.toLowerCase() === lower);
        if (!found) return match;
        return `<button type="button" class="part-ref" data-highlight-target="${found.target}" title="Enfocar e iluminar en el saxofón">${match}</button>`;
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
   2. PANELES FLOTANTES iOS 26 LIQUID GLASS GRIS HIERRO OSCURO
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
  drawerBody.scrollTop = 0;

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
    <p class="drawer-intro">${enriquecerConReferencias(FISONOMIA_GENERAL.intro)}</p>
    ${tarjetasHtml}
  `;
  drawerBody.scrollTop = 0;

  conectarReferenciasClicables();
  mostrarDrawer();
  sincronizarBotones();
}

/* --------------------------------------------------------------------------
   2A. PANEL «TOCAR TECLAS» ORGANIZADO EN 3 CATEGORÍAS (Manos / Escala / Varillas)
   -------------------------------------------------------------------------- */
const GRUPOS_MANO_IZQ = [
  { id: "pulgar_izq", titulo: "Pulgar" },
  { id: "frontal_izq", titulo: "Nácares frontales" },
  { id: "palma_izq", titulo: "Palma (agudos)" },
  { id: "menique_izq", titulo: "Mesa de meñique" }
];

const GRUPOS_MANO_DER = [
  { id: "frontal_der", titulo: "Nácares frontales" },
  { id: "lateral_der", titulo: "Llaves laterales" },
  { id: "menique_der", titulo: "Meñique (rodillos)" }
];

const REGISTROS_ESCALA = [
  { titulo: "Registro grave (Si♭3 – Re4)", filtro: (d) => d.midi <= 62 },
  { titulo: "Registro medio (Mi♭4 – Do♯5)", filtro: (d) => d.midi >= 63 && d.midi <= 73 },
  { titulo: "Registro agudo y palma (Re5 – Fa6)", filtro: (d) => d.midi >= 74 }
];

function construirGrillaPorRegistros(digitacionActivaId, attrName) {
  return REGISTROS_ESCALA.map((reg) => {
    const botones = DIGITACIONES_REALES.filter(reg.filtro)
      .map(
        (dig) => `
          <button
            type="button"
            class="note-pill ${digitacionActivaId === dig.id ? "is-active" : ""}"
            ${attrName}="${dig.id}"
            title="Aplicar digitación real de ${dig.etiqueta}"
          >
            ${dig.etiqueta}
          </button>
        `
      )
      .join("");

    return `
      <div class="register-section">
        <span class="register-section__title">${reg.titulo}</span>
        <div class="chromatic-grid">${botones}</div>
      </div>
    `;
  }).join("");
}

function abrirPanelMecanica() {
  if (estado.panelAbierto === "mecanica") {
    cerrarPanel();
    return;
  }

  estado.panelAbierto = "mecanica";
  estado.parteActiva = null;
  saxo3D.focusPart(null, { targetX: 0.22, targetY: 0.28, yaw: 0.12, pitch: 0.03, dist: 12.0 });

  if (!estado.flujoActivo) {
    estado.flujoActivo = true;
    saxo3D.setAirflow(true);
    actualizarVisibilidadFlujo();
  }

  drawerKicker.textContent = "Ejecución real · 21 teclas";
  drawerKicker.className = "bubble-tag bubble-tag--yellow";

  renderizarPanelMecanica(true);
  mostrarDrawer();
  actualizarSatelitesFlujo();
  sincronizarBotones();
}

function construirColumnaManoHtml(tituloMano, gruposDef, pressedSet) {
  let activasMano = 0;
  const bloquesHtml = gruposDef
    .map((g) => {
      const teclasGrupo = TECLAS_EJECUCION.filter((t) => t.grupo === g.id);
      const botones = teclasGrupo
        .map((t) => {
          const isPressed = pressedSet.has(t.id);
          if (isPressed) activasMano++;

          const isCoupled =
            !isPressed &&
            ((t.id === "lowB" && pressedSet.has("lowBb")) ||
              (t.id === "k1" && pressedSet.has("bis")));

          const dotClass =
            t.reposo === "cerrada"
              ? "finger-btn__dot finger-btn__dot--spring"
              : "finger-btn__dot";

          return `
            <button
              type="button"
              class="finger-btn ${isPressed ? "is-pressed" : ""} ${isCoupled ? "is-coupled" : ""}"
              data-touch-btn="${t.id}"
              title="${t.dedo} · Atajo [${t.atajoLabel}]"
            >
              <span class="finger-btn__left">
                <span class="${dotClass}"></span>
                <span class="finger-btn__label">${t.corto}</span>
              </span>
              <span class="finger-btn__kbd">${t.atajoLabel}</span>
            </button>
          `;
        })
        .join("");

      return `
        <div class="hand-group">
          <span class="hand-group__title">${g.titulo}</span>
          ${botones}
        </div>
      `;
    })
    .join("");

  return `
    <div class="hand-col">
      <div class="hand-col__header">
        <span>${tituloMano}</span>
        <span class="hand-col__count">${activasMano}</span>
      </div>
      ${bloquesHtml}
    </div>
  `;
}

function renderizarPanelMecanica(resetScroll) {
  const prevScroll = resetScroll ? 0 : drawerBody.scrollTop;
  const ac = obtenerEstadoAcusticoUI();
  const pressedSet = new Set(ac.teclasPresionadas);

  let tituloMecanico = "Articulación activa";
  let detalleMecanico = ac.explicacionViva;
  if (estado.ultimaTeclaAccionada && MAPA_TECLAS_ID[estado.ultimaTeclaAccionada.id]) {
    const tInfo = MAPA_TECLAS_ID[estado.ultimaTeclaAccionada.id];
    const verbo = estado.ultimaTeclaAccionada.presionada ? "Presionada" : "Liberada";
    tituloMecanico = `${tInfo.etiqueta} (${verbo})`;
    detalleMecanico = tInfo.accionMecanica;
  }

  let contenidoTabHtml = "";

  if (estado.tabMecanica === "manos") {
    const colIzqHtml = construirColumnaManoHtml("Mano izq.", GRUPOS_MANO_IZQ, pressedSet);
    const colDerHtml = construirColumnaManoHtml("Mano der.", GRUPOS_MANO_DER, pressedSet);
    contenidoTabHtml = `
      <div class="mode-bar">
        <div class="mode-switch" role="group" aria-label="Modo de teclado físico">
          <button
            type="button"
            class="mode-chip ${estado.modoTeclado === "vivo" ? "is-active" : ""}"
            data-kbd-mode="vivo"
          >
            Teclado: en vivo
          </button>
          <button
            type="button"
            class="mode-chip ${estado.modoTeclado === "fijar" ? "is-active" : ""}"
            data-kbd-mode="fijar"
          >
            Teclado: fijar
          </button>
        </div>
        <button type="button" id="btn-release-all" class="release-btn" title="Soltar todos los dedos (Do♯5)">
          Soltar
        </button>
      </div>

      <div class="hands-board">
        ${colIzqHtml}
        ${colDerHtml}
      </div>

      <div class="mech-readout">
        <strong id="mech-readout-title">${tituloMecanico}</strong>
        <p id="mech-readout-desc">${detalleMecanico}</p>
      </div>
    `;
  } else if (estado.tabMecanica === "escala") {
    contenidoTabHtml = `
      <div class="drawer-block" style="display:flex;flex-direction:column;gap:9px;">
        ${construirGrillaPorRegistros(ac.digitacionId, "data-fingering-id")}
      </div>
    `;
  } else {
    const filasVarillas = CATALOGO_VARILLAS.map((v) => {
      const activa = v.teclas.some((tid) => pressedSet.has(tid));
      return `
        <button type="button" class="rod-item ${activa ? "is-moving" : ""}" data-rod-focus="${v.hl}" style="width:100%;text-align:left;cursor:pointer;">
          <span>
            <span class="rod-item__name">${v.nombre}</span>
            <span class="rod-item__sub">${v.desc}</span>
          </span>
          <span class="rod-badge">${activa ? "Girando" : "Reposo"}</span>
        </button>
      `;
    }).join("");

    contenidoTabHtml = `
      <div class="mech-readout">
        <strong>Acoplamientos y flujo actual</strong>
        <p>${ac.explicacionViva}</p>
      </div>
      <div class="rods-list">${filasVarillas}</div>
    `;
  }

  drawerBody.innerHTML = `
    <h2 class="drawer-title">Tocar con las teclas</h2>

    <div class="live-note-banner">
      <div class="live-note-banner__top">
        <span class="live-note-banner__pitch">${ac.escrita} <small style="font-size:0.75rem;font-weight:600;color:var(--text-secondary);">(${ac.cifrado})</small></span>
        <span class="live-note-banner__concert">Concierto ${ac.concierto} · ${ac.freqHz.toFixed(1)} Hz</span>
      </div>
      <div class="live-note-chips">
        <span class="live-chip ${ac.octavaAbierta ? "live-chip--pink" : ""}">${ac.octavaTexto}</span>
        <span class="live-chip live-chip--ice">Escape: ${ac.escapeNombre} · ${ac.columnaPct}%</span>
      </div>
      <div class="audio-actions">
        <button type="button" id="btn-play-now" class="audio-btn audio-btn--primary">Escuchar nota</button>
        <button type="button" id="btn-sustain-now" class="audio-btn audio-btn--sustain ${saxAudio.isSustaining() ? "is-active" : ""}">
          ${saxAudio.isSustaining() ? "Detener soplo" : "Sostener soplo"}
        </button>
      </div>
    </div>

    <div class="panel-tabs" role="tablist" aria-label="Categorías de ejecución">
      <button type="button" class="panel-tab ${estado.tabMecanica === "manos" ? "is-active" : ""}" data-mech-tab="manos">
        Manos (21)
      </button>
      <button type="button" class="panel-tab ${estado.tabMecanica === "escala" ? "is-active" : ""}" data-mech-tab="escala">
        Escala (30)
      </button>
      <button type="button" class="panel-tab ${estado.tabMecanica === "varillas" ? "is-active" : ""}" data-mech-tab="varillas">
        Varillas (10)
      </button>
    </div>

    ${contenidoTabHtml}
  `;

  drawerBody.scrollTop = prevScroll;

  conectarControlesAudioPanel(renderizarPanelMecanica);

  drawerBody.querySelectorAll("[data-mech-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      estado.tabMecanica = btn.dataset.mechTab;
      renderizarPanelMecanica(true);
    });
  });

  const btnRelease = document.getElementById("btn-release-all");
  if (btnRelease) {
    btnRelease.addEventListener("click", () => {
      teclasTecladoActivas.clear();
      estado.ultimaTeclaAccionada = null;
      saxo3D.setPressedTouches([]);
      notificarCambioMecanico(0.9);
    });
  }

  drawerBody.querySelectorAll("[data-kbd-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      estado.modoTeclado = btn.dataset.kbdMode;
      teclasTecladoActivas.clear();
      renderizarPanelMecanica();
    });
  });

  const readoutTitle = document.getElementById("mech-readout-title");
  const readoutDesc = document.getElementById("mech-readout-desc");

  drawerBody.querySelectorAll("[data-touch-btn]").forEach((btn) => {
    const tid = btn.dataset.touchBtn;
    btn.addEventListener("mouseenter", () => {
      const tInfo = MAPA_TECLAS_ID[tid];
      if (tInfo && readoutTitle && readoutDesc) {
        readoutTitle.textContent = `${tInfo.etiqueta} · ${tInfo.dedo} [${tInfo.atajoLabel}]`;
        readoutDesc.textContent = tInfo.accionMecanica;
      }
    });

    btn.addEventListener("click", () => {
      const quedoPresionada = saxo3D.toggleTouch(tid);
      estado.ultimaTeclaAccionada = { id: tid, presionada: quedoPresionada };
      notificarCambioMecanico(0.95);
    });
  });

  drawerBody.querySelectorAll("[data-fingering-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dig = DIGITACIONES_REALES.find((d) => d.id === btn.dataset.fingeringId);
      if (!dig) return;
      teclasTecladoActivas.clear();
      estado.ultimaTeclaAccionada = null;
      saxo3D.setPressedTouches(dig.teclas);
      notificarCambioMecanico(1.05);
    });
  });

  drawerBody.querySelectorAll("[data-rod-focus]").forEach((btn) => {
    btn.addEventListener("click", () => {
      saxo3D.highlightTarget(btn.dataset.rodFocus);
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
      reproducirNotaActual(1.2);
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
        saxAudio.startSustained(saxo3D.getAcousticState().freqHz);
      }
      if (reRenderFn) reRenderFn();
    });
  }
}

/* --------------------------------------------------------------------------
   2B. PARTITURA EN MODO OSCURO, PENTAGRAMA Y TONALIDAD EN Mi♭
   -------------------------------------------------------------------------- */
function renderizarPentagramaSvg(nota, tonalidad) {
  const stepToY = (step) => 108 - step * 5.2;
  const noteY = stepToY(nota.staffStep);
  const noteX = 232;

  const lineasBase = [0, 2, 4, 6, 8]
    .map((s) => `<line class="staff-line" x1="14" y1="${stepToY(s)}" x2="326" y2="${stepToY(s)}" />`)
    .join("");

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

  const armaduraSvg = (tonalidad.armadura || [])
    .map((alt, idx) => {
      const ax = 80 + idx * 14;
      const ay = stepToY(alt.step) + 6;
      return `<text class="staff-accidental" x="${ax}" y="${ay}">${alt.tipo}</text>`;
    })
    .join("");

  const plicaAbajo = nota.staffStep >= 4;
  const stemX = plicaAbajo ? noteX - 7.5 : noteX + 7.5;
  const stemY2 = plicaAbajo ? noteY + 33 : noteY - 33;

  const alteracionNota = nota.alteracion
    ? `<text class="staff-accidental" x="${noteX - 24}" y="${noteY + 6}">${nota.alteracion}</text>`
    : "";

  return `
    <svg class="staff-svg" viewBox="0 0 340 148" role="img" aria-label="Pentagrama en clave de Sol mostrando ${nota.escrita}">
      ${lineasBase}
      <g transform="translate(0, 20)">
        <path
          class="staff-clef-path"
          d="M 44 102 C 36 105, 31 99, 34 94 C 37 90, 42 93, 40 97
             M 44 102 L 48 25 C 49 18, 56 18, 56 26 C 56 38, 34 52, 34 69
             C 34 83, 46 89, 55 83 C 62 78, 61 67, 52 65 C 44 63, 40 70, 44 76"
        />
        <circle class="staff-clef-dot" cx="37.5" cy="96.5" r="2.6" />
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

  renderizarPanelPartitura(true);
  mostrarDrawer();
  sincronizarBotones();
}

function renderizarPanelPartitura(resetScroll) {
  const prevScroll = resetScroll ? 0 : drawerBody.scrollTop;
  const nota = obtenerEstadoAcusticoUI();
  const tonalidad =
    TONALIDADES_SAXO.find((t) => t.id === estado.tonalidadId) || TONALIDADES_SAXO[0];

  const octPressed = saxo3D.getPressedTouches().includes("oct");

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

  const contenidoSubTab =
    estado.tabPartitura === "escala"
      ? `
        <div class="drawer-block" style="display:flex;flex-direction:column;gap:8px;">
          ${construirGrillaPorRegistros(nota.digitacionId, "data-score-note")}
          <button
            type="button"
            id="btn-score-octave"
            class="octave-toggle ${octPressed ? "is-open" : ""}"
          >
            <span>Pulgar de octava</span>
            <span>${nota.octavaTexto}</span>
          </button>
        </div>
      `
      : `
        <div class="drawer-block">
          <h3>Tonalidad y armadura de clave</h3>
          <div class="tonality-grid">${botonesTonalidad}</div>
          <p style="margin-top: 8px;">${tonalidad.explicacion}</p>
        </div>
      `;

  drawerBody.innerHTML = `
    <h2 class="drawer-title">Partitura y tonalidad</h2>

    <div class="staff-card">
      ${renderizarPentagramaSvg(nota, tonalidad)}
    </div>

    <div class="pitch-compare">
      <div class="pitch-box">
        <span class="pitch-box__label">Escrita (Saxo alto)</span>
        <strong class="pitch-box__value">${nota.escrita}</strong>
        <span class="pitch-box__meta">Cifrado ${nota.cifrado} · ${nota.octavaTexto}</span>
      </div>
      <div class="pitch-box">
        <span class="pitch-box__label">Concierto (real)</span>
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

    <div class="panel-tabs" style="grid-template-columns: 1fr 1fr;" role="tablist" aria-label="Secciones de partitura">
      <button type="button" class="panel-tab ${estado.tabPartitura === "escala" ? "is-active" : ""}" data-score-tab="escala">
        Escala cromática (30)
      </button>
      <button type="button" class="panel-tab ${estado.tabPartitura === "tonalidad" ? "is-active" : ""}" data-score-tab="tonalidad">
        Tonalidades (${tonalidad.escrita})
      </button>
    </div>

    ${contenidoSubTab}
  `;

  drawerBody.scrollTop = prevScroll;

  conectarControlesAudioPanel(renderizarPanelPartitura);

  drawerBody.querySelectorAll("[data-score-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      estado.tabPartitura = btn.dataset.scoreTab;
      renderizarPanelPartitura(true);
    });
  });

  drawerBody.querySelectorAll("[data-score-note]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dig = DIGITACIONES_REALES.find((item) => item.id === btn.dataset.scoreNote);
      if (!dig) return;
      teclasTecladoActivas.clear();
      estado.ultimaTeclaAccionada = null;
      saxo3D.setPressedTouches(dig.teclas);
      reproducirNotaActual(1.05);
      renderizarPanelPartitura();
      actualizarSatelitesFlujo();
    });
  });

  const btnScoreOct = document.getElementById("btn-score-octave");
  if (btnScoreOct) {
    btnScoreOct.addEventListener("click", () => {
      const quedoPresionada = saxo3D.toggleTouch("oct");
      estado.ultimaTeclaAccionada = { id: "oct", presionada: quedoPresionada };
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

  const ac = obtenerEstadoAcusticoUI();
  estado.waveFreq = Math.max(0.78, Math.min(3.6, ac.freqHz / 165));

  satBadge.textContent = ac.openOctNeck
    ? "Octava tudel"
    : ac.openOctBody
      ? "Octava cuerpo"
      : "Flujo de aire";

  satTitle.textContent = `${ac.escrita} → ${ac.concierto}`;
  satDesc.textContent = ac.explicacionViva;

  satPct.textContent = `${ac.columnaPct}% del tubo`;
  satBar.style.width = `${ac.columnaPct}%`;
  satHole.textContent = `Escape: ${ac.escapeNombre}`;

  satRegister.textContent = ac.octavaAbierta ? "Octava (+8ª)" : "Fundamental";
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
   4. EVENTOS DE INTERFAZ Y EJECUCIÓN REAL CON TECLADO DE DOS MANOS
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
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
  if (tag === "input" || tag === "textarea" || tag === "select") return;

  if (e.key === "Escape" && estado.panelAbierto) {
    cerrarPanel();
    return;
  }
  if (e.key === "+" || e.key === "=") {
    saxo3D.zoomBy(-1.6);
    return;
  }
  if (e.key === "-") {
    saxo3D.zoomBy(1.6);
    return;
  }

  const teclaSaxo = MAPA_ATAJOS_CODIGO[e.code];
  if (!teclaSaxo) return;

  e.preventDefault();
  if (e.repeat) return;

  if (estado.modoTeclado === "fijar") {
    const quedoPresionada = saxo3D.toggleTouch(teclaSaxo.id);
    estado.ultimaTeclaAccionada = { id: teclaSaxo.id, presionada: quedoPresionada };
    notificarCambioMecanico(0.95);
  } else {
    teclasTecladoActivas.add(teclaSaxo.id);
    estado.ultimaTeclaAccionada = { id: teclaSaxo.id, presionada: true };
    saxo3D.setPressedTouches(teclasTecladoActivas);
    notificarCambioMecanico(1.1);
  }
});

document.addEventListener("keyup", (e) => {
  if (estado.modoTeclado !== "vivo") return;
  const teclaSaxo = MAPA_ATAJOS_CODIGO[e.code];
  if (!teclaSaxo || !teclasTecladoActivas.has(teclaSaxo.id)) return;

  teclasTecladoActivas.delete(teclaSaxo.id);
  estado.ultimaTeclaAccionada = { id: teclaSaxo.id, presionada: false };
  saxo3D.setPressedTouches(teclasTecladoActivas);

  if (teclasTecladoActivas.size > 0) {
    reproducirNotaActual(0.95);
  } else if (!saxAudio.isSustaining()) {
    reproducirNotaActual(0.65);
  }

  actualizarSatelitesFlujo();
  if (estado.panelAbierto === "mecanica") {
    renderizarPanelMecanica();
  } else if (estado.panelAbierto === "partitura") {
    renderizarPanelPartitura();
  }
});

window.addEventListener("blur", () => {
  if (teclasTecladoActivas.size > 0) {
    teclasTecladoActivas.clear();
  }
  ocultarTooltipTecla();
});

crearBotonesLaterales();
actualizarVisibilidadFlujo();
actualizarBotonSonido();
animarOndaSatelite();

console.log("Saxofón Alto · Liquid Glass gris hierro oscuro y motor 2K suave cargado.");
