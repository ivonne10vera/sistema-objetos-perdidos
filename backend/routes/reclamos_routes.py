import mysql.connector
from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt, get_jwt_identity, jwt_required
from db import get_db_connection

reclamos_bp = Blueprint('reclamos', __name__)

@reclamos_bp.route('/solicitudes', methods=['GET'])
@jwt_required()
def listar_solicitudes():
    if get_jwt().get('rol') != 'administrador':
        return jsonify({"mensaje": "Solo un administrador puede consultar las solicitudes"}), 403

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT s.id, s.id_objeto, o.titulo AS objeto, o.lugar,
                   o.estado AS estado_objeto, s.justificacion,
                   s.fecha_solicitud, s.estado_solicitud,
                   u.nombre AS reclamante, u.correo
            FROM solicitudes_reclamo s
            INNER JOIN objetos o ON o.id = s.id_objeto
            INNER JOIN usuarios u ON u.id = s.id_usuario_reclamante
            ORDER BY CASE WHEN s.estado_solicitud = 'pendiente' THEN 0 ELSE 1 END,
                     s.fecha_solicitud DESC
        """)
        solicitudes = cursor.fetchall()
        for solicitud in solicitudes:
            fecha = solicitud['fecha_solicitud']
            solicitud['fecha_solicitud'] = fecha.isoformat() if fecha else None
        return jsonify(solicitudes), 200
    except mysql.connector.Error as e:
        return jsonify({"mensaje": "Error en la base de datos", "error": str(e)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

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

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT estado FROM objetos WHERE id = %s", (id_objeto,))
        objeto = cursor.fetchone()
        if objeto is None:
            conn.rollback()
            return jsonify({"mensaje": "Ese objeto no existe"}), 404
        if objeto['estado'] != 'encontrado':
            conn.rollback()
            return jsonify({"mensaje": "Solo se pueden reclamar objetos encontrados disponibles"}), 409

        cursor.execute("""
            INSERT INTO solicitudes_reclamo (id_objeto, id_usuario_reclamante, justificacion)
            VALUES (%s, %s, %s)
        """, (id_objeto, id_usuario_reclamante, justificacion))
        conn.commit()
        return jsonify({"mensaje": "Solicitud de reclamo creada con exito"}), 201
    except mysql.connector.IntegrityError as e:
        if conn:
            conn.rollback()
        return jsonify({"mensaje": "Ese objeto no existe, revisa el ID", "error": str(e)}), 409
    except mysql.connector.Error as e:
        if conn:
            conn.rollback()
        return jsonify({"mensaje": "Error en la base de datos", "error": str(e)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

@reclamos_bp.route('/solicitudes/<int:id>', methods=['PUT'])
@jwt_required()
def decidir_solicitud(id):
    if get_jwt().get('rol') != 'administrador':
        return jsonify({"mensaje": "Solo un administrador puede decidir solicitudes"}), 403

    datos = request.get_json(silent=True)
    if not isinstance(datos, dict) or datos.get('estado_solicitud') not in ('aprobada', 'rechazada'):
        return jsonify({"mensaje": "El estado debe ser 'aprobada' o 'rechazada'"}), 400

    estado_solicitud = datos['estado_solicitud']
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT id_objeto, estado_solicitud
            FROM solicitudes_reclamo
            WHERE id = %s
            FOR UPDATE
        """, (id,))
        solicitud = cursor.fetchone()
        if solicitud is None:
            conn.rollback()
            return jsonify({"mensaje": "Solicitud no encontrada"}), 404
        if solicitud['estado_solicitud'] != 'pendiente':
            conn.rollback()
            return jsonify({"mensaje": "La solicitud ya fue resuelta"}), 409

        if estado_solicitud == 'aprobada':
            cursor.execute("SELECT estado FROM objetos WHERE id = %s FOR UPDATE", (solicitud['id_objeto'],))
            objeto = cursor.fetchone()
            if objeto is None or objeto['estado'] != 'encontrado':
                conn.rollback()
                return jsonify({"mensaje": "El objeto ya no está disponible para reclamar"}), 409

            cursor.execute(
                "UPDATE objetos SET estado = 'reclamado' WHERE id = %s",
                (solicitud['id_objeto'],)
            )
            cursor.execute("""
                UPDATE solicitudes_reclamo
                SET estado_solicitud = 'rechazada'
                WHERE id_objeto = %s AND id != %s AND estado_solicitud = 'pendiente'
            """, (solicitud['id_objeto'], id))

        cursor.execute(
            "UPDATE solicitudes_reclamo SET estado_solicitud = %s WHERE id = %s",
            (estado_solicitud, id)
        )
        conn.commit()
        return jsonify({"mensaje": "Solicitud " + estado_solicitud}), 200
    except mysql.connector.Error as e:
        if conn:
            conn.rollback()
        return jsonify({"mensaje": "Error en la base de datos", "error": str(e)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()