/* ==========================================================================
   BASE DE DATOS DEL SAXOFÓN ALTO (data/anatomia.js)
   Textos redactados en formato oración/título (sin mayúsculas sostenidas),
   apoyándose en los pesos de la tipografía variable Nohemi para jerarquía.
   ========================================================================== */

const PARTES_SAXO = [
  {
    id: "boquilla",
    numero: "01",
    etiquetaCorta: "Boquilla",
    orden: "Zona 01 · Generador de vibración",
    nombre: "Boquilla, caña y abrazadera",
    subtitulo: "Donde el soplo se convierte en vibración acústica",
    resumen:
      "La boquilla de ebonita sostiene una caña simple de madera fijada por la abrazadera metálica. Aunque el cuerpo es de latón dorado, esta lengüeta vibrante clasifica al saxofón como instrumento de viento-madera.",
    flujoAire:
      "El aire entra a presión entre la punta de la caña y la boquilla. La caña vibra cientos de veces por segundo, inyectando pulsos constantes de viento dentro del tubo cónico.",
    piezasClave: [
      "Bisel y cámara interior que moldean la proyección y el color del sonido",
      "Caña simple Arundo donax que oscila abriendo y cerrando el paso de aire",
      "Abrazadera dorada con dos tornillos inferiores de ajuste"
    ],
    cameraFocus: { targetY: 4.55, targetX: -1.15, yaw: -0.32, pitch: 0.08, dist: 4.2 }
  },
  {
    id: "tudel",
    numero: "02",
    etiquetaCorta: "Tudel",
    orden: "Zona 02 · Afinación y octava",
    nombre: "Tudel y llave de octava",
    subtitulo: "Puente cónico superior, corcho de afinación y chimenea de octava",
    resumen:
      "El tudel une de manera fluida la boquilla con el cuerpo mediante una curva cónica suave. Su corcho natural sella el aire y permite deslizar la boquilla hacia adentro o afuera para afinar.",
    flujoAire:
      "Aquí comienza la expansión cónica del aire. Al activar la llave de octava, se levanta una pequeña zapatilla sobre el lomo del tudel: ese escape divide la onda estacionaria en dos y salta una octava hacia arriba.",
    piezasClave: [
      "Corcho superior de sellado y afinación",
      "Chimenea de octava sobre la curva superior del tudel",
      "Arco plateado articulado que levanta la zapatilla de octava"
    ],
    cameraFocus: { targetY: 4.02, targetX: -0.45, yaw: -0.22, pitch: 0.12, dist: 4.5 }
  },
  {
    id: "cuerpo",
    numero: "03",
    etiquetaCorta: "Cuerpo",
    orden: "Zona 03 · Chimeneas y llaves",
    nombre: "Cuerpo, llaves y zapatillas",
    subtitulo: "Columna cónica perforada con mecanismos plateados y nácar",
    resumen:
      "El cuerpo central de latón aloja más de veinte orificios llamados chimeneas. Cada uno se cierra herméticamente con una zapatilla de cuero montada bajo una cazoleta plateada accionada por varillas y resortes.",
    flujoAire:
      "El viento siempre escapa por el primer orificio abierto desde arriba. Cuanto más arriba esté el hueco abierto, más corta es la columna de aire vibrante y más aguda suena la nota.",
    piezasClave: [
      "Tres llaves superiores para mano izquierda (Si, La, Sol) y tres inferiores para derecha (Fa, Mi, Re)",
      "Llaves de palma, laterales y mesa de meñique para agudos y alteraciones",
      "Zapatillas de cuero con resonadores metálicos que sellan cada chimenea"
    ],
    cameraFocus: { targetY: 0.45, targetX: 0.08, yaw: 0.24, pitch: 0.03, dist: 6.2 }
  },
  {
    id: "campana",
    numero: "04",
    etiquetaCorta: "Campana",
    orden: "Zona 04 · Codo y proyección grave",
    nombre: "Codo y campana",
    subtitulo: "Curva en U, protectores plateados y boca acampanada",
    resumen:
      "El codo en U redirige el tubo hacia arriba para equilibrar el instrumento y se funde con la campana. Los protectores calados plateados resguardan las zapatillas grandes encargadas de las notas graves.",
    flujoAire:
      "Solo cuando se cierran todas las chimeneas superiores el aire recorre el instrumento entero, gira en el codo y emerge suavemente amplificado por la boca de la campana.",
    piezasClave: [
      "Codo en U con chimeneas de gran diámetro para notas graves",
      "Protectores metálicos plateados que resguardan las cazoletas inferiores",
      "Boca acampanada con borde enrollado que proyecta los armónicos graves"
    ],
    cameraFocus: { targetY: -2.35, targetX: 1.05, yaw: 0.34, pitch: -0.04, dist: 6.0 }
  }
];

const LLAVES_SAXO = [
  {
    id: "octava",
    nombre: "Llave de octava",
    zona: "Tudel",
    notaCorta: "+8ª",
    tipo: "octava",
    explicacionAbierta:
      "Chimenea de octava abierta en el tudel: un escape fino de viento divide la onda en su punto medio y duplica la frecuencia hacia la octava superior.",
    explicacionCerrada:
      "Chimenea de octava cerrada: la columna de aire vibra en su registro fundamental."
  },
  {
    id: "si",
    nombre: "Llave 1 · Si (B)",
    zona: "Mano izquierda · Índice",
    notaCorta: "Si",
    columnaPct: 24,
    frecuenciaHz: 2.35,
    explicacionAbierta:
      "Chimenea 1 (Si) abierta: la columna vibrante es muy corta y el aire escapa apenas ingresa al cuerpo, generando un sonido agudo (Do♯).",
    explicacionCerrada:
      "Chimenea 1 (Si) cerrada: la zapatilla sella el primer hueco superior y guía la corriente de aire hacia abajo."
  },
  {
    id: "la",
    nombre: "Llave 2 · La (A)",
    zona: "Mano izquierda · Medio",
    notaCorta: "La",
    columnaPct: 34,
    frecuenciaHz: 2.05,
    explicacionAbierta:
      "Chimenea 2 (La) abierta: el flujo de viento sale por el segundo hueco del cuerpo, acortando la columna de aire.",
    explicacionCerrada:
      "Chimenea 2 (La) cerrada: la zapatilla tapa el orificio y prolonga la columna vibrante hacia la mitad superior."
  },
  {
    id: "sol",
    nombre: "Llave 3 · Sol (G)",
    zona: "Mano izquierda · Anular",
    notaCorta: "Sol",
    columnaPct: 45,
    frecuenciaHz: 1.8,
    explicacionAbierta:
      "Chimenea 3 (Sol) abierta: el viento escapa al final de la mano izquierda, produciendo un registro medio abierto.",
    explicacionCerrada:
      "Chimenea 3 (Sol) cerrada: la sección superior queda sellada y el flujo desciende hacia la mano derecha."
  },
  {
    id: "fa",
    nombre: "Llave 4 · Fa (F)",
    zona: "Mano derecha · Índice",
    notaCorta: "Fa",
    columnaPct: 57,
    frecuenciaHz: 1.55,
    explicacionAbierta:
      "Chimenea 4 (Fa) abierta: al levantarse esta zapatilla, el viento sale en la mitad del cuerpo y el tono sube respecto a notas más bajas.",
    explicacionCerrada:
      "Chimenea 4 (Fa) cerrada: la corriente continúa bajando hacia las chimeneas más anchas del cuerpo inferior."
  },
  {
    id: "mi",
    nombre: "Llave 5 · Mi (E)",
    zona: "Mano derecha · Medio",
    notaCorta: "Mi",
    columnaPct: 68,
    frecuenciaHz: 1.32,
    explicacionAbierta:
      "Chimenea 5 (Mi) abierta: orificio de mayor diámetro que libera el aire en el tercio inferior del cuerpo.",
    explicacionCerrada:
      "Chimenea 5 (Mi) cerrada: la columna se alarga casi hasta la curva inferior, profundizando el sonido."
  },
  {
    id: "re",
    nombre: "Llave 6 · Re (D)",
    zona: "Mano derecha · Anular",
    notaCorta: "Re",
    columnaPct: 79,
    frecuenciaHz: 1.12,
    explicacionAbierta:
      "Chimenea 6 (Re) abierta: el aire atraviesa casi todo el cuerpo recto antes de escapar por el último orificio principal.",
    explicacionCerrada:
      "Chimenea 6 (Re) cerrada: todo el cuerpo principal queda sellado y el flujo entra lleno hacia el codo en U."
  },
  {
    id: "campana_grave",
    nombre: "Llaves graves · Do / Si♭",
    zona: "Codo y campana",
    notaCorta: "Do/Si♭",
    columnaPct: 90,
    frecuenciaHz: 0.92,
    explicacionAbierta:
      "Chimeneas inferiores abiertas: las grandes zapatillas bajo los protectores plateados se levantan y liberan el aire en la curva del codo.",
    explicacionCerrada:
      "Chimeneas inferiores cerradas: el tubo queda completamente sellado y toda la columna de viento emerge por la boca de la campana."
  }
];

const NOTAS_LAB = [
  {
    id: "do_sost",
    etiqueta: "Do♯",
    nombreCompleto: "Do♯ (C♯) · Todo abierto",
    cerradas: [],
    resumen: "Todas las chimeneas principales están abiertas: la columna de aire es mínima y el viento escapa por el primer hueco superior."
  },
  {
    id: "si",
    etiqueta: "Si",
    nombreCompleto: "Si (B) · 1 llave cerrada",
    cerradas: ["si"],
    resumen: "Solo la zapatilla de Si (1) baja y sella su chimenea; el aire escapa de inmediato por el hueco de La (2)."
  },
  {
    id: "la",
    etiqueta: "La",
    nombreCompleto: "La (A) · 2 llaves cerradas",
    cerradas: ["si", "la"],
    resumen: "Se cierran Si y La: la columna vibrante se alarga un tramo y el viento sale por la chimenea de Sol (3)."
  },
  {
    id: "sol",
    etiqueta: "Sol",
    nombreCompleto: "Sol (G) · Mano izquierda",
    cerradas: ["si", "la", "sol"],
    resumen: "Las tres llaves de la mano izquierda sellan la mitad superior; el aire recorre el cono hasta salir por la chimenea de Fa (4)."
  },
  {
    id: "fa",
    etiqueta: "Fa",
    nombreCompleto: "Fa (F) · 4 llaves cerradas",
    cerradas: ["si", "la", "sol", "fa"],
    resumen: "La columna cruza hacia la mano derecha y escapa por la chimenea de Mi (5), logrando una vibración más grave."
  },
  {
    id: "mi",
    etiqueta: "Mi",
    nombreCompleto: "Mi (E) · 5 llaves cerradas",
    cerradas: ["si", "la", "sol", "fa", "mi"],
    resumen: "Cinco zapatillas cerradas obligan al aire a descender casi hasta el final del cuerpo recto, saliendo por Re (6)."
  },
  {
    id: "re",
    etiqueta: "Re",
    nombreCompleto: "Re (D) · 6 llaves cerradas",
    cerradas: ["si", "la", "sol", "fa", "mi", "re"],
    resumen: "Todo el cuerpo recto está sellado: la corriente entra en el codo y escapa por las grandes chimeneas bajo los protectores plateados."
  },
  {
    id: "sib_grave",
    etiqueta: "Si♭",
    nombreCompleto: "Si♭ grave (B♭) · Tubo completo",
    cerradas: ["si", "la", "sol", "fa", "mi", "re", "campana_grave"],
    resumen: "Todas las zapatillas están cerradas: la columna de aire recorre el tubo completo, dobla en el codo y fluye libremente por la campana."
  }
];

const FISONOMIA_GENERAL = {
  titulo: "Su sonido particular",
  subtitulo: "Anatomía acústica y comportamiento físico del saxofón alto en Mi♭",
  intro:
    "El timbre cálido del saxofón nace de tres piezas trabajando juntas: una lengüeta de madera que vibra, una boquilla que moldea la presión y un cuerpo cónico de latón cuyas llaves acortan o alargan la columna de aire.",
  tarjetas: [
    {
      etiqueta: "Movimiento mecánico",
      titulo: "¿Qué pasa al apretar una tecla?",
      texto:
        "Al presionar un botón de nácar, una palanca plateada gira sobre su varilla y apoya la zapatilla de cuero sobre su chimenea. Cerrar huecos alarga el tubo (sonido más grave); abrirlos lo acorta (sonido más agudo)."
    },
    {
      etiqueta: "Geometría",
      titulo: "El poder del tubo cónico",
      texto:
        "Desde el tudel hasta la campana el diámetro interno crece de forma continua. Esa conicidad refuerza armónicos pares e impares y hace que la llave de octava salte exactamente una octava."
    },
    {
      etiqueta: "Familia",
      titulo: "Viento-madera hecho de metal",
      texto:
        "Aunque su cuerpo es de latón dorado y sus mecanismos son plateados, pertenece a la familia de viento-madera porque la vibración inicial nace de una caña simple de madera."
    },
    {
      etiqueta: "Transposición",
      titulo: "Afinado en Mi bemol (Eb)",
      texto:
        "Cuando un saxofonista alto toca un Do escrito, la nota real que suena en un piano es un Mi bemol (Eb). Su tamaño equilibrado lo vuelve ideal para estudiar anatomía y digitación."
    }
  ]
};
