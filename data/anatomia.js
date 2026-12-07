/* ==========================================================================
   BASE ANATÓMICA, CINEMÁTICA Y ACÚSTICA REAL DEL SAXOFÓN ALTO (data/anatomia.js)
   Modela con fidelidad física:
   - Las 4 grandes regiones del instrumento (PARTES_SAXO)
   - Las 21 teclas reales que accionan ambas manos (TECLAS_EJECUCION)
   - Los acoplamientos mecánicos reales de varillas, puentes y balancín doble
     de octava (resolverAcusticaSaxo)
   - El registro cromático completo desde Si♭3 grave hasta Fa6 agudo en Mi♭
     (DIGITACIONES_REALES) y tonalidades en Clave de Sol (TONALIDADES_SAXO)
   ========================================================================== */

const PARTES_SAXO = [
  {
    id: "boquilla",
    numero: "01",
    etiquetaCorta: "Boquilla",
    orden: "Zona 01 · Generador de vibración",
    nombre: "Boquilla, caña y abrazadera",
    subtitulo: "Donde el soplo humano se transforma en presión acústica",
    resumen:
      "La boquilla de ebonita torneada sostiene una caña simple de madera sujeta por la abrazadera dorada de dos tornillos. Aunque el instrumento es de latón, esta lengüeta vibrante lo define dentro de la familia de viento-madera.",
    flujoAire:
      "El aire ingresa por la abertura entre la punta rebajada de la caña y los rieles de la boquilla. La caña oscila cientos de veces por segundo inyectando ondas de presión al tubo cónico.",
    piezasClave: [
      "Cámara, tabla y rieles de la boquilla con compensador superior de mordida",
      "Caña simple Arundo donax con corte en U y punta fina vibrante",
      "Abrazadera metálica dorada de doble banda con tornillos moleteados"
    ],
    cameraFocus: { targetY: 4.62, targetX: -1.18, yaw: 0.14, pitch: 0.06, dist: 4.1 }
  },
  {
    id: "tudel",
    numero: "02",
    etiquetaCorta: "Tudel",
    orden: "Zona 02 · Afinación y octava superior",
    nombre: "Tudel, corcho y arco de octava",
    subtitulo: "Curva cónica de afinación y segunda chimenea del sistema automático de octava",
    resumen:
      "El tudel conecta sin escalones la boquilla con el cuerpo mediante el collar receptor y su refuerzo inferior. Su corcho natural permite deslizar la boquilla para afinar, mientras el anillo plateado gobierna la chimenea de octava superior.",
    flujoAire:
      "El sistema real de octava es doble y automático: con la tecla de octava presionada, esta chimenea del tudel solo se abre desde La5 hacia arriba (cuando se suelta la tecla Sol de la mano izquierda).",
    piezasClave: [
      "Corcho natural celular de sellado y regulación de afinación",
      "Puente inferior de refuerzo soldado bajo la curva del tudel",
      "Anillo y brazo curvo plateado con zapatilla de octava superior"
    ],
    cameraFocus: { targetY: 4.04, targetX: -0.45, yaw: 0.16, pitch: 0.1, dist: 4.5 }
  },
  {
    id: "cuerpo",
    numero: "03",
    etiquetaCorta: "Cuerpo",
    orden: "Zona 03 · Mecanismo de varillas y teclas",
    nombre: "Cuerpo, costillas, varillas y teclas",
    subtitulo: "Tubo cónico con las 21 teclas ergonómicas, ejes acoplados y zapatillas de cuero",
    resumen:
      "Sobre costillas longitudinales de latón se montan los postes y las varillas plateadas. Algunas teclas cierran cazoletas abiertas en reposo (nácares 1 a 6) y otras abren chimeneas cerradas por resortes de acero pavonado (palma, laterales, Sol♯ y Mi♭).",
    flujoAire:
      "La onda acústica viaja desde el tudel y escapa por la primera chimenea abierta que encuentra. Los puentes mecánicos permiten digitaciones cruzadas reales como Do central (solo tecla 2) o Fa♯ (1+2+3 con tecla 5).",
    piezasClave: [
      "Teclas frontales con nácar cóncavo: mano izquierda (Si, Bis, La, Sol) y derecha (Fa, Mi, Re)",
      "Llaves de palma (Re, Mi♭, Fa agudos), llaves laterales (Si♭, Do, Mi) y chimenea de octava del cuerpo",
      "Mesa de meñique izquierdo (Sol♯, Do♯, Si, Si♭) y doble espátula de meñique derecho (Mi♭, Do) con rodillos"
    ],
    cameraFocus: { targetY: 0.42, targetX: 0.12, yaw: 0.18, pitch: 0.03, dist: 6.4 }
  },
  {
    id: "campana",
    numero: "04",
    etiquetaCorta: "Campana",
    orden: "Zona 04 · Codo, graves y grabado",
    nombre: "Codo, llaves graves y campana grabada",
    subtitulo: "Curva inferior en U, protectores plateados calados y campana con grabado floral",
    resumen:
      "El codo desmontable mediante abrazadera anular aloja las grandes chimeneas de Do, Do♯ y Mi♭, continuando hacia la campana grabada a buril donde cierran las cazoletas mayores de Si y Si♭ grave bajo protectores plateados biselados.",
    flujoAire:
      "Al presionar Si♭ grave en la mesa del meñique izquierdo, su brazo arrastra automáticamente la llave de Si grave y sella todas las chimeneas hasta obligar al aire a salir por la boca de la campana.",
    piezasClave: [
      "Codo en U con chimeneas de gran diámetro para Do, Do♯ y Mi♭ grave",
      "Protectores plateados estampados y calados con topes de fieltro regulables",
      "Campana acampanada con grabado floral tallado a mano y aro de unión al cuerpo"
    ],
    cameraFocus: { targetY: -2.38, targetX: 0.95, yaw: 0.24, pitch: -0.04, dist: 6.1 }
  }
];

/* ==========================================================================
   LAS 21 TECLAS REALES INTERACTUABLES DEL SAXOFÓN ALTO (como se toca en la vida real)
   - mano: "izq" | "der"
   - grupo: agrupación ergonómica para el controlador manual
   - atajo: tecla física del teclado en PC para combinar dedos en vivo
   - reposo: estado de su cazoleta principal cuando NO se presiona la tecla
   ========================================================================== */
const TECLAS_EJECUCION = [
  // --- MANO IZQUIERDA ---
  {
    id: "oct",
    etiqueta: "Octava",
    corto: "8ª",
    dedo: "Pulgar izquierdo",
    mano: "izq",
    grupo: "pulgar_izq",
    atajo: "Space",
    atajoLabel: "Espacio",
    reposo: "cerrada",
    accionMecanica:
      "Empuja la varilla trasera de octava: el balancín automático abre la chimenea de octava del cuerpo (con Sol presionado) o la del tudel (con Sol suelto)."
  },
  {
    id: "frontF",
    etiqueta: "Fa frontal",
    corto: "Fa fr.",
    dedo: "Índice izquierdo (arriba)",
    mano: "izq",
    grupo: "frontal_izq",
    atajo: "Digit1",
    atajoLabel: "1",
    reposo: "cerrada",
    accionMecanica:
      "Balancín superior sobre la tecla 1 que abre la ventilación auxiliar aguda para facilitar Mi6 y Fa6."
  },
  {
    id: "k1",
    etiqueta: "1 · Si",
    corto: "1 · Si",
    dedo: "Índice izquierdo",
    mano: "izq",
    grupo: "frontal_izq",
    atajo: "KeyQ",
    atajoLabel: "Q",
    reposo: "abierta",
    accionMecanica:
      "Gira el manguito superior del eje frontal y baja la cazoleta de Si sobre la primera chimenea principal."
  },
  {
    id: "bis",
    etiqueta: "Bis Si♭",
    corto: "Bis",
    dedo: "Índice izquierdo (entre 1 y 2)",
    mano: "izq",
    grupo: "frontal_izq",
    atajo: "Digit2",
    atajoLabel: "2",
    reposo: "abierta",
    accionMecanica:
      "Nácar pequeño intermedio: al pisarlo con el índice cierra simultáneamente Si y el puente de Si♭."
  },
  {
    id: "k2",
    etiqueta: "2 · La / Do",
    corto: "2 · La",
    dedo: "Medio izquierdo",
    mano: "izq",
    grupo: "frontal_izq",
    atajo: "KeyW",
    atajoLabel: "W",
    reposo: "abierta",
    accionMecanica:
      "Gira su tubo en el eje superior cerrando la cazoleta de La y, mediante brazo puente, la cazoleta auxiliar de Do (por eso 2 sola produce Do5)."
  },
  {
    id: "k3",
    etiqueta: "3 · Sol",
    corto: "3 · Sol",
    dedo: "Anular izquierdo",
    mano: "izq",
    grupo: "frontal_izq",
    atajo: "KeyE",
    atajoLabel: "E",
    reposo: "abierta",
    accionMecanica:
      "Cierra la cazoleta de Sol y bascula el yugo del sistema automático de octava hacia la chimenea del cuerpo."
  },
  {
    id: "palmD",
    etiqueta: "Palma Re",
    corto: "P · Re",
    dedo: "Palma izquierda (interna)",
    mano: "izq",
    grupo: "palma_izq",
    atajo: "KeyR",
    atajoLabel: "R",
    reposo: "cerrada",
    accionMecanica:
      "Vence el resorte de aguja, rota su varilla lateral larga y levanta la cazoleta aguda de Re6."
  },
  {
    id: "palmEb",
    etiqueta: "Palma Mi♭",
    corto: "P · Mi♭",
    dedo: "Palma izquierda (central)",
    mano: "izq",
    grupo: "palma_izq",
    atajo: "KeyT",
    atajoLabel: "T",
    reposo: "cerrada",
    accionMecanica:
      "Rota la segunda varilla de palma y abre la chimenea superior de Mi♭6."
  },
  {
    id: "palmF",
    etiqueta: "Palma Fa",
    corto: "P · Fa",
    dedo: "Palma izquierda (externa)",
    mano: "izq",
    grupo: "palma_izq",
    atajo: "KeyY",
    atajoLabel: "Y",
    reposo: "cerrada",
    accionMecanica:
      "Rota la tercera varilla de palma y abre la chimenea más alta del cuerpo para Fa6."
  },
  {
    id: "gSharp",
    etiqueta: "Sol♯",
    corto: "Sol♯",
    dedo: "Meñique izquierdo (arriba)",
    mano: "izq",
    grupo: "menique_izq",
    atajo: "KeyA",
    atajoLabel: "A",
    reposo: "cerrada",
    accionMecanica:
      "Espátula superior de la mesa: rota el eje de Sol♯ y levanta su zapatilla lateral (salvo que la mano derecha la retenga por puente articulado)."
  },
  {
    id: "lowCsharp",
    etiqueta: "Do♯ grave",
    corto: "Do♯",
    dedo: "Meñique izquierdo (interna)",
    mano: "izq",
    grupo: "menique_izq",
    atajo: "KeyS",
    atajoLabel: "S",
    reposo: "cerrada",
    accionMecanica:
      "Acciona una varilla larga que baja hasta el codo para abrir la cazoleta de Do♯4 grave."
  },
  {
    id: "lowB",
    etiqueta: "Si grave",
    corto: "Si gr.",
    dedo: "Meñique izquierdo (central)",
    mano: "izq",
    grupo: "menique_izq",
    atajo: "KeyD",
    atajoLabel: "D",
    reposo: "abierta",
    accionMecanica:
      "Transmite giro por la varilla larga de campana cerrando la gran cazoleta de Si3 grave y reteniendo cerrado el puente de Do♯."
  },
  {
    id: "lowBb",
    etiqueta: "Si♭ grave",
    corto: "Si♭ gr.",
    dedo: "Meñique izquierdo (inferior)",
    mano: "izq",
    grupo: "menique_izq",
    atajo: "KeyF",
    atajoLabel: "F",
    reposo: "abierta",
    accionMecanica:
      "Cierra la cazoleta mayor de la campana y arrastra mecánicamente la espátula de Si grave para sellar el 100% del instrumento."
  },

  // --- MANO DERECHA ---
  {
    id: "k4",
    etiqueta: "4 · Fa",
    corto: "4 · Fa",
    dedo: "Índice derecho",
    mano: "der",
    grupo: "frontal_der",
    atajo: "KeyJ",
    atajoLabel: "J",
    reposo: "abierta",
    accionMecanica:
      "Gira el eje inferior cerrando la cazoleta de Fa, baja la auxiliar de Fa♯ y activa el puente que asegura el cierre de Sol♯."
  },
  {
    id: "k5",
    etiqueta: "5 · Mi / Fa♯",
    corto: "5 · Mi",
    dedo: "Medio derecho",
    mano: "der",
    grupo: "frontal_der",
    atajo: "KeyK",
    atajoLabel: "K",
    reposo: "abierta",
    accionMecanica:
      "Cierra la cazoleta de Mi y acciona el puente de Fa♯ (por eso 1+2+3 con solo la tecla 5 produce Fa♯)."
  },
  {
    id: "k6",
    etiqueta: "6 · Re",
    corto: "6 · Re",
    dedo: "Anular derecho",
    mano: "der",
    grupo: "frontal_der",
    atajo: "KeyL",
    atajoLabel: "L",
    reposo: "abierta",
    accionMecanica:
      "Cierra la sexta cazoleta frontal (Re), sellando toda la columna recta del cuerpo principal."
  },
  {
    id: "sideBb",
    etiqueta: "Lateral Si♭",
    corto: "Lat Si♭",
    dedo: "Costado índice derecho (baja)",
    mano: "der",
    grupo: "lateral_der",
    atajo: "KeyU",
    atajoLabel: "U",
    reposo: "cerrada",
    accionMecanica:
      "Palanca lateral inferior (Ta): rota su eje corto y abre la chimenea lateral de Si♭ al combinarla con 1+2."
  },
  {
    id: "sideC",
    etiqueta: "Lateral Do",
    corto: "Lat Do",
    dedo: "Costado índice derecho (media)",
    mano: "der",
    grupo: "lateral_der",
    atajo: "KeyI",
    atajoLabel: "I",
    reposo: "cerrada",
    accionMecanica:
      "Palanca lateral central (Tc): abre la chimenea lateral de Do para trinos y pasajes limpios desde Si (tecla 1)."
  },
  {
    id: "sideE",
    etiqueta: "Lateral Mi ag.",
    corto: "Lat Mi",
    dedo: "Costado índice derecho (alta)",
    mano: "der",
    grupo: "lateral_der",
    atajo: "KeyO",
    atajoLabel: "O",
    reposo: "cerrada",
    accionMecanica:
      "Palanca lateral superior (C3): sumada a Palma Re y Palma Mi♭ abre el registro de Mi6 agudo."
  },
  {
    id: "lowEb",
    etiqueta: "Mi♭ / Re♯",
    corto: "Mi♭",
    dedo: "Meñique derecho (rodillo sup.)",
    mano: "der",
    grupo: "menique_der",
    atajo: "Semicolon",
    atajoLabel: "Ñ / ;",
    reposo: "cerrada",
    accionMecanica:
      "Media luna superior con rodillo negro: invierte el giro de su varilla y levanta la gran cazoleta de Mi♭ en la base del cuerpo."
  },
  {
    id: "lowC",
    etiqueta: "Do grave",
    corto: "Do gr.",
    dedo: "Meñique derecho (rodillo inf.)",
    mano: "der",
    grupo: "menique_der",
    atajo: "Period",
    atajoLabel: ".",
    reposo: "abierta",
    accionMecanica:
      "Media luna inferior con rodillo negro: gira la varilla larga derecha y cierra la gran cazoleta de Do4 grave en la entrada del codo."
  }
];

/* ==========================================================================
   TABLA DE NOTAS CROMÁTICAS Y PENTAGRAMA EN Mi♭ (MIDI escrito 58 = Si♭3 a 89 = Fa6)
   staffStep: 0 = Mi4 (1ª línea Clave de Sol).
   ========================================================================== */
const NOTAS_MIDI_ESCRITAS = {
  58: { escrita: "Si♭3", cifrado: "B♭3", staffStep: -3, alteracion: "♭" },
  59: { escrita: "Si3",  cifrado: "B3",  staffStep: -3, alteracion: ""  },
  60: { escrita: "Do4",  cifrado: "C4",  staffStep: -2, alteracion: ""  },
  61: { escrita: "Do♯4", cifrado: "C♯4", staffStep: -2, alteracion: "♯" },
  62: { escrita: "Re4",  cifrado: "D4",  staffStep: -1, alteracion: ""  },
  63: { escrita: "Mi♭4", cifrado: "E♭4", staffStep: 0,  alteracion: "♭" },
  64: { escrita: "Mi4",  cifrado: "E4",  staffStep: 0,  alteracion: ""  },
  65: { escrita: "Fa4",  cifrado: "F4",  staffStep: 1,  alteracion: ""  },
  66: { escrita: "Fa♯4", cifrado: "F♯4", staffStep: 1,  alteracion: "♯" },
  67: { escrita: "Sol4", cifrado: "G4",  staffStep: 2,  alteracion: ""  },
  68: { escrita: "Sol♯4",cifrado: "G♯4", staffStep: 2,  alteracion: "♯" },
  69: { escrita: "La4",  cifrado: "A4",  staffStep: 3,  alteracion: ""  },
  70: { escrita: "Si♭4", cifrado: "B♭4", staffStep: 4,  alteracion: "♭" },
  71: { escrita: "Si4",  cifrado: "B4",  staffStep: 4,  alteracion: ""  },
  72: { escrita: "Do5",  cifrado: "C5",  staffStep: 5,  alteracion: ""  },
  73: { escrita: "Do♯5", cifrado: "C♯5", staffStep: 5,  alteracion: "♯" },
  74: { escrita: "Re5",  cifrado: "D5",  staffStep: 6,  alteracion: ""  },
  75: { escrita: "Mi♭5", cifrado: "E♭5", staffStep: 7,  alteracion: "♭" },
  76: { escrita: "Mi5",  cifrado: "E5",  staffStep: 7,  alteracion: ""  },
  77: { escrita: "Fa5",  cifrado: "F5",  staffStep: 8,  alteracion: ""  },
  78: { escrita: "Fa♯5", cifrado: "F♯5", staffStep: 8,  alteracion: "♯" },
  79: { escrita: "Sol5", cifrado: "G5",  staffStep: 9,  alteracion: ""  },
  80: { escrita: "Sol♯5",cifrado: "G♯5", staffStep: 9,  alteracion: "♯" },
  81: { escrita: "La5",  cifrado: "A5",  staffStep: 10, alteracion: ""  },
  82: { escrita: "Si♭5", cifrado: "B♭5", staffStep: 11, alteracion: "♭" },
  83: { escrita: "Si5",  cifrado: "B5",  staffStep: 11, alteracion: ""  },
  84: { escrita: "Do6",  cifrado: "C6",  staffStep: 12, alteracion: ""  },
  85: { escrita: "Do♯6", cifrado: "C♯6", staffStep: 12, alteracion: "♯" },
  86: { escrita: "Re6",  cifrado: "D6",  staffStep: 13, alteracion: ""  },
  87: { escrita: "Mi♭6", cifrado: "E♭6", staffStep: 14, alteracion: "♭" },
  88: { escrita: "Mi6",  cifrado: "E6",  staffStep: 14, alteracion: ""  },
  89: { escrita: "Fa6",  cifrado: "F6",  staffStep: 15, alteracion: ""  }
};

const NOMBRES_CONCIERTO = [
  ["Do", "C"],
  ["Re♭", "D♭"],
  ["Re", "D"],
  ["Mi♭", "E♭"],
  ["Mi", "E"],
  ["Fa", "F"],
  ["Sol♭", "G♭"],
  ["Sol", "G"],
  ["La♭", "A♭"],
  ["La", "A"],
  ["Si♭", "B♭"],
  ["Si", "B"]
];

function calcularDatosMidi(writtenMidi) {
  const infoEscrita = NOTAS_MIDI_ESCRITAS[writtenMidi] || NOTAS_MIDI_ESCRITAS[67];
  // El saxofón alto en Mi♭ suena exactamente 9 semitonos (6ª mayor) más grave que lo escrito
  const concertMidi = writtenMidi - 9;
  const freqHz = 440 * Math.pow(2, (concertMidi - 69) / 12);
  const pc = ((concertMidi % 12) + 12) % 12;
  const oct = Math.floor(concertMidi / 12) - 1;
  const par = NOMBRES_CONCIERTO[pc];
  return {
    writtenMidi,
    concertMidi,
    escrita: infoEscrita.escrita,
    cifrado: infoEscrita.cifrado,
    concierto: `${par[0]}${oct}`,
    cifradoConcierto: `${par[1]}${oct}`,
    freqHz,
    staffStep: infoEscrita.staffStep,
    alteracion: infoEscrita.alteracion
  };
}

/* ==========================================================================
   DIGITACIONES REALES DE REFERENCIA (para botones rápidos y partitura)
   Cada preset define exactamente qué teclas reales pisan los dedos.
   ========================================================================== */
const DIGITACIONES_REALES = [
  { id: "sib3",  etiqueta: "Si♭3", midi: 58, teclas: ["k1", "k2", "k3", "k4", "k5", "k6", "lowC", "lowBb"] },
  { id: "si3",   etiqueta: "Si3",  midi: 59, teclas: ["k1", "k2", "k3", "k4", "k5", "k6", "lowC", "lowB"] },
  { id: "do4",   etiqueta: "Do4",  midi: 60, teclas: ["k1", "k2", "k3", "k4", "k5", "k6", "lowC"] },
  { id: "dos4",  etiqueta: "Do♯4", midi: 61, teclas: ["k1", "k2", "k3", "k4", "k5", "k6", "lowC", "lowCsharp"] },
  { id: "re4",   etiqueta: "Re4",  midi: 62, teclas: ["k1", "k2", "k3", "k4", "k5", "k6"] },
  { id: "mib4",  etiqueta: "Mi♭4", midi: 63, teclas: ["k1", "k2", "k3", "k4", "k5", "k6", "lowEb"] },
  { id: "mi4",   etiqueta: "Mi4",  midi: 64, teclas: ["k1", "k2", "k3", "k4", "k5"] },
  { id: "fa4",   etiqueta: "Fa4",  midi: 65, teclas: ["k1", "k2", "k3", "k4"] },
  { id: "fas4",  etiqueta: "Fa♯4", midi: 66, teclas: ["k1", "k2", "k3", "k5"] },
  { id: "sol4",  etiqueta: "Sol4", midi: 67, teclas: ["k1", "k2", "k3"] },
  { id: "sols4", etiqueta: "Sol♯4",midi: 68, teclas: ["k1", "k2", "k3", "gSharp"] },
  { id: "la4",   etiqueta: "La4",  midi: 69, teclas: ["k1", "k2"] },
  { id: "sib4",  etiqueta: "Si♭4", midi: 70, teclas: ["k1", "bis"] },
  { id: "si4",   etiqueta: "Si4",  midi: 71, teclas: ["k1"] },
  { id: "do5",   etiqueta: "Do5",  midi: 72, teclas: ["k2"] },
  { id: "dos5",  etiqueta: "Do♯5", midi: 73, teclas: [] },
  { id: "re5",   etiqueta: "Re5",  midi: 74, teclas: ["oct", "k1", "k2", "k3", "k4", "k5", "k6"] },
  { id: "mi5",   etiqueta: "Mi5",  midi: 76, teclas: ["oct", "k1", "k2", "k3", "k4", "k5"] },
  { id: "fa5",   etiqueta: "Fa5",  midi: 77, teclas: ["oct", "k1", "k2", "k3", "k4"] },
  { id: "fas5",  etiqueta: "Fa♯5", midi: 78, teclas: ["oct", "k1", "k2", "k3", "k5"] },
  { id: "sol5",  etiqueta: "Sol5", midi: 79, teclas: ["oct", "k1", "k2", "k3"] },
  { id: "la5",   etiqueta: "La5",  midi: 81, teclas: ["oct", "k1", "k2"] },
  { id: "sib5",  etiqueta: "Si♭5", midi: 82, teclas: ["oct", "k1", "bis"] },
  { id: "si5",   etiqueta: "Si5",  midi: 83, teclas: ["oct", "k1"] },
  { id: "do6",   etiqueta: "Do6",  midi: 84, teclas: ["oct", "k2"] },
  { id: "dos6",  etiqueta: "Do♯6", midi: 85, teclas: ["oct"] },
  { id: "re6",   etiqueta: "Re6",  midi: 86, teclas: ["oct", "palmD"] },
  { id: "mib6",  etiqueta: "Mi♭6", midi: 87, teclas: ["oct", "palmD", "palmEb"] },
  { id: "mi6",   etiqueta: "Mi6",  midi: 88, teclas: ["oct", "palmD", "palmEb", "sideE"] },
  { id: "fa6",   etiqueta: "Fa6",  midi: 89, teclas: ["oct", "palmD", "palmEb", "sideE", "palmF"] }
];

// Alias compatible para vistas compactas de escala diatónica básica
const NOTAS_LAB = [
  { id: "dos5", etiqueta: "Do♯", teclas: [] },
  { id: "do5",  etiqueta: "Do",  teclas: ["k2"] },
  { id: "si4",  etiqueta: "Si",  teclas: ["k1"] },
  { id: "sib4", etiqueta: "Si♭", teclas: ["k1", "bis"] },
  { id: "la4",  etiqueta: "La",  teclas: ["k1", "k2"] },
  { id: "sol4", etiqueta: "Sol", teclas: ["k1", "k2", "k3"] },
  { id: "fas4", etiqueta: "Fa♯", teclas: ["k1", "k2", "k3", "k5"] },
  { id: "fa4",  etiqueta: "Fa",  teclas: ["k1", "k2", "k3", "k4"] },
  { id: "mi4",  etiqueta: "Mi",  teclas: ["k1", "k2", "k3", "k4", "k5"] },
  { id: "re4",  etiqueta: "Re",  teclas: ["k1", "k2", "k3", "k4", "k5", "k6"] },
  { id: "do4",  etiqueta: "Do4", teclas: ["k1", "k2", "k3", "k4", "k5", "k6", "lowC"] },
  { id: "sib3", etiqueta: "Si♭3",teclas: ["k1", "k2", "k3", "k4", "k5", "k6", "lowC", "lowBb"] }
];

/* ==========================================================================
   MOTOR CINEMÁTICO Y ACÚSTICO EN TIEMPO REAL: resolverAcusticaSaxo(pressedSet)
   Recibe un Set (o Array) con los IDs de las teclas presionadas por las manos
   y devuelve:
   - cupsClosed: estado físico exacto (true = cerrada, false = abierta) de las
     17 cazoletas y las 2 chimeneas de octava tras aplicar todos los puentes!
   - rodsActive: qué ejes/varillas están rotando bajo tensión de los dedos
   - escapeCupId: primera chimenea abierta por donde escapa la corriente de aire
   - columnaPct, nota musical exacta (escrita, concierto, Hz, pentagrama) y
     explicación mecánica detallada.
   ========================================================================== */
function resolverAcusticaSaxo(pressedInput) {
  const p = pressedInput instanceof Set ? pressedInput : new Set(pressedInput || []);
  const has = (id) => p.has(id);

  // 1. ACOPLAMIENTOS MECÁNICOS REALES ENTRE TECLAS, VARILLAS Y CAZOLETAS:
  // - Al pisar Bis con el índice izquierdo, se cierra tanto Bis como la tecla 1 (Si)
  const closeB = has("k1") || has("bis") || has("frontF");
  // - La cazoleta auxiliar de Do/Si♭ entre 1 y 2 baja cuando se pisa k2, bis o frontF
  const closeAuxC = has("k2") || has("bis");
  const closeA = has("k2");
  const closeG = has("k3");

  // - Puente articulado real de Sol♯ (G#): si k4, k5 o k6 bajan en mano derecha,
  //   su lengüeta puente retiene cerrada la cazoleta de Sol♯ aunque el meñique pise gSharp
  const rightStackDown = has("k4") || has("k5") || has("k6");
  const openGsharp = has("gSharp") && !rightStackDown;

  // - Mano derecha y puente de Fa♯: k4 cierra Fa; k5 cierra Mi y también baja el puente de Fa♯
  const closeF = has("k4");
  const closeAuxFsharp = has("k4") || has("k5");
  const closeE = has("k5");
  const closeD = has("k6");

  // - Registro grave y acoplamiento automático Si♭ -> Si -> retención de Do♯:
  const effectiveLowB = has("lowB") || has("lowBb");
  const effectiveLowBb = has("lowBb");
  const openLowCsharp = has("lowCsharp") && !effectiveLowB;
  const openLowEb = has("lowEb");
  const closeLowC = has("lowC");

  // - Llaves normalmente cerradas (palma y laterales): se ABREN al presionar
  const openPalmF = has("palmF");
  const openPalmEb = has("palmEb");
  const openPalmD = has("palmD");
  const openFrontF = has("frontF");
  const openSideE = has("sideE");
  const openSideC = has("sideC");
  const openSideBb = has("sideBb");

  // - Doble mecanismo automático de octava (balancín real cuerpo vs tudel):
  //   Con tecla octava presionada: si Sol (k3) está cerrada abre octava del cuerpo;
  //   si Sol está abierta (o se abren llaves de palma) abre octava del tudel!
  const octPressed = has("oct");
  const palmAny = openPalmD || openPalmEb || openPalmF || openFrontF;
  const openOctNeck = octPressed && (!closeG || palmAny);
  const openOctBody = octPressed && closeG && !palmAny;

  const cupsClosed = {
    vent_oct_neck: !openOctNeck,
    vent_oct_body: !openOctBody,
    cup_palm_F: !openPalmF,
    cup_palm_Eb: !openPalmEb,
    cup_palm_D: !openPalmD,
    cup_side_E: !openSideE,
    cup_B: !closeB ? false : true,
    cup_side_C: !openSideC,
    cup_C_aux: !closeAuxC ? false : true,
    cup_A: !closeA ? false : true,
    cup_side_Bb: !openSideBb,
    cup_G: !closeG ? false : true,
    cup_Gsharp: !openGsharp,
    cup_F: !closeF ? false : true,
    cup_Fsharp_aux: !closeAuxFsharp ? false : true,
    cup_E: !closeE ? false : true,
    cup_D: !closeD ? false : true,
    cup_low_Eb: !openLowEb,
    cup_low_C: !closeLowC ? false : true,
    cup_low_Csharp: !openLowCsharp,
    cup_low_B: !effectiveLowB ? false : true,
    cup_low_Bb: !effectiveLowBb ? false : true
  };

  // 2. RESOLUCIÓN ACÚSTICA REAL DE NOTA (MIDI escrito) Y PRIMER HUECO DE ESCAPE
  let baseMidi = 73; // Do♯5 (todo abierto)
  let escapeCupId = "cup_B";
  let columnaPct = 20;

  if (openPalmD || openPalmEb || openPalmF) {
    // Registro sobreagudo de llaves de palma (Re6 .. Fa6)
    if (openPalmF && openPalmEb && openPalmD) {
      baseMidi = 89; // Fa6
      escapeCupId = "cup_palm_F";
      columnaPct = 11;
    } else if (openSideE && openPalmEb && openPalmD) {
      baseMidi = 88; // Mi6
      escapeCupId = "cup_side_E";
      columnaPct = 13;
    } else if (openPalmEb && openPalmD) {
      baseMidi = 87; // Mi♭6
      escapeCupId = "cup_palm_Eb";
      columnaPct = 15;
    } else {
      baseMidi = 86; // Re6
      escapeCupId = "cup_palm_D";
      columnaPct = 17;
    }
  } else if (!closeB) {
    // Chimenea 1 (Si) abierta: Do5 (si k2 cierra el puente de Do) o Do♯5 (todo abierto)
    if (closeA) {
      baseMidi = 72; // Do5 (digitación real: solo tecla 2)
      escapeCupId = "cup_B";
      columnaPct = 24;
    } else {
      baseMidi = 73; // Do♯5
      escapeCupId = "cup_B";
      columnaPct = 20;
    }
  } else if (openSideC && !closeA) {
    // Digitación lateral de Do5 (1 + Lateral Do)
    baseMidi = 72;
    escapeCupId = "cup_side_C";
    columnaPct = 24;
  } else if (!closeA) {
    // Tecla 1 cerrada, Tecla 2 abierta: Si4, o Si♭4 (con Bis o horquilla 1+4)
    if (has("bis") || closeF) {
      baseMidi = 70; // Si♭4
      escapeCupId = "cup_C_aux";
      columnaPct = 30;
    } else {
      baseMidi = 71; // Si4
      escapeCupId = "cup_A";
      columnaPct = 27;
    }
  } else if (openSideBb) {
    // Digitación lateral real de Si♭4 (1 + 2 + Lateral Si♭)
    baseMidi = 70;
    escapeCupId = "cup_side_Bb";
    columnaPct = 31;
  } else if (!closeG) {
    // 1 + 2 cerradas, 3 abierta -> La4
    baseMidi = 69;
    escapeCupId = "cup_G";
    columnaPct = 36;
  } else if (openGsharp) {
    // 1 + 2 + 3 + Sol♯ -> Sol♯4
    baseMidi = 68;
    escapeCupId = "cup_Gsharp";
    columnaPct = 41;
  } else if (!closeF) {
    // 1 + 2 + 3 cerradas, 4 abierta: si k5 o k6 cierran el puente inferior -> Fa♯4; sino Sol4
    if (closeE || closeD) {
      baseMidi = 66; // Fa♯4 (digitación real: 1+2+3 + 5)
      escapeCupId = "cup_F";
      columnaPct = 51;
    } else {
      baseMidi = 67; // Sol4
      escapeCupId = "cup_F";
      columnaPct = 46;
    }
  } else if (!closeE) {
    // 1 + 2 + 3 + 4 cerradas -> Fa4
    baseMidi = 65;
    escapeCupId = "cup_E";
    columnaPct = 56;
  } else if (!closeD) {
    // 1..5 cerradas -> Mi4
    baseMidi = 64;
    escapeCupId = "cup_D";
    columnaPct = 65;
  } else if (openLowEb) {
    // 1..6 + Mi♭ -> Mi♭4
    baseMidi = 63;
    escapeCupId = "cup_low_Eb";
    columnaPct = 72;
  } else if (!closeLowC) {
    // 1..6 cerradas, Do grave abierta -> Re4
    baseMidi = 62;
    escapeCupId = "cup_low_C";
    columnaPct = 78;
  } else if (openLowCsharp) {
    // 1..6 + Do grave + espátula Do♯ -> Do♯4
    baseMidi = 61;
    escapeCupId = "cup_low_Csharp";
    columnaPct = 84;
  } else if (!effectiveLowB) {
    // 1..6 + Do grave cerradas -> Do4
    baseMidi = 60;
    escapeCupId = "cup_low_B";
    columnaPct = 89;
  } else if (!effectiveLowBb) {
    // 1..6 + Do + Si grave -> Si3
    baseMidi = 59;
    escapeCupId = "cup_low_Bb";
    columnaPct = 95;
  } else {
    // Todo cerrado hasta la boca de la campana -> Si♭3 grave
    baseMidi = 58;
    escapeCupId = "campana_boca";
    columnaPct = 100;
  }

  // Salto de octava (+12 semitonos) cuando la llave de octava abre tudel o cuerpo
  // (las llaves de palma Re6..Fa6 ya están en la 2ª octava alta)
  let writtenMidi = baseMidi;
  if (octPressed && baseMidi <= 73 && baseMidi >= 62) {
    writtenMidi = baseMidi + 12;
  } else if (octPressed && baseMidi < 62) {
    // Si se pisa octava en registro extremo grave (Do4..Si♭3), salta a su armónico de octava
    writtenMidi = baseMidi + 12;
  }

  const pitchData = calcularDatosMidi(writtenMidi);

  // 3. RESUMEN MECÁNICO VIVO DE VARILLAS Y ACOPLAMIENTOS ACTIVOS
  const detallesAcoplamiento = [];
  if (openOctBody) {
    detallesAcoplamiento.push(
      "El balancín automático mantiene cerrada la octava del tudel y abre la chimenea de octava del cuerpo porque Sol (3) está presionada."
    );
  } else if (openOctNeck) {
    detallesAcoplamiento.push(
      "Al soltar Sol (3) con Octava activa, el balancín cierra la octava del cuerpo y abre la chimenea superior del tudel."
    );
  }
  if (!closeB && closeA && !palmAny) {
    detallesAcoplamiento.push(
      "Digitación cruzada real de Do: la tecla 2 gira su eje y baja por puente la cazoleta auxiliar superior sin pisar la tecla 1."
    );
  }
  if (has("bis")) {
    detallesAcoplamiento.push(
      "El nácar Bis acopla simultáneamente la cazoleta de Si y el puente de Si♭ con un solo dedo."
    );
  }
  if (closeG && !closeF && closeE) {
    detallesAcoplamiento.push(
      "Digitación real de Fa♯: la tecla 5 cierra su puente acoplado mientras la chimenea de Fa (4) permanece abierta."
    );
  }
  if (has("gSharp") && rightStackDown) {
    detallesAcoplamiento.push(
      "Puente articulado de Sol♯ activo: las teclas de la mano derecha mantienen sellada la cazoleta de Sol♯."
    );
  }
  if (has("lowBb")) {
    detallesAcoplamiento.push(
      "Acoplamiento de campana activo: la espátula de Si♭ grave arrastra automáticamente la varilla y cazoleta de Si grave."
    );
  }

  const teclasLista = TECLAS_EJECUCION.filter((t) => p.has(t.id)).map((t) => t.corto);
  const resumenTeclas =
    teclasLista.length > 0
      ? `Teclas activas: ${teclasLista.join(" + ")}.`
      : "Ninguna tecla presionada (posición abierta de Do♯).";

  const explicacionViva =
    detallesAcoplamiento.length > 0
      ? `${resumenTeclas} ${detallesAcoplamiento[0]}`
      : `${resumenTeclas} El aire recorre el ${columnaPct}% del cono antes de salir.`;

  return Object.assign({}, pitchData, {
    cupsClosed,
    escapeCupId,
    isBell: escapeCupId === "campana_boca",
    columnaPct,
    octavaAbierta: openOctNeck || openOctBody,
    openOctNeck,
    openOctBody,
    explicacionViva,
    teclasPresionadas: Array.from(p)
  });
}

const FISONOMIA_GENERAL = {
  titulo: "Su sonido particular",
  subtitulo: "Anatomía acústica y mecánica real del saxofón alto en Mi♭",
  intro:
    "El timbre cálido del saxofón nace de tres piezas trabajando juntas: una lengüeta de madera que vibra, una boquilla que moldea la presión y un cuerpo cónico de latón cuyas varillas y llaves acortan o alargan la columna de aire.",
  tarjetas: [
    {
      etiqueta: "Cinemática de varillas",
      titulo: "Teclas abiertas vs. llaves cerradas por resorte",
      texto:
        "Las seis teclas principales de nácar están abiertas en reposo y se cierran al pisarlas. En cambio, las llaves de palma, las laterales, Sol♯, Do♯ y Mi♭ permanecen cerradas por resortes de acero y giran sus varillas para abrirse cuando las accionás."
    },
    {
      etiqueta: "Doble octava automática",
      titulo: "Dos chimeneas gobernadas por un solo pulgar",
      texto:
        "El saxofón alto posee dos chimeneas de octava: una en el cuerpo (para Re5 a Sol♯5) y otra en el tudel (desde La5 hacia arriba). Un balancín mecánico conmuta automáticamente entre ambas al pisar o soltar la tecla Sol (3)."
    },
    {
      etiqueta: "Acoplamientos reales",
      titulo: "Puentes de Do, Bis Si♭, Fa♯ y campana grave",
      texto:
        "Los ejes concéntricos permiten que la tecla 2 sola cierre el puente de Do5, que la tecla 5 cierre el puente de Fa♯4, que la mano derecha retenga cerrado Sol♯ y que la espátula de Si♭ grave arrastre consigo a Si grave."
    },
    {
      etiqueta: "Transposición",
      titulo: "Afinado en Mi bemol (Eb)",
      texto:
        "Cuando tocás un Do escrito en el saxofón alto, el sonido real en un piano es un Mi bemol (9 semitonos más grave). Todo el registro abarca desde Si♭3 grave en la campana hasta Fa6 en las llaves de palma."
    }
  ]
};

const TONALIDADES_SAXO = [
  {
    id: "do_mayor",
    escrita: "Do mayor",
    concierto: "Mi♭ mayor",
    simbolo: "Natural",
    armadura: [],
    explicacion:
      "Sin alteraciones en tu partitura de saxo alto. Cuando tocás la escala de Do mayor natural, el sonido real en concierto corresponde a Mi♭ mayor."
  },
  {
    id: "sol_mayor",
    escrita: "Sol mayor",
    concierto: "Si♭ mayor",
    simbolo: "1♯ (Fa♯)",
    armadura: [{ tipo: "♯", step: 8 }],
    explicacion:
      "Una de las tonalidades más usadas en jazz y bandas: en el saxo alto tiene un sostenido (Fa♯) y suena en Si♭ mayor real."
  },
  {
    id: "re_mayor",
    escrita: "Re mayor",
    concierto: "Fa mayor",
    simbolo: "2♯ (Fa♯, Do♯)",
    armadura: [
      { tipo: "♯", step: 8 },
      { tipo: "♯", step: 5 }
    ],
    explicacion:
      "Con dos sostenidos en la armadura (Fa♯ y Do♯), el saxo alto acompaña cómodamente obras en Fa mayor de concierto."
  },
  {
    id: "fa_mayor",
    escrita: "Fa mayor",
    concierto: "La♭ mayor",
    simbolo: "1♭ (Si♭)",
    armadura: [{ tipo: "♭", step: 4 }],
    explicacion:
      "Con un bemol en clave (Si♭), produce una sonoridad cálida y dulce en La♭ mayor de concierto."
  }
];
