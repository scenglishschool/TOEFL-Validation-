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
.select("id, folio, nombre, listening, structure, reading, fecha_evaluacion, token_compartir, compartir_activo")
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
    registro.nombre,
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

    $("resultados").replaceChildren();
    $("cantidad").textContent = "0";
    $("buscar").value = "";
    $("panel").hidden = true;
    $("login").hidden = false;
    $("mensaje").textContent = "";
});

$("nuevo").addEventListener("click", () => {
    $("formularioNuevo").hidden = false;
    $("mensajeRegistro").textContent = "";
});

$("cancelarNuevo").addEventListener("click", () => {
    $("formularioNuevo").hidden = true;
    $("registroForm").reset();
    folioEditando = null;

$("nuevoFolio").readOnly = false;

$("formularioNuevo").querySelector("h2")
    .textContent = "Nuevo registro de prueba";
});

$("registroForm").addEventListener("submit", async e => {

    e.preventDefault();

    const registro = {
        folio: $("nuevoFolio").value.trim(),
        nombre: $("nuevoNombre").value.trim(),
        listening: Number($("nuevoListening").value),
        structure: Number($("nuevoStructure").value),
        reading: Number($("nuevoReading").value),
        fecha_evaluacion: $("nuevaFecha").value
    };

    $("mensajeRegistro").textContent = "Guardando...";

    
let respuesta;

if (folioEditando !== null) {

    respuesta = await cliente
        .from("resultados_demo")
        .update(registro)
        .eq("folio", folioEditando)
        .select("folio")
        .single();

} else {

    respuesta = await cliente
        .from("resultados_demo")
        .insert(registro);

}

const { error } = respuesta;


    if (error) {
        $("mensajeRegistro").style.color = "red";
        $("mensajeRegistro").textContent = error.message;
        return;
    }

    $("registroForm").reset();
    folioEditando = null;

$("nuevoFolio").readOnly = false;

$("formularioNuevo").querySelector("h2")
    .textContent = "Nuevo registro de prueba";
    $("formularioNuevo").hidden = true;

    await cargarRegistros();
});

async function eliminarRegistro(folio) {

    if (!folio.startsWith("DEMO-")) {
        alert("Solo se permiten registros de demostración.");
        return;
    }

    const confirmar = confirm(
        "¿Deseas eliminar el registro de prueba " +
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

    alert("Registro de prueba eliminado correctamente.");

    await cargarRegistros();
}

function editarRegistro(registro) {

    if (!registro.folio.startsWith("DEMO-")) {
        return;
    }

    folioEditando = registro.folio;

    $("nuevoFolio").value = registro.folio;
    $("nuevoFolio").readOnly = true;

    $("nuevoNombre").value = registro.nombre;
    $("nuevoListening").value = registro.listening;
    $("nuevoStructure").value = registro.structure;
    $("nuevoReading").value = registro.reading;
    $("nuevaFecha").value = registro.fecha_evaluacion;

    $("formularioNuevo").hidden = false;

    $("formularioNuevo").querySelector("h2")
        .textContent = "Editar registro de prueba";

    $("mensajeRegistro").textContent = "";

    $("formularioNuevo").scrollIntoView({
        behavior: "smooth"
    });
}

function visualizarRegistro(registro) {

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

const enlace = new URL("reporte.html", window.location.href);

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
        enlace.download = "QR-DEMO.png";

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