import mysql.connector
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from db import get_db_connection

reclamos_bp = Blueprint('reclamos', __name__)

@reclamos_bp.route('/solicitudes', methods=['POST'])
@jwt_required()
def crear_solicitud_reclamo():
    datos = request.get_json(silent=True)
    if datos is None:
        datos = {}
    id_objeto = datos.get('id_objeto')
    justificacion = datos.get('justificacion')
    id_usuario_reclamante = get_jwt_identity()

    if not id_objeto or not justificacion:
        return jsonify({"mensaje": "Faltan datos: id_objeto y justificacion son requeridos"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO solicitudes_reclamo (id_objeto, id_usuario_reclamante, justificacion)
            VALUES (%s, %s, %s)
        """, (id_objeto, id_usuario_reclamante, justificacion))
        conn.commit()
        return jsonify({"mensaje": "Solicitud de reclamo creada con exito"}), 201
    except mysql.connector.IntegrityError as e:
        conn.rollback()
        return jsonify({"mensaje": "Ese objeto no existe, revisa el ID", "error": str(e)}), 409
    except mysql.connector.Error as e:
        conn.rollback()
        return jsonify({"mensaje": "Error en la base de datos", "error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()