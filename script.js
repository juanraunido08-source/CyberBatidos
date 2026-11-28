// --- 1. NAVEGACIÓN ENTRE LOS DOS APARTADOS ---
const btnTabInfo = document.getElementById("btn-tab-info");
const btnTabJuego = document.getElementById("btn-tab-juego");
const seccionInfo = document.getElementById("seccion-info");
const seccionJuego = document.getElementById("seccion-juego");

btnTabInfo.addEventListener("click", function () {
  seccionInfo.classList.remove("oculto");
  seccionJuego.classList.add("oculto");
  btnTabInfo.classList.add("active");
  btnTabJuego.classList.remove("active");
});

btnTabJuego.addEventListener("click", function () {
  seccionJuego.classList.remove("oculto");
  seccionInfo.classList.add("oculto");
  btnTabJuego.classList.add("active");
  btnTabInfo.classList.remove("active");
});

// --- 2. SISTEMA DE PUNTOS Y VALIDACIÓN DE 1 JUEGO POR BATIDO ---
const codigosValidos = [
  "CYB101", "CYB102", "CYB103", "CYB104", "CYB105",
  "CYB106", "CYB107", "CYB108", "CYB109", "CYB110"
];

let puntosTotales = Number(localStorage.getItem("cyber_puntos")) || 0;
let codigosUsados = JSON.parse(localStorage.getItem("cyber_usados")) || [];

const txtPuntosTotales = document.getElementById("puntos-totales");
const txtBatidosRestantes = document.getElementById("batidos-restantes");
const barraProgreso = document.getElementById("barra-progreso");
const mensajePremio = document.getElementById("mensaje-premio");

function actualizarPanelPuntos() {
  txtPuntosTotales.textContent = puntosTotales;
  let porcentaje = (puntosTotales / 1000) * 100;
  if (porcentaje > 100) porcentaje = 100;
  barraProgreso.style.width = porcentaje + "%";

  const faltan = Math.max(0, Math.ceil((1000 - puntosTotales) / 100));
  if (faltan === 0) {
    txtBatidosRestantes.textContent = "¡Batido gratis desbloqueado!";
    mensajePremio.classList.remove("oculto");
  } else {
    txtBatidosRestantes.textContent = "Te faltan " + faltan + " batidos";
  }
}

actualizarPanelPuntos();

const inputCodigo = document.getElementById("input-codigo");
const btnValidar = document.getElementById("btn-validar");
const msgCodigo = document.getElementById("msg-codigo");
const cajaCodigo = document.getElementById("caja-codigo");
const zonaJuego = document.getElementById("zona-juego");

btnValidar.addEventListener("click", function () {
  const codigo = inputCodigo.value.trim().toUpperCase();

  if (codigo === "") {
    msgCodigo.textContent = "Escribe el código de tu batido.";
    return;
  }

  if (codigosUsados.includes(codigo)) {
    msgCodigo.textContent = "❌ Este código ya fue utilizado.";
    return;
  }

  if (codigosValidos.includes(codigo)) {
    // Bloquea el código para que sea 1 solo juego por batido
    codigosUsados.push(codigo);
    localStorage.setItem("cyber_usados", JSON.stringify(codigosUsados));

    msgCodigo.textContent = "";
    inputCodigo.value = "";
    cajaCodigo.classList.add("oculto");
    zonaJuego.classList.remove("oculto");
    iniciarJuegoPalabras();
  } else {
    msgCodigo.textContent = "❌ Código inválido. Revisa tu vaso.";
  }
});

// --- 3. JUEGO DE PALABRAS DE PROGRAMACIÓN BÁSICA ---
const bancoPalabras = [
  { palabra: "VARIABLE", pista: "Espacio en memoria donde guardas un dato que puede cambiar." },
  { palabra: "BUCLE", pista: "Estructura que repite un bloque de código varias veces." },
  { palabra: "PYTHON", pista: "Lenguaje de programación muy usado en IA y análisis de datos." },
  { palabra: "CODIGO", pista: "Conjunto de instrucciones escritas para que la computadora las ejecute." },
  { palabra: "HTML", pista: "Lenguaje de etiquetas usado para crear la estructura de una página web." },
  { palabra: "ARRAY", pista: "Lista ordenada que permite guardar varios valores en una sola variable." },
  { palabra: "FUNCION", pista: "Bloque de código reutilizable que realiza una tarea específica." },
  { palabra: "BUG", pista: "Error o fallo en un programa que hace que no funcione como debería." }
];

const contenedorPalabra = document.getElementById("contenedor-palabra");
const tecladoVirtual = document.getElementById("teclado-virtual");
const textoPista = document.getElementById("texto-pista");
const vidasRestantes = document.getElementById("vidas-restantes");

let palabraActual = "";
let letrasAdivinadas = [];
let vidas = 5;

function iniciarJuegoPalabras() {
  const indice = Math.floor(Math.random() * bancoPalabras.length);
  palabraActual = bancoPalabras[indice].palabra;
  textoPista.textContent = bancoPalabras[indice].pista;

  letrasAdivinadas = [];
  vidas = 5;
  actualizarVidas();
  dibujarPalabra();
  crearTeclado();
}

function actualizarVidas() {
  vidasRestantes.textContent = "❤️".repeat(vidas) + "🖤".repeat(5 - vidas);
}

function dibujarPalabra() {
  contenedorPalabra.innerHTML = "";
  let completada = true;

  for (let i = 0; i < palabraActual.length; i++) {
    const letra = palabraActual[i];
    const caja = document.createElement("div");
    caja.classList.add("letra-espacio");

    if (letrasAdivinadas.includes(letra)) {
      caja.textContent = letra;
    } else {
      caja.textContent = "";
      completada = false;
    }
    contenedorPalabra.appendChild(caja);
  }

  if (completada) {
    setTimeout(function () {
      puntosTotales += 100;
      localStorage.setItem("cyber_puntos", puntosTotales);
      actualizarPanelPuntos();
      alert("🎉 ¡Excelente! La palabra era " + palabraActual + ". Ganaste +100 puntos.");
      volverAInicioJuego();
    }, 200);
  }
}

function crearTeclado() {
  const abecedario = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
  tecladoVirtual.innerHTML = "";

  for (let i = 0; i < abecedario.length; i++) {
    const letra = abecedario[i];
    const boton = document.createElement("button");
    boton.textContent = letra;
    boton.classList.add("tecla");

    boton.addEventListener("click", function () {
      manejarIntento(letra, boton);
    });

    tecladoVirtual.appendChild(boton);
  }
}

function manejarIntento(letra, boton) {
  boton.disabled = true;

  if (palabraActual.includes(letra)) {
    boton.classList.add("correcta");
    letrasAdivinadas.push(letra);
    dibujarPalabra();
  } else {
    boton.classList.add("incorrecta");
    vidas--;
    actualizarVidas();

    if (vidas <= 0) {
      setTimeout(function () {
        alert("😢 Te quedaste sin vidas. La palabra era: " + palabraActual + ". ¡Suerte en tu próximo batido!");
        volverAInicioJuego();
      }, 200);
    }
  }
}

function volverAInicioJuego() {
  zonaJuego.classList.add("oculto");
  cajaCodigo.classList.remove("oculto");
}