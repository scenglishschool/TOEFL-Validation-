let enlaceQRActual = "";

const cliente = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const $ = id => document.getElementById(id);

let registros = [];
let folioEditando = null;

const ADMIN_UID =
    "736f759e-cbe3-4543-8a2e-9a347eb00e13";

$("loginForm").addEventListener("submit", async e => {
    e.preventDefault();

    $("mensaje").textContent = "Conectando...";

    const { data, error } =
        await cliente.auth.signInWithPassword({
            email: $("email").value,
            password: $("password").value
        });

    if (error) {
        $("mensaje").textContent = error.message;
        return;
    }

    if (data.user.id !== ADMIN_UID) {
        await cliente.auth.signOut();
        $("mensaje").textContent = "Acceso no autorizado.";
        return;
    }

    $("loginForm").reset();
    $("mensaje").textContent = "";
    $("login").hidden = true;
    $("panel").hidden = false;

    await cargarRegistros();
});

async function cargarRegistros() {

    $("estado").textContent = "Consultando...";
    $("estado").className = "";

    const { data, error } = await cliente
       .from("resultados_demo")
.select("id, folio, nombre, listening, structure, reading, fecha_evaluacion, token_compartir, compartir_activo, nacionalidad, idioma_nativo, es_prueba")
        .order("folio");

    if (error) {
        registros = [];
        $("cantidad").textContent = "0";
        mostrarRegistros([]);
        $("estado").textContent = "Error de conexión";
        return;
    }

    registros = data;

    $("cantidad").textContent = registros.length;
    $("estado").textContent = "Conectado";
    $("estado").className = "green";

    filtrarRegistros();
}

function mostrarRegistros(lista) {

    const tabla = $("resultados");

    tabla.replaceChildren();

    lista.forEach(registro => {

        const fila = document.createElement("tr");

      const total = Math.round(
    (
        registro.listening +
        registro.structure +
        registro.reading
    ) * 10 / 3
);

const valores = [
    registro.folio,
    registro.nombre + (registro.es_prueba ? " [DEMO]" : ""),
    registro.listening,
    registro.structure,
    registro.reading,
    total,
    registro.fecha_evaluacion
];

        valores.forEach(valor => {
            const celda = document.createElement("td");
            celda.textContent = valor ?? "";
            fila.appendChild(celda);
        });

const acciones = document.createElement("td");
acciones.className = "acciones";

// Botón Visualizar
const visualizar = document.createElement("button");
visualizar.textContent = "Visualizar";
visualizar.className = "btn-visualizar";
const btnQR = document.createElement("button");

btnQR.textContent = "QR";
btnQR.className = "btn-qr";
btnQR.type = "button";

btnQR.addEventListener("click", () => {
    generarQR(registro);
});
visualizar.addEventListener("click", () => {
    visualizarRegistro(registro);
});

// Botón Editar
const editar = document.createElement("button");
editar.textContent = "Editar";
editar.className = "btn-editar";

editar.addEventListener("click", () => {
    editarRegistro(registro);
});

// Botón Eliminar
const eliminar = document.createElement("button");
eliminar.textContent = "Eliminar";
eliminar.className = "btn-eliminar";

eliminar.addEventListener("click", () => {
    eliminarRegistro(registro.folio);
});

// Agregar los tres botones
acciones.appendChild(visualizar);
acciones.appendChild(editar);
acciones.appendChild(eliminar);
acciones.appendChild(btnQR);

fila.appendChild(acciones);
tabla.appendChild(fila);

    });
}

function filtrarRegistros() {

    const texto = $("buscar").value.toLowerCase();

    const filtrados = registros.filter(r =>
        r.nombre.toLowerCase().includes(texto) ||
        r.folio.toLowerCase().includes(texto)
    );

    mostrarRegistros(filtrados);
}

$("buscar").addEventListener("input", filtrarRegistros);

$("consultar").addEventListener("click", cargarRegistros);

$("salir").addEventListener("click", async () => {

    const { error } = await cliente.auth.signOut();

    if (error) {
        $("estado").textContent = "Error al cerrar sesión";
        return;
    }

    registros = [];
    $("registroForm").reset();
    folioEditando = null;
    $("formularioNuevo").hidden = true;
    $("modalQR").hidden = true;
    enlaceQRActual = "";

    $("resultados").replaceChildren();
    $("cantidad").textContent = "0";
    $("buscar").value = "";
    $("panel").hidden = true;
    $("login").hidden = false;
    $("mensaje").textContent = "";
});

$("nuevo").addEventListener("click", () => {
    $("registroForm").reset();
    folioEditando = null;
    $("nuevoFolio").readOnly = false;
    $("formularioNuevo").querySelector("h2").textContent = "Nuevo registro de evaluación";
    $("formularioNuevo").hidden = false;
    $("mensajeRegistro").textContent = "";
});

$("cancelarNuevo").addEventListener("click", () => {
    $("formularioNuevo").hidden = true;
    $("registroForm").reset();
    folioEditando = null;

$("nuevoFolio").readOnly = false;

$("formularioNuevo").querySelector("h2")
    .textContent = "Nuevo registro de evaluación";
});

const formularioRegistro = $("registroForm");
let guardandoRegistro = false;

formularioRegistro.addEventListener("invalid", e => {
    $("mensajeRegistro").style.color = "red";
    $("mensajeRegistro").textContent = e.target.validationMessage || "Revisa los campos del formulario.";
}, true);

formularioRegistro.addEventListener("submit", async e => {
    e.preventDefault();
    if (guardandoRegistro) return;
    const mensaje = $("mensajeRegistro");
    const boton = e.submitter;
    const registro = {
        folio: $("nuevoFolio").value.trim(),
        nombre: $("nuevoNombre").value.trim(),
        nacionalidad: $("nuevaNacionalidad").value.trim(),
        idioma_nativo: $("nuevoIdioma").value.trim(),
        es_prueba: false,
        listening: Number($("nuevoListening").value),
        structure: Number($("nuevoStructure").value),
        reading: Number($("nuevoReading").value),
        fecha_evaluacion: $("nuevaFecha").value
    };
    mensaje.style.color = "red";
    if (!/^[0-9]+$/.test(registro.folio) || !registro.nombre || !registro.nacionalidad || !registro.idioma_nativo || !registro.fecha_evaluacion) {
        mensaje.textContent = "Revisa los campos obligatorios.";
        return;
    }
    if (![[registro.listening, 68], [registro.structure, 68], [registro.reading, 67]].every(([v, max]) => Number.isInteger(v) && v >= 31 && v <= max)) {
        mensaje.textContent = "Puntuaciones fuera del rango permitido.";
        return;
    }
    const editando = folioEditando !== null;
    if (!editando && !confirm("¿La evaluación es real y el alumno autorizó compartir sus resultados mediante QR?")) {
        mensaje.textContent = "Registro cancelado.";
        return;
    }
    guardandoRegistro = true;
    if (boton) boton.disabled = true;
    mensaje.style.color = "#102e50";
    mensaje.textContent = "Guardando...";
    try {
        const respuesta = editando
            ? await cliente.from("resultados_demo").update(registro).eq("folio", folioEditando).select("folio").single()
            : await cliente.from("resultados_demo").insert({...registro, compartir_activo: true}).select("folio").single();
        if (respuesta.error || !respuesta.data) {
            throw new Error(respuesta.error?.message || "No se confirmó el guardado.");
        }
        formularioRegistro.reset();
        folioEditando = null;
        $("nuevoFolio").readOnly = false;
        $("formularioNuevo").querySelector("h2").textContent = "Nuevo registro de evaluación";
        $("formularioNuevo").hidden = true;
        alert("Evaluación guardada correctamente.");
        await cargarRegistros();
    } catch (error) {
        mensaje.style.color = "red";
        mensaje.textContent = "Error: " + error.message;
        console.error("Error al guardar:", error.message);
    } finally {
        guardandoRegistro = false;
        if (boton) boton.disabled = false;
    }
});

async function eliminarRegistro(folio) {



    const confirmar = confirm(
        "¿Deseas eliminar el registro " +
        folio + "?\n\nEsta acción no se puede deshacer."
    );

    if (!confirmar) {
        return;
    }

    const { data, error } = await cliente
        .from("resultados_demo")
        .delete()
        .eq("folio", folio)
        .select("folio");

    if (error) {
        alert("Error al eliminar: " + error.message);
        return;
    }

    if (!data || data.length === 0) {
        alert("No se pudo eliminar el registro.");
        return;
    }

    alert("Registro eliminado correctamente.");

    await cargarRegistros();
}

function editarRegistro(registro) {

    if (registro.es_prueba || registro.folio.startsWith("DEMO-")) {
        alert("Los registros ficticios anteriores solo se pueden consultar o eliminar.");
        return;
    }

    folioEditando = registro.folio;

    $("nuevoFolio").value = registro.folio;
    $("nuevoFolio").readOnly = true;

    $("nuevoNombre").value = registro.nombre;
    $("nuevaNacionalidad").value = registro.nacionalidad || "";
    $("nuevoIdioma").value = registro.idioma_nativo || "";
    $("nuevoListening").value = registro.listening;
    $("nuevoStructure").value = registro.structure;
    $("nuevoReading").value = registro.reading;
    $("nuevaFecha").value = registro.fecha_evaluacion;

    $("formularioNuevo").hidden = false;

    $("formularioNuevo").querySelector("h2")
        .textContent = "Editar registro de evaluación";

    $("mensajeRegistro").textContent = "";

    $("formularioNuevo").scrollIntoView({
        behavior: "smooth"
    });
}

function visualizarRegistro(registro) {
    $("avisoAdmin").hidden = !(registro.es_prueba || registro.folio.startsWith("DEMO-"));

    const total = Math.round(
        (
            registro.listening +
            registro.structure +
            registro.reading
        ) * 10 / 3
    );

    const datos = [
        ["Student Number", registro.folio],
        ["Name", registro.nombre],
        ["Native Country", registro.nacionalidad || "Not specified"],
        ["Native Language", registro.idioma_nativo || "Not specified"],
        ["Listening Comprehension", registro.listening],
        ["Structure and Written Expression", registro.structure],
        ["Reading Comprehension", registro.reading],
        ["Total Score", total],
        ["Evaluation Date", registro.fecha_evaluacion]
    ];

    const tabla = $("datosIndividuales");

    tabla.replaceChildren();

    datos.forEach(([titulo, valor]) => {

        const fila = document.createElement("tr");
        const etiqueta = document.createElement("td");
        const contenido = document.createElement("td");

        etiqueta.textContent = titulo;
        contenido.textContent = valor;

        if (titulo === "Total Score") {
            fila.className = "fila-total";
        }

        fila.appendChild(etiqueta);
        fila.appendChild(contenido);
        tabla.appendChild(fila);

    });

    $("ventanaResultado").showModal();
}

$("cerrarResultado").addEventListener("click", () => {
    $("ventanaResultado").close();
});
document.addEventListener("DOMContentLoaded", () => {

    const botonCerrarQR = document.getElementById("cerrarQR");

    if (botonCerrarQR) {
        botonCerrarQR.addEventListener("click", () => {
            document.getElementById("modalQR").hidden = true;
        });
    }

});
function generarQR(registro) {

    const contenedor = document.getElementById("codigoQR");

    contenedor.replaceChildren();

    document.getElementById("folioQR").textContent =
        "Folio: " + registro.folio;

    if (!registro.token_compartir) {
    alert("El registro no tiene un token asignado.");
    return;
}

if (!registro.compartir_activo) {
    alert("El acceso compartido está desactivado.");
    return;
}

const enlace = new URL(
    "https://urirko45chicho-boop.github.io/TOEFL-Validation-/reporte.html"
);

enlace.searchParams.set("token", registro.token_compartir);

enlaceQRActual = enlace.href;

    new QRCode(contenedor, {
        text: enlaceQRActual,
        width: 220,
        height: 220,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });

    document.getElementById("modalQR").hidden = false;
}
document.addEventListener("click", async (event) => {

    if (event.target.id === "descargarQR") {

        const canvas = document.querySelector("#codigoQR canvas");

        if (!canvas) {
            alert("No se encontró el código QR");
            return;
        }

        const enlace = document.createElement("a");

        enlace.href = canvas.toDataURL("image/png");
        enlace.download = "QR-Reporte.png";

        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
    }

    if (event.target.id === "copiarEnlaceQR") {

        if (!enlaceQRActual) {
            alert("No hay un enlace generado");
            return;
        }

        try {
            await navigator.clipboard.writeText(enlaceQRActual);
            alert("Enlace copiado correctamente");
        } catch (error) {
            prompt("Copia el siguiente enlace:", enlaceQRActual);
        }
    }

});