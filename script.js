// Arreglo temporal para simular la base de datos visualmente mientras se envía al servidor
let registrosLocales = [];

// Listener para actualizar el texto al lado del toggle visualmente
document.getElementById('dominio').addEventListener('change', function() {
    const texto = document.getElementById('dominioTexto');
    texto.textContent = this.checked ? "Sí (Verdadero)" : "No (Falso)";
    texto.style.color = this.checked ? "var(--primary-color)" : "#666";
});

// Listener principal para el envío del formulario
document.getElementById('registroForm').addEventListener('submit', function(e) {
    e.preventDefault(); // Evita que la página se recargue

    // Obtener valores de los campos y convertirlos a MAYÚSCULAS donde corresponde
    const agente = document.getElementById('agente').value.trim().toUpperCase();
    const origen = document.querySelector('input[name="origen"]:checked').value; // CHAT o REDES
    const folioInput = document.getElementById('folio').value.trim();
    const curp = document.getElementById('curp').value.trim().toUpperCase();
    const nombre = document.getElementById('nombre').value.trim().toUpperCase();
    const correo = document.getElementById('correo').value.trim();
    const respuesta = document.getElementById('respuesta').value;
    const dominio = document.getElementById('dominio').checked; // Booleano: true o false

    // 1. Validación estricta de Agente Responsable
    if (!agente) {
        alert("⚠️ ADVERTENCIA: El campo 'Agente Responsable' está vacío. No se puede proceder sin un responsable asignado.");
        document.getElementById('agente').focus();
        return;
    }

    // 2. Validación estricta de Correo
    if (!correo) {
        alert("⚠️ ADVERTENCIA: No se ha ingresado un correo electrónico. Es imposible enviar la notificación al ciudadano.");
        document.getElementById('correo').focus();
        return;
    }

    // 3. Validación General de los datos del ciudadano
    if (!folioInput || !curp || !nombre || !respuesta) {
        alert("❌ ERROR: Todos los campos del ciudadano deben estar llenos para realizar el registro.");
        return;
    }

    // Formateo automático del folio según el origen seleccionado
    const folioFinal = origen === 'CHAT' ? `CHAT-${folioInput}` : `ACTLLAVE-${folioInput}`;

    // Creación del objeto de registro listo para enviar a Google Apps Script
    const nuevoRegistro = {
        agente, 
        origen, // Enviamos si es CHAT o REDES para que el Script sepa en qué pestaña guardarlo
        folio: folioFinal, 
        curp, 
        nombre, 
        correo, 
        respuesta, 
        dominio
    };

// ====================================================================
    // 🌐 CONEXIÓN A GOOGLE APPS SCRIPT
    // ====================================================================
    const URL_APPS_SCRIPT = "https://script.google.com/macros/s/AKfycbw_5Y119mEuv-amBvEZ7NJaOr95suRpeicSgZwF0UqCQ0HSzMbhJ4ky-zmEtqwFyCII/exec";
    
    // Cambiamos el estado del botón para que el operador no dé doble clic
    const botonSubmit = document.querySelector('button[type="submit"]');
    const textoOriginalBoton = botonSubmit.textContent;
    botonSubmit.disabled = true;
    botonSubmit.textContent = "Procesando envío de correo...";

    // Petición al servidor (Backend)
    fetch(URL_APPS_SCRIPT, {
        method: 'POST',
        // Usamos text/plain para evitar bloqueos de seguridad (CORS preflight) en Google Drive
        headers: {
            "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(nuevoRegistro)
    })
    .then(response => response.json())
    .then(resultado => {
        if (resultado.estatus === "OK") {
            // Si todo salió bien, actualizamos la tabla en pantalla
            const registroTabla = { ...nuevoRegistro, fecha: new Date().toLocaleString() };
            registrosLocales.unshift(registroTabla);
            
            // LIMPIEZA MANUAL DEL FORMULARIO (Se borra todo EXCEPTO el Agente)
            document.getElementById('folio').value = '';
            document.getElementById('curp').value = '';
            document.getElementById('nombre').value = '';
            document.getElementById('correo').value = '';
            document.getElementById('respuesta').value = '';
            
            // Reiniciar el botón toggle de Otro Dominio a falso
            const toggleDominio = document.getElementById('dominio');
            toggleDominio.checked = false;
            toggleDominio.dispatchEvent(new Event('change')); 

            // Reiniciar el origen a 'CHAT' por defecto
            document.querySelector('input[name="origen"][value="CHAT"]').checked = true;
            
            actualizarTablaRecientes();
            
            alert(`✅ ¡Éxito! Correo enviado y registrado en la pestaña ${origen}.\nFolio generado: ${folioFinal}`);
        } else {
            alert(`❌ Error en el servidor al intentar guardar: ${resultado.mensaje}`);
        }
    })
    .catch(error => {
        console.error("Error en la petición fetch:", error);
        alert("❌ Error de red: No se pudo conectar con el servidor de correos. Verifica tu conexión a internet o la URL del script.");
    })
    .finally(() => {
        // Al terminar (sea éxito o error), restauramos el botón a la normalidad
        botonSubmit.disabled = false;
        botonSubmit.textContent = textoOriginalBoton;
    });
});

// Función para mostrar solo los últimos 10 registros
function actualizarTablaRecientes() {
    const tbody = document.querySelector('#tablaRecientes tbody');
    tbody.innerHTML = ''; 

    const ultimos10 = registrosLocales.slice(0, 10);

    ultimos10.forEach(reg => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${reg.folio}</td>
            <td>${reg.curp}</td>
            <td>${reg.correo}</td>
            <td>${reg.agente}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Función para la barra de búsqueda dinámica
function buscarRegistros() {
    const termino = document.getElementById('inputBusqueda').value.toLowerCase();
    const tbody = document.querySelector('#tablaConsulta tbody');
    tbody.innerHTML = '';

    if (!termino) {
        alert("Ingresa un Folio, CURP, Nombre o Correo para buscar.");
        return;
    }

    const resultados = registrosLocales.filter(reg => 
        reg.folio.toLowerCase().includes(termino) ||
        reg.curp.toLowerCase().includes(termino) ||
        reg.nombre.toLowerCase().includes(termino) ||
        reg.correo.toLowerCase().includes(termino)
    );

    if (resultados.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">No se encontraron resultados</td></tr>';
        return;
    }

    resultados.forEach(reg => {
        const tr = document.createElement('tr');
        const dominioTextoTabla = reg.dominio ? "Sí" : "No"; 
        
        tr.innerHTML = `
            <td>${reg.folio}</td>
            <td>${reg.curp}</td>
            <td>${reg.nombre}</td>
            <td>${reg.correo}</td>
            <td>${reg.respuesta} (Otro Dominio: ${dominioTextoTabla})</td>
            <td>${reg.agente}</td>
            <td>${reg.fecha}</td>
        `;
        tbody.appendChild(tr);
    });
}