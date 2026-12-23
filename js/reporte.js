
const clienteReporte = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Clasificación interna provisional
function calcularNivel(total) {

    if (total >= 627) {
        return {
            nivel: "C1",
            descripcion: "Advanced"
        };
    }

    if (total >= 543) {
        return {
            nivel: "B2",
            descripcion: "Upper Intermediate"
        };
    }

    if (total >= 433) {
        return {
            nivel: "B1",
            descripcion: "Intermediate"
        };
    }

    if (total >= 343) {
        return {
            nivel: "A2",
            descripcion: "Elementary"
        };
    }

    return {
        nivel: "—",
        descripcion: "Below assessment threshold"
    };
}

async function cargarReporte() {

    const estado = document.getElementById("estado");

    const parametros = new URLSearchParams(
        window.location.search
    );

    const token = parametros.get("token");

    if (!token) {
        estado.textContent =
            "No se ha proporcionado un acceso autorizado.";
        return;
    }

    estado.textContent = "Consultando resultados...";

    const { data, error } = await clienteReporte.rpc(
        "consultar_reporte",
        { p_token: token }
    );

    if (error || !data || data.length !== 1) {
        estado.textContent =
            "Reporte no disponible o acceso desactivado.";
        return;
    }

    const registro = data[0];

    document.getElementById("folio").textContent =
        registro.folio;

    document.getElementById("nombre").textContent =
        registro.nombre;

    document.getElementById("listening").textContent =
        registro.listening;

    document.getElementById("structure").textContent =
        registro.structure;

    document.getElementById("reading").textContent =
        registro.reading;

    // Calcular puntaje total
    const total = Math.round(
        (Number(registro.listening) +
         Number(registro.structure) +
         Number(registro.reading)) * 10 / 3
    );

    document.getElementById("total").textContent =
        total;

    // Calcular nivel estimado
    const resultadoNivel = calcularNivel(total);

    const elementoNivel =
        document.getElementById("nivel");

    const elementoDescripcion =
        document.getElementById("descripcionNivel");

    if (elementoNivel) {
        elementoNivel.textContent =
            resultadoNivel.nivel;
    }

    if (elementoDescripcion) {
        elementoDescripcion.textContent =
            resultadoNivel.descripcion;
    }

    document.getElementById("fecha").textContent =
        registro.fecha_evaluacion;
document.getElementById("nacionalidad").textContent =
    registro.nacionalidad || "Not specified";

document.getElementById("idiomaNativo").textContent =
    registro.idioma_nativo || "Not specified";

document.getElementById("avisoPrueba").hidden =
    registro.es_prueba === false;
    estado.hidden = true;

    document.getElementById("reporteDatos").hidden = false;
}

cargarReporte();
