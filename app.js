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
  panelAbierto: null,   // null | "parte" | "fisonomia" | "mecanica"
  parteActiva: null,
  flujoActivo: false,
  notaActivaId: "sol",
  ultimaLlaveTocada: null,
  waveFreq: 1.8
};

const saxo3D = new Saxo3D(canvasHost, {
  onPartClick: (partId) => {
    abrirParte(partId);
  },
  onKeyClick: (keyId) => {
    const quedoCerrada = saxo3D.toggleKey(keyId);
    estado.notaActivaId = null;
    estado.ultimaLlaveTocada = { id: keyId, cerrada: quedoCerrada };

    if (!estado.flujoActivo) {
      estado.flujoActivo = true;
      saxo3D.setAirflow(true);
      actualizarVisibilidadFlujo();
    }

    actualizarSatelitesFlujo();
    if (estado.panelAbierto === "mecanica") {
      renderizarPanelMecanica();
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

  const listaPiezas = parte.piezasClave.map((p) => `<li>${p}</li>`).join("");

  drawerBody.innerHTML = `
    <h2 class="drawer-title">${parte.nombre}</h2>
    <p class="drawer-subtitle">${parte.subtitulo}</p>
    <div class="drawer-rule"></div>

    <div class="drawer-block">
      <h3>Anatomía y comportamiento</h3>
      <p>${parte.resumen}</p>
    </div>

    <div class="drawer-block drawer-block--yellow">
      <h3>Flujo del aire en esta zona</h3>
      <p>${parte.flujoAire}</p>
    </div>

    <div class="drawer-block">
      <h3>Piezas clave</h3>
      <ul class="drawer-list">${listaPiezas}</ul>
    </div>
  `;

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
        <p>${card.texto}</p>
      </div>
    `
    )
    .join("");

  drawerBody.innerHTML = `
    <h2 class="drawer-title">${FISONOMIA_GENERAL.titulo}</h2>
    <p class="drawer-subtitle">${FISONOMIA_GENERAL.subtitulo}</p>
    <div class="drawer-rule"></div>
    <p class="drawer-subtitle" style="color: #0a0a0c; font-weight: 600;">
      ${FISONOMIA_GENERAL.intro}
    </p>
    ${tarjetasHtml}
  `;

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
      <h3>Probar notas (digitación real)</h3>
      <div class="notes-grid">${botonesNotas}</div>
      <button
        type="button"
        id="btn-octave-switch"
        class="octave-toggle ${octavaAbierta ? "is-open" : ""}"
      >
        <span>Llave de octava (+8ª en el tudel)</span>
        <span>${octavaAbierta ? "Abierta · +8ª" : "Cerrada"}</span>
      </button>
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
      renderizarPanelMecanica();
      actualizarSatelitesFlujo();
    });
  });

  const btnOct = document.getElementById("btn-octave-switch");
  if (btnOct) {
    btnOct.addEventListener("click", () => {
      const quedoCerrada = saxo3D.toggleKey("octava");
      estado.ultimaLlaveTocada = { id: "octava", cerrada: quedoCerrada };
      renderizarPanelMecanica();
      actualizarSatelitesFlujo();
    });
  }

  drawerBody.querySelectorAll("[data-toggle-key]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.toggleKey;
      const quedoCerrada = saxo3D.toggleKey(id);
      estado.notaActivaId = null;
      estado.ultimaLlaveTocada = { id, cerrada: quedoCerrada };
      renderizarPanelMecanica();
      actualizarSatelitesFlujo();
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
btnCloseDrawer.addEventListener("click", cerrarPanel);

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
animarOndaSatelite();

console.log("Saxofón Alto · Atlas Interactivo cargado correctamente.");
