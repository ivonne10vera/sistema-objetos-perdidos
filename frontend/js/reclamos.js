const API_RECLAMOS = 'http://localhost:5000/api/reclamos';
const API_OBJETOS = 'http://localhost:5000/api/objetos';

document.addEventListener('DOMContentLoaded', () => {
    cargarObjetosDisponibles();
    cargarReclamos();

    //Capturar el envío del formulario POST
    const formReclamo = document.getElementById('formReclamo');
    formReclamo.addEventListener('submit', async (e) => {
        e.preventDefault();

        const selectObjeto = document.getElementById('id_objeto').value;
        const manualObjeto = document.getElementById('id_objeto_manual').value;
        const id_objeto = selectObjeto || manualObjeto;
        const id_usuario_reclamante = document.getElementById('id_usuario_reclamante').value;
        const justificacion = document.getElementById('justificacion').value.trim();

        if (!id_objeto) {
            mostrarAlerta('Por favor selecciona o escribe el ID del objeto.', 'warning');
            return;
        }

        try {
            const respuesta = await fetch(`${API_RECLAMOS}/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id_objeto: parseInt(id_objeto),
                    id_usuario_reclamante: parseInt(id_usuario_reclamante),
                    justificacion: justificacion
                })
            });

            const data = await respuesta.json();
            if (!respuesta.ok) throw new Error(data.error || 'Error al registrar el reclamo');

            mostrarAlerta('Solicitud de reclamo enviada correctamente.', 'success');
            formReclamo.reset();
            document.getElementById('id_usuario_reclamante').value = '1';
            cargarReclamos(); // Actualiza la tabla en tiempo real
        } catch (error) {
            mostrarAlerta(`Error al enviar: ${error.message}`, 'danger');
        }
    });
});

// Cargar objetos en el desplegable
async function cargarObjetosDisponibles() {
    try {
        const res = await fetch(`${API_OBJETOS}/`);
        if (!res.ok) return;
        const objetos = await res.json();
        const select = document.getElementById('id_objeto');

        objetos.forEach(obj => {
            if (obj.estado !== 'entregado') {
                const option = document.createElement('option');
                option.value = obj.id;
                option.textContent = `#${obj.id} - ${obj.titulo} (${obj.lugar})`;
                select.appendChild(option);
            }
        });
    } catch (e) {
    }
}

//Consumir endpoint GET
async function cargarReclamos() {
    const tbody = document.getElementById('tablaReclamos');
    const contador = document.getElementById('contadorReclamos');

    try {
        const respuesta = await fetch(`${API_RECLAMOS}/`);
        if (!respuesta.ok) throw new Error('No se pudo obtener la lista de reclamos');

        const reclamos = await respuesta.json();
        contador.textContent = `${reclamos.length} solicitudes`;

        if (reclamos.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">No hay solicitudes de reclamo registradas.</td></tr>';
            return;
        }

        tbody.innerHTML = reclamos.map(r => {
            const esPendiente = r.estado_solicitud === 'pendiente';
            return `
                <tr>
                    <td class="fw-bold">#${r.id}</td>
                    <td>${r.objeto_titulo || `Objeto #${r.id_objeto}`}</td>
                    <td>${r.usuario_nombre || `Usuario #${r.id_usuario_reclamante}`}</td>
                    <td>${r.justificacion}</td>
                    <td>${obtenerBadgeEstado(r.estado_solicitud)}</td>
                    <td class="text-end text-nowrap">
                        ${esPendiente ? `
                            <button class="btn btn-success btn-sm me-1" onclick="gestionarReclamo(${r.id}, 'aprobada')">
                                Aprobar
                            </button>
                            <button class="btn btn-danger btn-sm" onclick="gestionarReclamo(${r.id}, 'rechazada')">
                                Rechazar
                            </button>
                        ` : '<span class="text-muted small">Procesada</span>'}
                    </td>
                </tr>
            `;
        }).join('');

    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-danger py-3">Esperando conexión con el endpoint /api/reclamos...</td></tr>';
    }
}

//Enlazar botones de aprobar y Rechazar
async function gestionarReclamo(idReclamo, nuevoEstado) {
    try {
        const respuesta = await fetch(`${API_RECLAMOS}/${idReclamo}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ estado_solicitud: nuevoEstado })
        });

        const data = await respuesta.json();
        if (!respuesta.ok) throw new Error(data.error || 'No se pudo actualizar el estado');

        mostrarAlerta(`Solicitud #${idReclamo} marcada como ${nuevoEstado}.`, 'info');
        cargarReclamos(); // Refresca la tabla en tiempo real
    } catch (error) {
        mostrarAlerta(`Error al actualizar: ${error.message}`, 'danger');
    }
}

function obtenerBadgeEstado(estado) {
    const estilos = {
        'pendiente': 'bg-warning text-dark',
        'aprobada': 'bg-success',
        'rechazada': 'bg-danger'
    };
    const clase = estilos[estado] || 'bg-secondary';
    return `<span class="badge ${clase} text-uppercase">${estado}</span>`;
}

function mostrarAlerta(mensaje, tipo) {
    const alerta = document.getElementById('alertaReclamos');
    alerta.className = `alert alert-${tipo}`;
    alerta.textContent = mensaje;
    alerta.classList.remove('d-none');
    setTimeout(() => alerta.classList.add('d-none'), 4000);
}
