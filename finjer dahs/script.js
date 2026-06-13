// ==========================================================================
// 1. VARIABLES GLOBALES Y CONFIGURACIÓN FÍSICA (ROBCO INDUSTRIES)
// ==========================================================================
const flechas = {
    'ARRIBA': '↑',
    'ABAJO': '↓',
    'IZQUIERDA': '←',
    'DERECHA': '→'
};
const direcciones = Object.keys(flechas);

// VARIABLES MODO ENTREMANIENTO (DATA)
let temporizadorRafaga = null; 
let conteoEstimulos = 0;
let recordMaximo = 0;
let enEjecucion = false; 
let direccionActual = ""; // Corregida variable huérfana

// CONTROL DE MODOS DE JUEGO GENERAL
let modoActualActivo = 'inicio'; 

// VARIABLES MODO ARCADE
let juegoArcadeEnCurso = false;
let vidasArcade = 4;
let puntosArcade = 0;
let recordArcade = 0;
let direccionArcadeActual = "";
let temporizadorArcadeLoop = null;
let velocidadArcadeActual = 2000; // Inicia en 2000ms (2s)

// VARIABLES AUDIO Y FILTROS AVANZADOS
let audioCtx = null;
let fuenteAudio = null;
let filtroRadio = null;
let temporizadorMorse = null;

const estacionesUrl = {
    'diamond': 'https://22433.live.streamtheworld.com/PUBLIC_AAC.mp3', 
    'enclave': 'https://149.56.155.209:8000/stream' 
};

// ==========================================================================
// 2. NAVEGACIÓN DE PESTAÑAS INTERACTIVAS (ESTILO PIP-BOY)
// ==========================================================================
function cambiarModo(modo) {
    modoActualActivo = modo;
    
    // Detener de forma segura cualquier bucle o ráfaga activa al cambiar de pestaña
    detenerEntrenamientoSilencioso();
    detenerJuegoArcade();
    if(modo !== 'radio' && temporizadorMorse) clearInterval(temporizadorMorse);

    // Gestión de contenedores del DOM
    document.getElementById('pantalla-inicio').classList.add('oculto');
    document.getElementById('modo-entrenamiento').classList.add('oculto');
    document.getElementById('modo-arcade').classList.add('oculto');
    document.getElementById('modo-radio').classList.add('oculto');
    
    const pestañas = document.querySelectorAll('.nav-tab');
    pestañas.forEach(p => p.classList.remove('activo'));

    if (modo === 'inicio') {
        document.getElementById('pantalla-inicio').classList.remove('oculto');
        pestañas[0].classList.add('activo');
    } else if (modo === 'entrenamiento') {
        document.getElementById('modo-entrenamiento').classList.remove('oculto');
        pestañas[1].classList.add('activo');
        resetearPantallaEntrenamiento();
    } else if (modo === 'arcade') {
        document.getElementById('modo-arcade').classList.remove('oculto');
        pestañas[2].classList.add('activo');
        actualizarDibujoSalud(); 
    } else if (modo === 'radio') {
        document.getElementById('modo-radio').classList.remove('oculto');
        pestañas[3].classList.add('activo');
    }
}

function resetearPantallaEntrenamiento() {
    const display = document.getElementById('display');
    const pantalla = document.getElementById('pantalla');
    if(display && pantalla) {
        display.className = "contador";
        display.innerText = "LISTO";
        pantalla.className = "pantalla-flash";
        document.getElementById('contador-estimulos').innerText = "0";
        conteoEstimulos = 0;
    }
}

// ==========================================================================
// 3. LÓGICA DEL ENTRENAMIENTO CON MODIFICADORES AVANZADOS (DATA)
// ==========================================================================
function iniciarEntrenamiento() {
    const inputVelocidad = document.getElementById('tiempo-cambio');
    const display = document.getElementById('display');
    const btnIniciar = document.getElementById('btnIniciar');
    const btnDetener = document.getElementById('btnDetener');
    
    btnIniciar.classList.add('oculto');
    btnDetener.classList.remove('oculto');
    inputVelocidad.disabled = true;
    toggleInputsModificadores(true);

    resetearPantallaEntrenamiento();
    enEjecucion = true;
    
    let cuentaAcomodo = 3;
    display.innerText = cuentaAcomodo;

    const temporizadorInicial = setInterval(() => {
        cuentaAcomodo--;
        if (cuentaAcomodo > 0) {
            display.innerText = cuentaAcomodo;
        } else {
            clearInterval(temporizadorInicial);
            bucleRafaga();
        }
    }, 1000);
}

function bucleRafaga() {
    if (!enEjecucion) return;

    const inputVelocidad = document.getElementById('tiempo-cambio');
    const chkImpredecible = document.getElementById('chk-impredecible').checked;
    const chkSupermutante = document.getElementById('chk-supermutante').checked;
    
    ejecutarCicloRafaga();

    let proximoTiempoMs = parseFloat(inputVelocidad.value) * 1000;

    if (chkSupermutante) {
        let reduccion = proximoTiempoMs * (conteoEstimulos * 0.06);
        proximoTiempoMs = Math.max(400, proximoTiempoMs - reduccion);
    }

    if (chkImpredecible) {
        let variacion = (Math.random() * proximoTiempoMs) - (proximoTiempoMs / 2);
        proximoTiempoMs = Math.max(400, proximoTiempoMs + variacion);
    }

    temporizadorRafaga = setTimeout(bucleRafaga, proximoTiempoMs);
}

function ejecutarCicloRafaga() {
    const display = document.getElementById('display');
    const pantalla = document.getElementById('pantalla');
    const txtContador = document.getElementById('contador-estimulos');
    
    const chkVoz = document.getElementById('chk-voz').checked;
    const chkFintas = document.getElementById('chk-fintas').checked;
    const chkEstatica = document.getElementById('chk-estatica').checked;

    conteoEstimulos++;
    txtContador.innerText = conteoEstimulos;

    const indiceAleatorio = Math.floor(Math.random() * direcciones.length);
    const direccionSuerte = direcciones[indiceAleatorio];
    direccionActual = direccionSuerte; 

    if (chkEstatica) {
        display.className = "flecha";
        display.innerText = "???";
        pantalla.className = "pantalla-flash flash-estatica";
        if (chkVoz) decirTexto(direccionSuerte);
        return;
    }

    if (chkFintas && Math.random() < 0.20) {
        display.className = "flecha";
        display.innerText = "X";
        pantalla.className = "pantalla-flash flash-finta";
        direccionActual = "FINTA"; // Evita que cualquier flecha sea válida durante la finta
        if (chkVoz) decirTexto("Finta");
        return;
    }

    display.className = "flecha";
    display.innerText = flechas[direccionSuerte];
    pantalla.className = "pantalla-flash flash-" + direccionSuerte.toLowerCase();

    if (chkVoz) decirTexto(direccionSuerte);
}

function decirTexto(texto) {
    window.speechSynthesis.cancel();
    const mensaje = new SpeechSynthesisUtterance(texto.toLowerCase());
    mensaje.lang = 'es-ES';
    mensaje.rate = 1.4; 
    window.speechSynthesis.speak(mensaje);
}

function toggleInputsModificadores(deshabilitar) {
    document.getElementById('chk-impredecible').disabled = deshabilitar;
    document.getElementById('chk-voz').disabled = deshabilitar;
    document.getElementById('chk-fintas').disabled = deshabilitar;
    document.getElementById('chk-estatica').disabled = deshabilitar;
    document.getElementById('chk-supermutante').disabled = deshabilitar;
}

function detenerEntrenamiento() {
    enEjecucion = false;
    clearTimeout(temporizadorRafaga);
    window.speechSynthesis.cancel();
    
    const btnIniciar = document.getElementById('btnIniciar');
    const btnDetener = document.getElementById('btnDetener');
    document.getElementById('tiempo-cambio').disabled = false;
    toggleInputsModificadores(false);

    if(btnDetener) btnDetener.classList.add('oculto');
    if(btnIniciar) btnIniciar.classList.remove('oculto');

    setTimeout(() => {
        mostrarModal(
            "PROTOCOLO DETENIDO", 
            `CICLO TERMINADO. SE TRANSMITIERON UN TOTAL DE ${conteoEstimulos} ESTÍMULOS DE COORDINACIÓN MORFOLÓGICA. DECLARE SUS RESULTADOS:`, 
            "entrada"
        );
    }, 200);
}

function detenerEntrenamientoSilencioso() {
    enEjecucion = false;
    clearTimeout(temporizadorRafaga);
    window.speechSynthesis.cancel();
    toggleInputsModificadores(false);
    
    const modal = document.getElementById('pipboy-modal');
    if(modal) modal.classList.add('modal-oculto');
    
    const btnIniciar = document.getElementById('btnIniciar');
    const btnDetener = document.getElementById('btnDetener');
    const inputVelocidad = document.getElementById('tiempo-cambio');
    if(btnIniciar && btnDetener && inputVelocidad) {
        btnDetener.classList.add('oculto');
        btnIniciar.classList.remove('oculto');
        inputVelocidad.disabled = false;
    }
}

// ==========================================================================
// 4. LÓGICA EXCLUSIVA DEL MODO COMPETITIVO (ARCADE)
// ==========================================================================
function iniciarJuegoArcade() {
    juegoArcadeEnCurso = true;
    vidasArcade = 4;
    puntosArcade = 0;
    velocidadArcadeActual = 2000;
    
    document.getElementById('arcade-puntos').innerText = "0";
    document.getElementById('btnIniciarArcade').classList.add('oculto');
    document.getElementById('btnDetenerArcade').classList.remove('oculto');
    
    actualizarDibujoSalud();
    bucleMotorArcade();
}

function bucleMotorArcade() {
    if (!juegoArcadeEnCurso) return;

    const pantalla = document.getElementById('pantalla-arcade');
    const display = document.getElementById('display-arcade');

    pantalla.className = "pantalla-flash";

    const suerte = direcciones[Math.floor(Math.random() * direcciones.length)];
    direccionArcadeActual = suerte;

    display.innerHTML = `<span class="flecha">${flechas[suerte]}</span>`;
    pantalla.classList.add(`flash-${suerte.toLowerCase()}`);

    temporizadorArcadeLoop = setTimeout(() => {
        recibirDañoArcade();
    }, velocidadArcadeActual);
}

function recibirDañoArcade() {
    if (!juegoArcadeEnCurso) return;
    
    vidasArcade--;
    actualizarDibujoSalud();
    reproducirEfectoEstaticaCorta(); // Feedback acústico de error
    
    const monitor = document.querySelector('.monitor-salud-bunker');
    if(monitor) {
        monitor.classList.add('flash-mutilacion');
        setTimeout(() => monitor.classList.remove('flash-mutilacion'), 600);
    }

    if (vidasArcade <= 0) {
        if (puntosArcade > recordArcade) {
            recordArcade = puntosArcade;
            document.getElementById('arcade-record').innerText = recordArcade + " ACIERTOS";
        }
        detenerJuegoArcade();
        mostrarModal("CRITICAL FAILURE", "EL SUJETO EXPERIMENTÓ UNA MUTILACIÓN TOTAL DE EXTREMIDADES. PROTOCOLO CAÍDO. PUNTUACIÓN DE COMBATE: " + puntosArcade);
    } else {
        clearTimeout(temporizadorArcadeLoop);
        bucleMotorArcade();
    }
}

function actualizarDibujoSalud() {
    const contenedorAscii = document.getElementById('vault-boy-status');
    const txtRegistro = document.getElementById('registro-mutilaciones');
    if(!contenedorAscii || !txtRegistro) return;

    const estadosMuñeco = {
        4: `\n   (o.o)  \n   / | \\ \n    / \\  \n`,
        3: `\n   (o.x)  \n     | \\ \n    / \\  \n`, 
        2: `\n   (x.x)  \n     |   \n    / \\  \n`, 
        1: `\n   (X.X)  \n     |   \n      \\  \n`, 
        0: `\n   (†.†)  \n     |   \n         \n`  
    };

    const mensajesDaño = {
        4: "SISTEMA INTEGRAL ÓPTIMO",
        3: "ALERTA: BRAZO IZQUIERDO MUTILADO",
        2: "CRÍTICO: AMBOS BRAZOS INOPERATIVOS",
        1: "EVACUAR: TRAUMA EN EXTREMIDADES INFERIORES",
        0: "SISTEMA CAÍDO - VAULT BOY INERTE"
    };

    contenedorAscii.innerText = estadosMuñeco[vidasArcade];
    txtRegistro.innerText = mensajesDaño[vidasArcade];
}

function detenerJuegoArcade() {
    juegoArcadeEnCurso = false;
    clearTimeout(temporizadorArcadeLoop);
    
    const btnIni = document.getElementById('btnIniciarArcade');
    const btnDet = document.getElementById('btnDetenerArcade');
    const disp = document.getElementById('display-arcade');
    const pant = document.getElementById('pantalla-arcade');

    if(btnIni) btnIni.classList.remove('oculto');
    if(btnDet) btnDet.classList.add('oculto');
    if(disp) disp.innerText = "SISTEMA LISTO";
    if(pant) pant.className = "pantalla-flash";
}

// ==========================================================================
// 5. CAPTURADOR DE TECLADO UNIFICADO (MANEJA DATA Y ARCADE POR SEPARADO)
// ==========================================================================
document.addEventListener('keydown', function(evento) {
    let teclaPresionada = "";
    if (evento.key === "ArrowUp" || evento.key.toLowerCase() === "w") teclaPresionada = "ARRIBA";
    if (evento.key === "ArrowDown" || evento.key.toLowerCase() === "s") teclaPresionada = "ABAJO";
    if (evento.key === "ArrowLeft" || evento.key.toLowerCase() === "a") teclaPresionada = "IZQUIERDA";
    if (evento.key === "ArrowRight" || evento.key.toLowerCase() === "d") teclaPresionada = "DERECHA";

    if (teclaPresionada !== "") {
        // EN MODO ARCADE COMPETITIVO
        if (juegoArcadeEnCurso && modoActualActivo === 'arcade') {
            evento.preventDefault();
            if (teclaPresionada === direccionArcadeActual) {
                puntosArcade++;
                document.getElementById('arcade-puntos').innerText = puntosArcade;
                
                if (puntosArcade % 5 === 0 && velocidadArcadeActual > 500) {
                    velocidadArcadeActual -= 150; // Aceleración fluida cada 5 aciertos
                }
                clearTimeout(temporizadorArcadeLoop);
                bucleMotorArcade(); 
            } else {
                recibirDañoArcade();
            }
        }
        
        // EN MODO ENTRENAMIENTO DE RESPUESTA INTERACTIVA RÁPIDA (OPCIONAL)
        else if (enEjecucion && modoActualActivo === 'entrenamiento') {
            evento.preventDefault();
            if (teclaPresionada === direccionActual) {
                clearTimeout(temporizadorRafaga);
                bucleRafaga(); 
            } else {
                // Penalización en DATA: Te cambia de estímulo inmediatamente e introduce ruido analógico
                reproducirEfectoEstaticaCorta();
                clearTimeout(temporizadorRafaga);
                bucleRafaga();
            }
        }
    }
});

// ==========================================================================
// 6. CONTROL DEL SISTEMA DE DIÁLOGO MODAL (INTERFAZ PROPIA)
// ==========================================================================
let modoModalActivo = "alerta"; 

function mostrarModal(titulo, texto, modo = "alerta") {
    modoModalActivo = modo;
    document.getElementById('modal-titulo').innerText = `> ${titulo}_`;
    document.getElementById('modal-texto').innerText = texto;
    
    const zonaEntrada = document.getElementById('modal-entrada-zona');
    const inputModal = document.getElementById('modal-input');
    
    if (modo === "entrada") {
        zonaEntrada.classList.remove('oculto');
        inputModal.value = "0";
        inputModal.max = conteoEstimulos;
    } else {
        zonaEntrada.classList.add('oculto');
    }
    
    document.getElementById('pipboy-modal').classList.remove('modal-oculto');
}

function aceptarModal() {
    const inputModal = document.getElementById('modal-input');
    document.getElementById('pipboy-modal').classList.add('modal-oculto');
    
    if (modoModalActivo === "entrada") {
        let aciertos = parseInt(inputModal.value);

        if (!isNaN(aciertos) && aciertos >= 0) {
            if (aciertos > conteoEstimulos) {
                mostrarModal("FALLO DE SISTEMA", "ERROR: LOS ACIERTOS DECLARADOS EXCEDEN EL ÍNDICE DE ESTÍMULOS LANZADOS.");
                resetearPantallaEntrenamiento();
                return;
            }
            
            if (aciertos > recordMaximo) {
                recordMaximo = aciertos;
                document.getElementById('record-maximo').innerText = `${recordMaximo} ACIERTOS (¡MÁXIMO HISTÓRICO!)`;
                mostrarModal("EFICIENCIA INCREMENTADA", `NUEVO RÉCORD REGISTRADO EN EL SISTEMA ROBCO: ${recordMaximo} UNIDADES.`);
            } else {
                mostrarModal("EVALUACIÓN COMPLETADA", `REPORTE DE RENDIMIENTO: ${aciertos}/${conteoEstimulos} IMPULSOS COMPLETADOS EXCELENTEMENTE.`);
            }
        } else {
            resetearPantallaEntrenamiento();
        }
    } else {
        resetearPantallaEntrenamiento();
    }
}

// ==========================================================================
// 7. EFECTOS DE AUDIO NATIVOS Y CONEXIÓN DE RADIO DE DIAL
// ==========================================================================
function reproducirClickRetro() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        
        const ctx = (audioCtx) ? audioCtx : new AudioContext();
        
        const oscilador = ctx.createOscillator();
        const nodoVolumen = ctx.createGain();
        
        oscilador.type = 'sine';
        oscilador.frequency.setValueAtTime(580, ctx.currentTime);
        nodoVolumen.gain.setValueAtTime(0.12, ctx.currentTime);
        nodoVolumen.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.03);
        
        oscilador.connect(nodoVolumen);
        nodoVolumen.connect(ctx.destination);
        oscilador.start();
        oscilador.stop(ctx.currentTime + 0.03);
    } catch(e) {
        console.log("Audio bloqueado temporalmente por el navegador.");
    }
}

function inicializarContextoAudio() {
    if (audioCtx) {
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();

    const reproductorHtml = document.getElementById('pipboy-audio-player');
    fuenteAudio = audioCtx.createMediaElementSource(reproductorHtml);

    filtroRadio = audioCtx.createBiquadFilter();
    filtroRadio.type = 'bandpass';
    filtroRadio.frequency.value = 1400; 
    filtroRadio.Q.value = 1.4; 

    fuenteAudio.connect(filtroRadio);
    filtroRadio.connect(audioCtx.destination);
}

function sintonizarEstacion(emisora) {
    inicializarContextoAudio();
    if(temporizadorMorse) clearInterval(temporizadorMorse);
    
    const reproductorHtml = document.getElementById('pipboy-audio-player');
    const txtDial = document.getElementById('radio-dial');
    const txtEstacion = document.getElementById('radio-estacion');
    const ondaBox = document.getElementById('onda-box');

    reproducirEfectoEstaticaCorta();
    ondaBox.className = "radio-onda-box onda-activa";

    if (emisora === 'morse') {
        reproductorHtml.pause();
        txtDial.innerText = "88.1 AM";
        txtEstacion.innerText = "TRANSMISIÓN DE AUXILIO MILITAR COLEGIO 7 ESTRELLAS";
        
        temporizadorMorse = setInterval(() => {
            if (audioCtx) {
                let osc = audioCtx.createOscillator();
                let gain = audioCtx.createGain();
                osc.frequency.setValueAtTime(880, audioCtx.currentTime);
                gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.15);
                osc.connect(gain); gain.connect(audioCtx.destination);
                osc.start(); osc.stop(audioCtx.currentTime + 0.15);
            }
        }, 400);
        return;
    }

    if(estacionesUrl[emisora]) {
        try {
            reproductorHtml.src = estacionesUrl[emisora];
            reproductorHtml.load();
            
            let playPromise = reproductorHtml.play();
            if (playPromise !== undefined) {
                playPromise.then(() => {
                    if(emisora === 'diamond') {
                        txtDial.innerText = "98.7 FM";
                        txtEstacion.innerText = "DIAMOND CITY RADIO - CANCIONES DEL YERMO";
                    } else {
                        txtDial.innerText = "101.3 FM";
                        txtEstacion.innerText = "RADIO ENCLAVE - AUDIO DE AMBIENTACIÓN POST-NUCLEAR";
                    }
                }).catch(error => {
                    txtEstacion.innerText = "SEÑAL DEBIL. INTENTE SINTONIZAR DE NUEVO.";
                });
            }
        } catch(e) {
            txtEstacion.innerText = "ERROR DE RECEPTOR HERTZIANO.";
        }
    }
}

function reproducirEfectoEstaticaCorta() {
    try {
        inicializarContextoAudio();
        if(!audioCtx) return;
        
        let bufferSize = audioCtx.sampleRate * 0.18; 
        let buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        let data = buffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1; 
        }

        let ruidoNode = audioCtx.createBufferSource();
        ruidoNode.buffer = buffer;
        
        let gainEstática = audioCtx.createGain();
        gainEstática.gain.setValueAtTime(0.05, audioCtx.currentTime);
        
        ruidoNode.connect(gainEstática);
        gainEstática.connect(audioCtx.destination);
        ruidoNode.start();
    } catch(e) {
        console.log("No se pudo reproducir la estática.");
    }
}

function apagarRadio() {
    if(temporizadorMorse) clearInterval(temporizadorMorse);
    const reproductorHtml = document.getElementById('pipboy-audio-player');
    if(reproductorHtml) reproductorHtml.pause();
    
    document.getElementById('radio-dial').innerText = "OFF";
    document.getElementById('radio-estacion').innerText = "SISTEMA DE AUDIO EN REPOSO";
    document.getElementById('onda-box').className = "radio-onda-box";
    reproducirEfectoEstaticaCorta();
}

// ESCUCHA DE INTERRUPTORES Y CLICKS MECÁNICOS
document.addEventListener('click', function(evento) {
    if (evento.target.closest('button') || evento.target.classList.contains('nav-tab')) {
        reproducirClickRetro();
    }
});

// ==========================================================================
// 8. CONTROL DE PANTALLA COMPLETA NATIVA (FULLSCREEN API)
// ==========================================================================
function toggleFullscreen() {
    const btn = document.querySelector('.btn-fullscreen');
    if(!btn) return;
    
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen();
        } else if (document.documentElement.webkitRequestFullscreen) {
            document.documentElement.webkitRequestFullscreen();
        }
        btn.innerText = "[ SALIR DE FULLSCREEN ]";
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        }
        btn.innerText = "[ MODO FULLSCREEN ]";
    }
}

document.addEventListener('fullscreenchange', actualizarTextoBotonFullscreen);
document.addEventListener('webkitfullscreenchange', actualizarTextoBotonFullscreen);

function actualizarTextoBotonFullscreen() {
    const btn = document.querySelector('.btn-fullscreen');
    if (btn && !document.fullscreenElement && !document.webkitFullscreenElement) {
        btn.innerText = "[ MODO FULLSCREEN ]";
    }
}