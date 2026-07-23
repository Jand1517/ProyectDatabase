from db.sql.connection import get_db
from config import SQLITE_DB


def _conn():
    return get_db(SQLITE_DB)


def get_categorias():
    conn = _conn()
    rows = conn.execute("SELECT * FROM categorias").fetchall()
    conn.close()
    return [dict(r) for r in rows]


def get_productos(categoria_id=None):
    conn = _conn()
    if categoria_id:
        rows = conn.execute(
            "SELECT p.*, c.nombre as categoria FROM productos p JOIN categorias c ON p.categoria_id=c.id WHERE p.categoria_id=? AND p.disponible=1",
            (categoria_id,),
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT p.*, c.nombre as categoria FROM productos p JOIN categorias c ON p.categoria_id=c.id WHERE p.disponible=1"
        ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def get_all_productos():
    conn = _conn()
    rows = conn.execute(
        "SELECT p.*, c.nombre as categoria FROM productos p JOIN categorias c ON p.categoria_id=c.id"
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def get_producto(pid):
    conn = _conn()
    row = conn.execute(
        "SELECT p.*, c.nombre as categoria FROM productos p JOIN categorias c ON p.categoria_id=c.id WHERE p.id=?",
        (pid,),
    ).fetchone()
    conn.close()
    return dict(row) if row else None


def create_producto(nombre, precio, descripcion, imagen, categoria_id):
    conn = _conn()
    conn.execute(
        "INSERT INTO productos (nombre, precio, descripcion, imagen, categoria_id) VALUES (?, ?, ?, ?, ?)",
        (nombre, precio, descripcion, imagen, categoria_id),
    )
    conn.commit()
    pid = conn.execute("SELECT last_insert_rowid()").fetchone()[0]
    conn.close()
    return pid


def update_producto(pid, nombre, precio, descripcion, imagen, categoria_id):
    conn = _conn()
    conn.execute(
        "UPDATE productos SET nombre=?, precio=?, descripcion=?, imagen=?, categoria_id=? WHERE id=?",
        (nombre, precio, descripcion, imagen, categoria_id, pid),
    )
    conn.commit()
    conn.close()


def delete_producto(pid):
    conn = _conn()
    conn.execute("UPDATE productos SET disponible=0 WHERE id=?", (pid,))
    conn.commit()
    conn.close()
