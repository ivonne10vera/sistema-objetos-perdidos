import mysql.connector
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from db import get_db_connection

reclamos_bp = Blueprint('reclamos', __name__)

CAMPOS = ['id_objeto', 'justificacion']

@reclamos_bp.route('', methods=['POST'])
@reclamos_bp.route('/', methods=['POST'])
@jwt_required()
def crear_reclamo():
    datos = request.get_json(silent=True)
    if datos is None:
        datos = {}
    faltan = []
    for campo in CAMPOS:
        valor = datos.get(campo)
        if valor is None or valor == '':
            faltan.append(campo)
    if len(faltan) > 0:
        return jsonify({"mensaje": "Faltan campos: " + ", ".join(faltan)}), 400

    id_usuario = get_jwt_identity()

    conexion = get_db_connection()
    cursor = conexion.cursor(dictionary=True, buffered=True)
    try:
  
        cursor.execute("SELECT id, estado FROM objetos WHERE id = %s", (datos['id_objeto'],))
        objeto = cursor.fetchone()
        if objeto is None:
            return jsonify({"mensaje": "El objeto no existe"}), 404

        if objeto['estado'] == 'entregado':
            return jsonify({"mensaje": "Este objeto ya fue entregado"}), 400

        sql = ("INSERT INTO solicitudes_reclamo (id_objeto, id_usuario_reclamante, justificacion) "
               "VALUES (%s, %s, %s)")
        cursor.execute(sql, (datos['id_objeto'], id_usuario, datos['justificacion']))
        conexion.commit()
        return jsonify({"mensaje": "Reclamo registrado", "id": cursor.lastrowid}), 201
    except mysql.connector.IntegrityError as e:
        conexion.rollback()
        return jsonify({"mensaje": "No se pudo registrar el reclamo", "error": str(e)}), 409
    except mysql.connector.DataError as e:
        conexion.rollback()
        return jsonify({"mensaje": "Dato invalido, revisa los campos", "error": str(e)}), 400
    except mysql.connector.Error as e:
        conexion.rollback()
        return jsonify({"mensaje": "Error en la base de datos", "error": str(e)}), 500
    finally:
        cursor.close()
        conexion.close()