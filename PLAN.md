# Plan: Cafeteria — SQLite + MongoDB

## Tecnologias
- Python + Flask
- SQLite — Catalogo de productos
- MongoDB — Carrito, ordenes, resenas

---

## Base de datos SQL (SQLite)

```sql
-- categorias
CREATE TABLE categorias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    descripcion TEXT
);

-- productos
CREATE TABLE productos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    precio REAL NOT NULL,
    descripcion TEXT,
    imagen TEXT,
    categoria_id INTEGER,
    disponible INTEGER DEFAULT 1,
    FOREIGN KEY (categoria_id) REFERENCES categorias(id)
);
```

---

## Base de datos NoSQL (MongoDB)

```json
// carrito
{ "user_session": "abc123", "items": [{"producto_id": 1, "nombre": "Cappuccino", "cantidad": 2, "precio": 65}], "total": 130 }

// ordenes
{ "orden_id": "...", "items": [...], "total": 170, "estado": "pendiente", "metodo_pago": "efectivo", "timestamp": "..." }

// resenas
{ "producto_id": 3, "calificacion": 5, "comentario": "Excelente cappuccino", "timestamp": "..." }
```

---

## Dos pantallas

### Cliente
- Ver menu con imagenes
- Agregar al carrito
- Confirmar pedido
- Ver estado de espera
- Pagar
- Dejar resena

### Personal
- Ordenes entrantes en tiempo real
- Cambiar estado de ordenes (pendiente -> preparando -> listo -> pagada)
- Resumen de ventas del dia
- CRUD de productos (agregar/editar/quitar)

---

## Flujo

```
CLIENTE                          PERSONAL
-------                          --------
Ve menu  <----------------------> Administra menu
Agrega al carrito
Confirma pedido  ---------------> Ve orden entrante
Ve estado "preparando" <--------- Cambia estado
Ve estado "listo"
Paga
Deja resena
Se va                            Ve resumen de ventas
```

---

## Estructura del proyecto

```
proyecto/
├── app.py                    # Entry point Flask
├── config.py                 # Configuracion de ambas BDs
├── requirements.txt          # flask, pymongo
├── db/
│   ├── sql/
│   │   ├── connection.py     # Conexion SQLite
│   │   ├── schema.sql        # CREATE TABLE statements
│   │   └── models.py         # CRUD SQLite
│   └── nosql/
│       ├── connection.py     # Conexion MongoDB
│       └── models.py         # CRUD MongoDB
├── routes/
│   ├── cliente.py            # Menu, carrito, pedido, pago, resena
│   └── personal.py           # Ordenes, estado, ventas, admin menu
├── static/
│   └── images/
│       └── productos/        # Imagenes del menu
└── templates/
    ├── cliente/
    │   ├── menu.html         # Ver menu + agregar al carrito
    │   ├── carrito.html      # Revisar pedido
    │   ├── espera.html       # Estado del pedido
    │   └── resena.html       # Calificar
    └── personal/
        ├── ordenes.html      # Ordenes en tiempo real
        ├── ventas.html       # Resumen del dia
        └── admin_menu.html   # CRUD productos
```

---

## Integracion entre ambas BDs

- El `producto_id` en MongoDB referencia los productos de SQLite
- Flask orquesta las llamadas a ambas bases
- SQLite: menus y productos (datos estructurados)
- MongoDB: carrito, ordenes y resenas (datos flexibles/temporales)

---

## Pasos de implementacion

1. Crear estructura de carpetas
2. Configurar Flask (app.py, config.py, requirements.txt)
3. Crear schema SQLite y conexion
4. Crear conexion MongoDB
5. Crear modelos CRUD para SQLite (productos, categorias)
6. Crear modelos CRUD para MongoDB (carrito, ordenes, resenas)
7. Crear rutas del cliente (menu, carrito, pedido, pago, resena)
8. Crear rutas del personal (ordenes, estado, ventas, admin menu)
9. Crear templates HTML para cliente
10. Crear templates HTML para personal
11. Agregar imagenes de ejemplo al menu
12. Probar integracion completa
