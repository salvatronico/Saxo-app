/* ==========================================================================
   LÓGICA INTERACTIVA DE LA APP (app.js)
   Este archivo conecta los datos de anatomia.js con lo que ves en index.html.
   ========================================================================== */

// 1. Buscamos en el HTML los elementos que vamos a actualizar con JavaScript
const navContenedor = document.getElementById("parts-nav");
const infoOrden = document.getElementById("info-order");
const infoTitulo = document.getElementById("info-title");
const infoSubtitulo = document.getElementById("info-subtitle");
const infoResumen = document.getElementById("info-summary");
const infoFlujoAire = document.getElementById("info-airflow");
const infoMaterial = document.getElementById("info-material");
const infoDato = document.getElementById("info-fact");

// 2. Función que muestra en el panel derecho los datos de una parte elegida
function mostrarParte(idParte) {
  // Buscamos en la lista PARTES_SAXO la pieza cuyo "id" coincida
  const parte = PARTES_SAXO.find((item) => item.id === idParte);
  if (!parte) return;

  // Reemplazamos el texto visible en cada lugar del panel derecho
  infoOrden.textContent = parte.orden;
  infoTitulo.textContent = parte.nombre;
  infoSubtitulo.textContent = parte.subtitulo;
  infoResumen.textContent = parte.resumen;
  infoFlujoAire.textContent = parte.flujoAire;
  infoMaterial.textContent = parte.material;
  infoDato.textContent = parte.datoCurioso;

  // Marcamos como "activo" solo el botón que corresponde a la parte elegida
  const botones = navContenedor.querySelectorAll(".part-btn");
  botones.forEach((boton) => {
    const esActivo = boton.dataset.partId === idParte;
    boton.classList.toggle("is-active", esActivo);
  });
}

// 3. Función que crea los botones automáticamente a partir de PARTES_SAXO
function crearBotonesDePartes() {
  navContenedor.innerHTML = "";

  PARTES_SAXO.forEach((parte, indice) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "part-btn";
    boton.dataset.partId = parte.id;

    const numero = String(indice + 1).padStart(2, "0");
    boton.innerHTML = `
      <span class="part-btn__num">${numero}</span>
      <span>
        <span class="part-btn__name">${parte.nombre}</span>
        <span class="part-btn__role">${parte.rolCorto}</span>
      </span>
    `;

    // Cuando el usuario hace clic en este botón, mostramos esa parte
    boton.addEventListener("click", () => {
      mostrarParte(parte.id);
    });

    navContenedor.appendChild(boton);
  });
}

// 4. Inicio de la aplicación al abrir la página
crearBotonesDePartes();
mostrarParte(PARTES_SAXO[0].id);

console.log(
  "Saxo Alto · Atlas Interactivo cargado correctamente (" +
    PARTES_SAXO.length +
    " secciones disponibles)."
);
