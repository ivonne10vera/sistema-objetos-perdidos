const API_URL = `${API_BASE}/objetos`;
const CATEGORIAS_URL = `${API_BASE}/objetos/categorias`;

document.addEventListener("DOMContentLoaded", () => {
    // Fecha por defecto: hoy
    const hoy = new Date().toISOString().split("T")[0];
    document.getElementById("fecha").value = hoy;

    cargarCategorias();

    document.getElementById("formRegistro").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("btnGuardar");
        const btnOriginal = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span> Guardando...';

        const datos = {
            titulo: document.getElementById("titulo").value.trim(),
            descripcion: document.getElementById("descripcion").value.trim(),
            tipo_reporte: document.getElementById("tipo_reporte").value,
            fecha: document.getElementById("fecha").value,
            lugar: document.getElementById("lugar").value.trim(),
            id_categoria: parseInt(document.getElementById("id_categoria").value),
        };

        const token = getToken();
        if (!token) {
            showAlert("alerta", "Debes iniciar sesión para registrar objetos.", "warning");
            btn.disabled = false;
            btn.innerHTML = btnOriginal;
            return;
        }

        try {
            const respuesta = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(datos),
            });
            const resultado = await respuesta.json();

            if (respuesta.ok) {
                showAlert("alerta", "¡Objeto registrado con éxito!", "success");
                document.getElementById("formRegistro").reset();
                document.getElementById("fecha").value = hoy;
                setTimeout(() => {
                    window.location.href = "catalogo.html";
                }, 1500);
            } else {
                showAlert("alerta", resultado.mensaje || "Error al registrar el objeto", "danger");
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

async function cargarCategorias() {
    const select = document.getElementById("id_categoria");
    const token = getToken();
    try {
        const respuesta = await fetch(CATEGORIAS_URL, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!respuesta.ok) throw new Error("No se pudieron cargar categorías");
        const categorias = await respuesta.json();
        select.innerHTML = '<option value="">Selecciona una categoría...</option>';
        categorias.forEach((c) => {
            select.add(new Option(c.nombre, c.id));
        });
    } catch (error) {
        select.innerHTML = '<option value="">Error al cargar categorías</option>';
        console.error(error);
    }
}
