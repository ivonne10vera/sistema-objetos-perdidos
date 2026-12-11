# Sistema de Objetos Perdidos

Aplicacion web desarrollada con Flask y MySQL para registrar objetos extraviados o encontrados, gestionar reclamos y consultar reportes.

## Requisitos

- Python 3.10 o superior
- MySQL o XAMPP con MySQL iniciado
- Navegador web

## Instalacion de dependencias

Desde la raiz del proyecto, cree y active un entorno virtual:

```powershell
python -m venv env
.\env\Scripts\Activate.ps1
```

Instale las dependencias del backend:

```powershell
python -m pip install --upgrade pip
python -m pip install -r backend\requirements.txt
```

## Configuracion de la base de datos

La conexion configurada en `backend/db.py` utiliza estos valores:

- Host: `localhost`
- Usuario: `root`
- Contraseña: vacia
- Base de datos: `objetos_perdidos_db`

Si su servidor MySQL usa credenciales diferentes, actualice el archivo `backend/db.py` antes de iniciar el proyecto.

## Ejecutar migraciones

Este proyecto administra el esquema de la base de datos mediante el archivo SQL `database/schema.sql`.

Inicie MySQL y ejecute desde la raiz del proyecto:

```powershell
mysql -u root -p < database\schema.sql
```

Presione Enter si el usuario `root` no tiene contraseña. Para importar la base desde phpMyAdmin, abra `database/schema.sql`, cree o seleccione una base de datos y use la opcion **Importar**.

## Ejecutar el servidor

Desde la raiz del proyecto y con el entorno virtual activo:

```powershell
cd backend
python app.py
```

El servidor iniciara en modo desarrollo en:

- Aplicacion web: http://127.0.0.1:5000
- Prueba de conexion: http://127.0.0.1:5000/api/test-db