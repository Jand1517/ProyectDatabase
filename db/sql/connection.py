import sqlite3


def get_db(path):
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    return conn


def init_sqlite(path):
    conn = get_db(path)
    with open("db/sql/schema.sql") as f:
        conn.executescript(f.read())

    cur = conn.execute("SELECT COUNT(*) FROM categorias")
    if cur.fetchone()[0] == 0:
        cats = [
            ("Cafes", "Bebidas de cafe"),
            ("Te", "Bebidas de te"),
            ("Pasteles", "Postres y pasteles"),
            ("Snacks", "Bocadillos ligeros"),
            ("Bebidas frias", "Bebidas frias"),
        ]
        conn.executemany("INSERT INTO categorias (nombre, descripcion) VALUES (?, ?)", cats)
        prods = [
            ("Espresso", 45.0, "Cafe espresso puro", None, 1),
            ("Cappuccino", 65.0, "Cafe con leche espumosa", None, 1),
            ("Latte", 60.0, "Cafe con leche suave", None, 1),
            ("Americano", 50.0, "Cafe americano", None, 1),
            ("Mocha", 70.0, "Cafe con chocolate", None, 1),
            ("Chai Latte", 55.0, "Te especiado con leche", None, 2),
            ("Te Verde", 40.0, "Te verde caliente", None, 2),
            ("Cheesecake", 80.0, "Rebanada de cheesecake", None, 3),
            ("Muffin", 35.0, "Muffin de arandanos", None, 3),
            ("Croissant", 30.0, "Croissant de mantequilla", None, 4),
            ("Sandwich", 75.0, "Sandwich Club", None, 4),
            ("Agua mineral", 20.0, "Agua embotellada", None, 5),
            ("Smoothie", 70.0, "Batido de frutas", None, 5),
        ]
        conn.executemany(
            "INSERT INTO productos (nombre, precio, descripcion, imagen, categoria_id) VALUES (?, ?, ?, ?, ?)",
            prods,
        )
    conn.commit()
    conn.close()
