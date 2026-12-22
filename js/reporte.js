const clienteReporte = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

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

    estado.textContent = "Consultando reporte DEMO...";

    const { data, error } = await clienteReporte.rpc(
        "consultar_reporte_demo",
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

    document.getElementById("total").textContent =
        Math.round(
            (registro.listening +
             registro.structure +
             registro.reading) * 10 / 3
        );

    document.getElementById("fecha").textContent =
        registro.fecha_evaluacion;

    estado.hidden = true;

    document.getElementById("reporteDatos").hidden = false;
}

cargarReporte();