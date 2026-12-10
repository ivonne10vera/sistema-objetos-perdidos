from flask import Blueprint, request, jsonify
from db import get_db_connection

reclamos_bp = Blueprint('reclamos', __name__)

@reclamos_bp.route('/solicitudes', methods=['POST'])
def crear_solicitud_reclamo():
    datos = request.get_json()
    id_objeto = datos.get('id_objeto')
    id_usuario_reclamante = datos.get('id_usuario_reclamante')
    justificacion = datos.get('justificacion')

    if not id_objeto or not justificacion:
        return jsonify({"mensaje": "Faltan datos: id_objeto y justificacion son requeridos"}), 400

    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO solicitudes_reclamo (id_objeto, id_usuario_reclamante, justificacion)
            VALUES (%s, %s, %s)
        """, (id_objeto, id_usuario_reclamante, justificacion))
        conn.commit()
        cursor.close()
        conn.close()
        return jsonify({"mensaje": "Solicitud de reclamo creada con exito"}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500
