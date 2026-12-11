const OBJETOS_URL = `${API_BASE}/objetos`;
const RECLAMOS_URL = `${API_BASE}/reclamos/solicitudes`;

document.addEventListener("DOMContentLoaded", () => {
    cargarReclamables();
    const usuario = JSON.parse(localStorage.getItem("usuario") || "null");
    if (usuario && usuario.rol === "administrador") {
        document.getElementById("panelAdmin").classList.remove("d-none");
        cargarSolicitudesAdmin();
    }

    document.getElementById("tablaSolicitudes").addEventListener("click", async (e) => {
        const boton = e.target.closest("button[data-accion]");
        if (!boton) return;

        boton.disabled = true;
        try {
            const accion = boton.dataset.accion;
            const solicitudId = boton.dataset.solicitudId;
            const objetoId = boton.dataset.objetoId;
            let url = `${RECLAMOS_URL}/${solicitudId}`;
            let datos = { estado_solicitud: accion };

            if (accion === "entregado") {
                url = `${OBJETOS_URL}/${objetoId}/estado`;
                datos = { estado: "entregado" };
            }

            const respuesta = await fetch(url, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${getToken()}`,
                },
                body: JSON.stringify(datos),
            });
            const resultado = await respuesta.json();
            if (!respuesta.ok) throw new Error(resultado.mensaje || "No se pudo actualizar la solicitud");

            showAlert("alerta", resultado.mensaje, "success");
            await Promise.all([cargarSolicitudesAdmin(), cargarReclamables()]);
        } catch (error) {
            showAlert("alerta", error.message || "No se pudo conectar con el servidor.", "danger");
            console.error(error);
        } finally {
            boton.disabled = false;
        }
    });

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
            tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No hay objetos disponibles para reclamar</td></tr>';
            return;
        }

        tbody.innerHTML = objetos.map((o) => `
            <tr>
                <td>${o.id}</td>
                <td class="fw-semibold">${escaparHtml(o.titulo)}</td>
                <td>${escaparHtml(o.lugar)}</td>
                <td>${o.fecha ? new Date(o.fecha).toLocaleDateString("es-ES") : "-"}</td>
            </tr>
        `).join("");
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Error al cargar objetos</td></tr>';
        console.error(error);
    }
}

async function cargarSolicitudesAdmin() {
    const tbody = document.getElementById("tablaSolicitudes");
    try {
        const respuesta = await fetch(RECLAMOS_URL, {
            headers: { Authorization: `Bearer ${getToken()}` },
        });
        const solicitudes = await respuesta.json();
        if (!respuesta.ok) throw new Error(solicitudes.mensaje || "No se pudieron cargar las solicitudes");

        if (solicitudes.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No hay solicitudes de reclamo</td></tr>';
            return;
        }

        tbody.innerHTML = solicitudes.map((solicitud) => {
            let acciones = '<span class="text-muted">Sin acciones</span>';
            if (solicitud.estado_solicitud === "pendiente") {
                acciones = `
                    <button class="btn btn-success btn-sm me-1" data-accion="aprobada" data-solicitud-id="${solicitud.id}" data-objeto-id="${solicitud.id_objeto}">Aprobar</button>
                    <button class="btn btn-outline-danger btn-sm" data-accion="rechazada" data-solicitud-id="${solicitud.id}" data-objeto-id="${solicitud.id_objeto}">Rechazar</button>
                `;
            } else if (solicitud.estado_solicitud === "aprobada" && solicitud.estado_objeto === "reclamado") {
                acciones = `<button class="btn btn-primary btn-sm" data-accion="entregado" data-solicitud-id="${solicitud.id}" data-objeto-id="${solicitud.id_objeto}">Marcar entregado</button>`;
            }

            return `
                <tr>
                    <td>${solicitud.id}</td>
                    <td>${escaparHtml(solicitud.objeto)} (#${solicitud.id_objeto})</td>
                    <td>${escaparHtml(solicitud.reclamante)}<br><small>${escaparHtml(solicitud.correo)}</small></td>
                    <td>${escaparHtml(solicitud.justificacion)}</td>
                    <td>${escaparHtml(solicitud.estado_solicitud)} / ${escaparHtml(solicitud.estado_objeto)}</td>
                    <td>${acciones}</td>
                </tr>
            `;
        }).join("");
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-danger">Error al cargar solicitudes administrativas</td></tr>';
        console.error(error);
    }
}

function escaparHtml(valor) {
    const caracteres = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(valor === null || valor === undefined ? "" : valor).replace(/[&<>"']/g, (caracter) => caracteres[caracter]);
}
