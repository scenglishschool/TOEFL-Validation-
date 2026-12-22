
const cliente = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const $ = id => document.getElementById(id);

let registros = [];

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
        .select("folio,nombre,listening,structure,reading,fecha_evaluacion")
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

    const { error } = await cliente
        .from("resultados_demo")
        .insert(registro);

    if (error) {
        $("mensajeRegistro").style.color = "red";
        $("mensajeRegistro").textContent = error.message;
        return;
    }

    $("registroForm").reset();
    $("formularioNuevo").hidden = true;

    await cargarRegistros();
});
