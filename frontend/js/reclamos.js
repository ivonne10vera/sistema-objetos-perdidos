const OBJETOS_URL = `${API_BASE}/objetos`;
const RECLAMOS_URL = `${API_BASE}/reclamos/solicitudes`;

document.addEventListener("DOMContentLoaded", () => {
    cargarReclamables();

    document.getElementById("formReclamo").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("btnReclamo");
        const btnOriginal = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span> Enviando...';

        const datos = {
            id_objeto: parseInt(document.getElementById("id_objeto").value),
            justificacion: document.getElementById("justificacion").value.trim(),
        };

        const token = getToken();
        if (!token) {
            showAlert("alerta", "Debes iniciar sesión para enviar una solicitud de reclamo.", "warning");
            btn.disabled = false;
            btn.innerHTML = btnOriginal;
            return;
        }

        try {
            const respuesta = await fetch(RECLAMOS_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(datos),
            });
            const resultado = await respuesta.json();

            if (respuesta.ok) {
                showAlert("alerta", "Solicitud de reclamo enviada con éxito.", "success");
                document.getElementById("formReclamo").reset();
            } else {
                showAlert("alerta", resultado.mensaje || "Error al enviar la solicitud", "danger");
            }
        } catch (error) {
            showAlert("alerta", "No se pudo conectar con el servidor.", "danger");
            console.error(error);
        } finally {
            btn.disabled = false;
            btn.innerHTML = btnOriginal;
        }
    });
});

async function cargarReclamables() {
    const tbody = document.getElementById("tablaReclamables");
    try {
        const respuesta = await fetch(`${OBJETOS_URL}?estado=encontrado`);
        if (!respuesta.ok) throw new Error("No se pudieron cargar objetos");
        const objetos = await respuesta.json();

        if (objetos.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted">No hay objetos disponibles para reclamar</td></tr>';
            return;
        }

        tbody.innerHTML = objetos.map((o) => `
            <tr>
                <td class="fw-semibold">${o.titulo}</td>
                <td>${o.lugar}</td>
                <td>${o.fecha ? new Date(o.fecha).toLocaleDateString("es-ES") : "-"}</td>
            </tr>
        `).join("");
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted">Error al cargar objetos</td></tr>';
        console.error(error);
    }
}
