const API_URL="http://127.0.0.1:5000/api/objetos";
const token=localStorage.getItem("token");
if (!token) {
    window.location.href = "index.html";
}
let objetos = [];
document.addEventListener("DOMContentLoaded", function () {
    cargarCategorias();
    cargarObjetos();
});
function cabeceras() {
    return {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token
    };
}
function sesionVencida(respuesta) {
    if (respuesta.status === 401 || respuesta.status === 422) {
        localStorage.removeItem("token");
        window.location.href = "index.html";
        return true;
    }
    return false;
}
function mostrarAlerta(texto, tipo) {
    const alerta = document.getElementById("alertaObjetos");
    alerta.className = "alert alert-" + tipo;
    alerta.textContent = texto;
}
function escapar(texto) {
    const d = document.createElement("div");
    d.textContent = texto ?? "";
    return d.innerHTML;
}
function obtenerBadgeEstado(estado) {
    const colores = {
        'reportado': 'bg-danger',
        'encontrado': 'bg-info text-dark',
        'reclamado': 'bg-warning text-dark'
    };
    const clase = colores[estado] || 'bg-secondary';
    return `<span class="badge ${clase} text-uppercase">${estado}</span>`;
}
async function cargarCategorias() {
    try {
        const respuesta = await fetch(API_URL + "/categorias", { headers: cabeceras() });
        if (sesionVencida(respuesta)) return;
        const categorias = await respuesta.json();

        const select = document.getElementById("id_categoria");
        categorias.forEach(function (c) {
            select.add(new Option(c.nombre, c.id));
        });
    } catch (error) {
        mostrarAlerta("No se pudieron cargar las categorías.","warning");
    }
}
async function cargarObjetos() {
    try {
        const respuesta =await fetch(API_URL+"/mios", {headers:cabeceras() });
        if (sesionVencida(respuesta)) return;
        if (!respuesta.ok) throw new Error("Error al obtener los objetos");
        objetos =await respuesta.json();

        document.getElementById("contadorObjetos").textContent = objetos.length + " objetos";

        const tabla =document.getElementById("tablaObjetos");
        if (objetos.length ===0) {
            tabla.innerHTML ='<tr><td colspan="7" class="text-center text-muted py-3">Aún no registraste objetos</td></tr>';
            return;
        }
        tabla.innerHTML =objetos.map(o => `
            <tr>
                <td class="fw-semibold">${escapar(o.titulo)}</td>
                <td>${escapar(o.categoria)}</td>
                <td>${escapar(o.tipo_reporte)}</td>
                <td>${escapar(o.fecha)}</td>
                <td>${escapar(o.lugar)}</td>
                <td>${obtenerBadgeEstado(o.estado)}</td>
                <td class="text-end text-nowrap">
                    <button class="btn btn-sm btn-outline-primary" onclick="editarObjeto(${o.id})">Editar</button>
                    <button class="btn btn-sm btn-outline-danger" onclick="eliminarObjeto(${o.id})">Eliminar</button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        mostrarAlerta("No se pudo conectar con el servidor backend. Verifica que py app.py esté encendido.", "danger");
    }
}
document.getElementById("formObjeto").addEventListener("submit", async function (e) {
    e.preventDefault();
    const id =document.getElementById("id_objeto").value;
    const datos={
        titulo:document.getElementById("titulo").value.trim(),
        descripcion: document.getElementById("descripcion").value.trim(),
        tipo_reporte:document.getElementById("tipo_reporte").value,
        fecha:document.getElementById("fecha").value,
        lugar: document.getElementById("lugar").value.trim(),
        id_categoria: Number(document.getElementById("id_categoria").value)
    };
    let url =API_URL;
    let metodo ="POST";
    if (id !=="") {
        url =API_URL +"/" +id;
        metodo ="PUT";
    }
    try {
        const respuesta =await fetch(url, {
            method:metodo,
            headers:cabeceras(),
            body:JSON.stringify(datos)
        });
        if (sesionVencida(respuesta)) return;
        const resultado =await respuesta.json();

        if (respuesta.ok) {
            mostrarAlerta(resultado.mensaje, "success");
            cancelarEdicion();
            cargarObjetos();
        } else {
            mostrarAlerta(resultado.mensaje || "o se pudo guardar el objeto", "danger");
        }
    } catch (error) {
        mostrarAlerta("No se pudo conectar con el servidor.", "danger");
    }
});
function editarObjeto(id) {
    const o = objetos.find(function (x) { return x.id ===id; });
    document.getElementById("id_objeto").value =o.id;
    document.getElementById("titulo").value =o.titulo;
    document.getElementById("descripcion").value =o.descripcion;
    document.getElementById("id_categoria").value= o.id_categoria;
    document.getElementById("tipo_reporte").value = o.tipo_reporte;
    document.getElementById("fecha").value =o.fecha;
    document.getElementById("lugar").value = o.lugar;
    document.getElementById("tituloFormulario").textContent = "Editar Objeto #" + o.id;
    document.getElementById("btnGuardar").textContent = "Guardar Cambios";
    document.getElementById("btnCancelar").classList.remove("d-none");
    window.scrollTo({ top: 0, behavior: "smooth" });
}
function cancelarEdicion() {
    document.getElementById("formObjeto").reset();
    document.getElementById("id_objeto").value ="";
    document.getElementById("tituloFormulario").textContent = "Nuevo Objeto";
    document.getElementById("btnGuardar").textContent= "Registrar Objeto";
    document.getElementById("btnCancelar").classList.add("d-none");
}
async function eliminarObjeto(id) {
    if (!confirm("Seguro que quieres eliminar el objeto #" +id+"?"))return;
    try {
        const respuesta =await fetch(API_URL + "/" + id, {
            method: "DELETE",
            headers: cabeceras()
        });
        if (sesionVencida(respuesta)) return;
        const resultado =await respuesta.json();
        if (respuesta.ok) {
            mostrarAlerta(resultado.mensaje, "success");
            cargarObjetos();
        } else if (respuesta.status === 409) {
            mostrarAlerta("no se puede eliminar:el objeto tiene reclamos asociados", "danger");
        } else {
            mostrarAlerta(resultado.mensaje || "no se pudo eliminar el objeto", "danger");
        }
    } catch (error) {
        mostrarAlerta("no se pudo conectar con el servidor.", "danger");
    }
}