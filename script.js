import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, doc, runTransaction, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// --- CONFIGURACIÓN DE FIREBASE (pega aquí la tuya) ---
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDOco_Y6wYCqyDoSlQ5bfTrlcQiopXFBE0",
  authDomain: "cyberbatidos-35626.firebaseapp.com",
  projectId: "cyberbatidos-35626",
  storageBucket: "cyberbatidos-35626.firebasestorage.app",
  messagingSenderId: "826442544820",
  appId: "1:826442544820:web:da107cb7f64ebfc93f49e1",
  measurementId: "G-CBCK5DG3J4"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
// --- 0. UTILIDADES SEGURAS PARA localStorage ---
function leerStorage(clave, valorPorDefecto) {
  try {
    const dato = localStorage.getItem(clave);
    return dato === null ? valorPorDefecto : JSON.parse(dato);
  } catch (e) {
    return valorPorDefecto;
  }
}

function guardarStorage(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch (e) {
    // Si el navegador bloquea el almacenamiento, el juego sigue sin guardar
  }
}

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

// --- 2. PUNTOS ---
const PUNTOS_META = 1000;
const PUNTOS_POR_VICTORIA = 100;

let puntosTotales = Number(leerStorage("cyber_puntos", 0)) || 0;

const txtPuntosTotales = document.getElementById("puntos-totales");
const txtBatidosRestantes = document.getElementById("batidos-restantes");
const barraProgreso = document.getElementById("barra-progreso");
const mensajePremio = document.getElementById("mensaje-premio");
const btnCanjear = document.getElementById("btn-canjear");

function actualizarPanelPuntos() {
  txtPuntosTotales.textContent = puntosTotales;
  let porcentaje = (puntosTotales / PUNTOS_META) * 100;
  if (porcentaje > 100) porcentaje = 100;
  barraProgreso.style.width = porcentaje + "%";

  const faltan = Math.max(0, Math.ceil((PUNTOS_META - puntosTotales) / PUNTOS_POR_VICTORIA));
  if (faltan === 0) {
    txtBatidosRestantes.textContent = "¡Batido gratis desbloqueado!";
    mensajePremio.classList.remove("oculto");
    btnCanjear.classList.remove("oculto");
  } else {
    txtBatidosRestantes.textContent = "Te faltan " + faltan + " batidos";
    mensajePremio.classList.add("oculto");
    btnCanjear.classList.add("oculto");
  }
}

actualizarPanelPuntos();

btnCanjear.addEventListener("click", function () {
  const confirmar = confirm("¿Confirmas el canje? Hazlo solo frente al cajero, se descontarán " + PUNTOS_META + " puntos.");
  if (!confirmar) return;

  puntosTotales = Math.max(0, puntosTotales - PUNTOS_META);
  guardarStorage("cyber_puntos", puntosTotales);
  actualizarPanelPuntos();
});

// --- 3. VALIDACIÓN DE CÓDIGO EN SERVIDOR (1 USO GLOBAL) ---
const inputCodigo = document.getElementById("input-codigo");
const btnValidar = document.getElementById("btn-validar");
const msgCodigo = document.getElementById("msg-codigo");
const cajaCodigo = document.getElementById("caja-codigo");
const zonaJuego = document.getElementById("zona-juego");

// Marca el código como usado de forma atómica. Devuelve "ok", "usado" o "invalido"
async function consumirCodigo(codigo) {
  const ref = doc(db, "codigos", codigo);
  return await runTransaction(db, async function (transaccion) {
    const snap = await transaccion.get(ref);
    if (!snap.exists()) return "invalido";
    if (snap.data().usado === true) return "usado";
    transaccion.update(ref, { usado: true, usadoEn: serverTimestamp() });
    return "ok";
  });
}

inputCodigo.addEventListener("keydown", function (evento) {
  if (evento.key === "Enter") {
    btnValidar.click();
  }
});

btnValidar.addEventListener("click", async function () {
  const codigo = inputCodigo.value.trim().toUpperCase();

  if (codigo === "") {
    msgCodigo.textContent = "Escribe el código de tu batido.";
    return;
  }

  if (!/^[A-Z0-9]{3,20}$/.test(codigo)) {
    msgCodigo.textContent = "❌ Código inválido. Revisa tu vaso.";
    return;
  }

  if (puntosTotales >= PUNTOS_META) {
    msgCodigo.textContent = "🎉 Ya tienes un batido gratis. Canjéalo antes de seguir jugando.";
    return;
  }

  btnValidar.disabled = true;
  msgCodigo.textContent = "Validando código...";

  try {
    const resultado = await consumirCodigo(codigo);

    if (resultado === "ok") {
      msgCodigo.textContent = "";
      inputCodigo.value = "";
      cajaCodigo.classList.add("oculto");
      zonaJuego.classList.remove("oculto");
      iniciarJuegoPalabras();
    } else if (resultado === "usado") {
      msgCodigo.textContent = "🚫 Este código ya fue utilizado o canjeado.";
    } else {
      msgCodigo.textContent = "❌ Código inválido. Revisa tu vaso.";
    }
  } catch (error) {
    console.error(error);
    msgCodigo.textContent = "⚠️ No se pudo validar. Revisa tu conexión e inténtalo de nuevo.";
  } finally {
    btnValidar.disabled = false;
  }
});

// --- 4. LECTURA DE CÓDIGO DESDE QR (?codigo=CYBK7M2P9X) ---
(function () {
  const params = new URLSearchParams(window.location.search);
  const codigoQR = params.get("codigo");
  if (!codigoQR) return;

  btnTabJuego.click();
  inputCodigo.value = codigoQR.trim().toUpperCase().slice(0, 10);
  window.history.replaceState({}, document.title, window.location.pathname);
})();

// --- 5. JUEGO DE PALABRAS DE PROGRAMACIÓN BÁSICA ---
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
let juegoActivo = false;

function iniciarJuegoPalabras() {
  const indice = Math.floor(Math.random() * bancoPalabras.length);
  palabraActual = bancoPalabras[indice].palabra;
  textoPista.textContent = bancoPalabras[indice].pista;

  letrasAdivinadas = [];
  vidas = 5;
  juegoActivo = true;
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

  if (completada && juegoActivo) {
    juegoActivo = false;
    setTimeout(function () {
      puntosTotales += PUNTOS_POR_VICTORIA;
      guardarStorage("cyber_puntos", puntosTotales);
      actualizarPanelPuntos();
      alert("🎉 ¡Excelente! La palabra era " + palabraActual + ". Ganaste +100 puntos.");
      volverAInicioJuego();
    }, 200);
  }
}

function crearTeclado() {
  const abecedario = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  tecladoVirtual.innerHTML = "";

  for (let i = 0; i < abecedario.length; i++) {
    const letra = abecedario[i];
    const boton = document.createElement("button");
    boton.textContent = letra;
    boton.dataset.letra = letra;
    boton.classList.add("tecla");

    boton.addEventListener("click", function () {
      manejarIntento(letra, boton);
    });

    tecladoVirtual.appendChild(boton);
  }
}

function manejarIntento(letra, boton) {
  if (!juegoActivo || boton.disabled) return;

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
      juegoActivo = false;
      setTimeout(function () {
        alert("😢 Te quedaste sin vidas. La palabra era: " + palabraActual + ". ¡Suerte en tu próximo batido!");
        volverAInicioJuego();
      }, 200);
    }
  }
}

document.addEventListener("keydown", function (evento) {
  if (!juegoActivo) return;
  if (evento.ctrlKey || evento.metaKey || evento.altKey) return;

  const letra = evento.key.toUpperCase();
  if (!/^[A-Z]$/.test(letra)) return;

  const boton = tecladoVirtual.querySelector('[data-letra="' + letra + '"]');
  if (boton) manejarIntento(letra, boton);
});

function volverAInicioJuego() {
  juegoActivo = false;
  zonaJuego.classList.add("oculto");
  cajaCodigo.classList.remove("oculto");
}