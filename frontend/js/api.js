// Configuración compartida de la API
const API_BASE = "http://127.0.0.1:5000/api";

function getToken() {
    return localStorage.getItem("token");
}

function showAlert(elementId, message, type = "danger") {
    const alerta = document.getElementById(elementId);
    if (!alerta) return;
    alerta.className = `alert alert-${type}`;
    alerta.textContent = message;
    alerta.classList.remove("d-none");
    setTimeout(() => alerta.classList.add("d-none"), 5000);
}
