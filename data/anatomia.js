/* ==========================================================================
   BASE DE DATOS INFORMATIVA DEL SAXOFÓN ALTO
   Cada objeto dentro de esta lista representa una sección del instrumento.
   Podés editar textos o sumar nuevas piezas acá sin romper el resto del código.
   ========================================================================== */

const PARTES_SAXO = [
  {
    id: "boquilla",
    orden: "SECCIÓN 01 · INICIO DEL SONIDO",
    nombre: "Boquilla, Caña y Abrazadera",
    rolCorto: "Generador de vibración",
    subtitulo: "El corazón acústico donde el aire se convierte en sonido",
    resumen:
      "La boquilla sostiene una caña simple sujetada por la abrazadera. Aunque el saxofón es de metal, pertenece a la familia de viento-madera justamente porque su sonido nace de la vibración de esta lengüeta.",
    flujoAire:
      "El músico sopla una columna de aire cálida y constante entre la punta de la caña y la boquilla. La presión hace vibrar la caña cientos de veces por segundo, creando la onda sonora inicial.",
    material: "Ebonita, metal o plástico (boquilla) + caña natural (Arundo donax)",
    datoCurioso:
      "La abertura de la boquilla y la dureza de la caña cambian por completo el timbre y la resistencia al soplar."
  },
  {
    id: "tudel",
    orden: "SECCIÓN 02 · AFINACIÓN Y CONEXIÓN",
    nombre: "Tudel (Cuello) y Corcho",
    rolCorto: "Afinación y llave de octava",
    subtitulo: "El puente cónico entre la boquilla y el cuerpo principal",
    resumen:
      "Es el tubo curvo superior que conecta la boquilla con el cuerpo del saxofón. En su extremo tiene un corcho que permite deslizar la boquilla hacia adentro o afuera para afinar el instrumento.",
    flujoAire:
      "Recibe la onda vibratoria y comienza la expansión cónica del tubo. Además alberga la chimenea superior de la llave de octava, que divide la columna de aire para facilitar las notas agudas.",
    material: "Latón (aleación de cobre y zinc) + corcho natural",
    datoCurioso:
      "Meter la boquilla unos milímetros acorta el tubo y sube la afinación; sacarla la alarga y la baja."
  },
  {
    id: "cuerpo",
    orden: "SECCIÓN 03 · CONTROL DE NOTAS",
    nombre: "Cuerpo, Llaves y Zapatillas",
    rolCorto: "Altura de las notas",
    subtitulo: "Un tubo cónico perforado controlado por un mecanismo de precisión",
    resumen:
      "Es la parte central recta donde apoyan ambas manos. Tiene más de 20 orificios (chimeneas) tapados por zapatillas acolchadas que se abren o cierran mediante un sistema de varillas, resortes y llaves.",
    flujoAire:
      "Cada vez que destapás una llave, el aire y la onda sonora escapan por el primer orificio abierto, acortando la columna de aire vibrante y produciendo notas más agudas.",
    material: "Latón laqueado o plateado, cuero (zapatillas) y acero (resortes)",
    datoCurioso:
      "Porque el tubo es cónico (se ensancha progresivamente), el saxofón cambia de registro en octavas, a diferencia del clarinete que es cilíndrico."
  },
  {
    id: "campana",
    orden: "SECCIÓN 04 · PROYECCIÓN Y GRAVES",
    nombre: "Codo y Campana",
    rolCorto: "Resonancia y notas graves",
    subtitulo: "La curva inferior en forma de U y la salida amplificadora",
    resumen:
      "El codo gira el tubo hacia arriba para que el instrumento sea cómodo de sostener y termina en la campana acampanada, donde se ubican las llaves de las notas más graves del registro.",
    flujoAire:
      "Cuando todas las llaves superiores están cerradas, la columna de aire recorre el instrumento entero hasta salir por la campana, logrando las notas más graves y el sonido más cálido y resonante.",
    material: "Latón martillado y reforzado con anillo protector",
    datoCurioso:
      "Contrario a la creencia popular, el sonido no sale solo por la campana: en las notas medias y agudas, la mayor parte sale por los orificios abiertos del cuerpo."
  }
];
