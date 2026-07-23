# Cafe Aroma - Documentacion del Proyecto

## Descripcion General

**Cafe Aroma** es un sistema de punto de venta (POS) para una cafeteria que gestiona el menu, pedidos, inventario y ventas. Utiliza una arquitectura hibrida con dos bases de datos diferentes para aprovechar las fortalezas de cada una.

**Tecnologias principales:**
- Python + Flask (backend)
- SQLite (base de datos relacional)
- MongoDB Atlas (base de datos NoSQL)
- HTML/CSS/JavaScript (frontend con estilos Material Design 3)

---

## Por que se uso cada base de datos?

### SQLite - Catalogo de Productos y Categorias

**Que almacena:**
- Categorias de productos (Cafes, Te, Pasteles, Snacks, Bebidas frias)
- Productos (nombre, precio, descripcion, imagen, categoria, disponibilidad)

**Por que SQLite:**

| Razon | Explicacion |
|-------|-------------|
| **Datos estructurados** | Los productos tienen un esquema fijo y predecible: siempre tienen nombre, precio, categoria. No cambia la estructura. |
| **Relaciones jerarquicas** | Cada producto pertenece exactamente a una categoria. Las foreign keys en SQL modelan esto naturalmente (`categoria_id`). |
| **Integridad referencial** | SQLite garantiza que no existan productos con categorias inexistentes gracias a las constraints `FOREIGN KEY`. |
| **Consultas complejas** | Las JOINs permiten obtener productos con el nombre de su categoria en una sola consulta: `SELECT p.*, c.nombre FROM productos p JOIN categorias c ON p.categoria_id = c.id`. |
| **Persistencia local** | No necesita servidor externo. La base de datos es un archivo (`cafe_aroma.db`) que viaja con el proyecto. |
| **Datos estaticos** | El menu cambia poco. No se necesita escalabilidad horizontal ni replicacion. |

**Esquema:**
```sql
CREATE TABLE categorias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    descripcion TEXT
);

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

### MongoDB (Atlas) - Carrito, Ordenes y Resenas

**Que almacena:**
- Carrito de compras (sesion del usuario, items, total)
- Ordenes (items, total, estado, metodo de pago, timestamp)
- Resenas (producto, calificacion, comentario, timestamp)

**Por que MongoDB:**

| Razon | Explicacion |
|-------|-------------|
| **Datos flexibles** | Cada orden puede tener un numero variable de items con campos diferentes. No se necesita definir un esquema fijo. |
| **Documentos auto-contenidos** | Una orden contiene todos sus items anidados. No se necesitan JOINs entre tablas de ordenes y items. |
| **Datos temporales/dinamicos** | El carrito cambia constantemente. MongoDB permite insertar y modificar rapidamente sin esquema rigido. |
| **Crecimiento horizontal** | Si el sistema crece, MongoDB permite distribuir datos entre multiples servidores. |
| **Escritura rapida** | Las operaciones de carrito y ordenes son mayormente escrituras. MongoDB esta optimizado para esto. |
| **Sin esquema estricto** | Un carrito puede tener items con campos extra (notas especiales, modificaciones) sin alterar la BD. |

**Estructura de documentos:**

```json
// Carrito
{
    "user_session": "abc123-def456",
    "items": [
        {
            "producto_id": 1,
            "nombre": "Cappuccino",
            "cantidad": 2,
            "precio": 65.00
        },
        {
            "producto_id": 8,
            "nombre": "Cheesecake",
            "cantidad": 1,
            "precio": 80.00
        }
    ],
    "total": 210.00
}

// Orden
{
    "_id": "64a7b2c3d4e5f6a7b8c9d0e1",
    "items": [...],
    "total": 210.00,
    "estado": "pendiente",
    "metodo_pago": "efectivo",
    "timestamp": "2026-07-22T17:30:00.000Z"
}

// Resena
{
    "producto_id": 3,
    "calificacion": 5,
    "comentario": "Excelente cappuccino, muy cremoso",
    "timestamp": "2026-07-22T18:00:00.000Z"
}
```

---

## Integracion entre ambas bases de datos

El `producto_id` en los documentos de MongoDB referencia el `id` en SQLite. Flask orquesta las llamadas a ambas bases:

```
┌─────────────┐         ┌─────────────┐
│   SQLite    │         │   MongoDB   │
│             │         │             │
│ categorias  │         │  carrito    │
│ productos   │◄──ref───│  ordenes    │
│             │         │  resenas    │
└─────────────┘         └─────────────┘
        │                       │
        └───────────┬───────────┘
                    │
              ┌─────┴─────┐
              │   Flask   │
              │  (Python) │
              └───────────┘
```

- **SQLite** es la fuente de verdad para productos. Cuando un usuario agrega algo al carrito, se busca el precio y nombre en SQLite.
- **MongoDB** maneja datos temporales y de sesion. El carrito vive mientras el usuario esta navegando.
- **Flask** conecta ambas: al crear una orden, toma los items del carrito (MongoDB) y verifica los productos (SQLite).

---

## Estructura del proyecto

```
proyecto/
├── app.py                    # Entry point Flask
├── config.py                 # Configuracion de ambas BDs
├── requirements.txt          # Dependencias Python
├── db/
│   ├── sql/
│   │   ├── connection.py     # Conexion SQLite + datos iniciales
│   │   ├── schema.sql        # CREATE TABLE statements
│   │   └── models.py         # CRUD SQLite (productos, categorias)
│   └── nosql/
│       ├── connection.py     # Conexion MongoDB Atlas
│       └── models.py         # CRUD MongoDB (carrito, ordenes, resenas)
├── routes/
│   ├── cliente.py            # Rutas: menu, carrito, pedido, resena
│   └── personal.py           # Rutas: ordenes, ventas, admin (protegidas)
├── static/
│   ├── css/                  # Estilos (cafe-aroma.css, tailwind.css)
│   ├── js/                   # JavaScript modular
│   ├── fonts/                # Fuentes (Material Symbols, Plus Jakarta, Work Sans)
│   ├── img/                  # Logo
│   └── images/productos/     # Imagenes subidas por el admin
└── templates/
    ├── base.html             # Template base
    ├── cliente/              # Interfaces del cliente
    │   ├── menu.html         # Ver menu + agregar al carrito
    │   ├── carrito.html      # Revisar pedido
    │   ├── espera.html       # Estado del pedido
    │   └── resena.html       # Calificar producto
    └── personal/             # Interfaces del personal
        ├── login.html        # Acceso protegido por contrasena
        ├── ordenes.html      # Ordenes en tiempo real
        ├── ventas.html       # Resumen del dia
        └── admin_menu.html   # CRUD de productos
```

---

## Funcionalidades por rol

### Cliente (sin autenticacion)
1. **Ver menu** - Catalogo de productos con filtro por categoria
2. **Agregar al carrito** - Seleccionar productos y cantidades
3. **Confirmar pedido** - Elegir metodo de pago (efectivo/tarjeta)
4. **Ver estado** - Seguimiento en tiempo real del pedido
5. **Dejar resena** - Calificar productos y dejar comentarios

### Personal (contrasena: `cafe2026`)
1. **Ordenes entrantes** - Ver y gestionar pedidos pendientes
2. **Cambiar estado** - Pendiente → Preparando → Listo → Pagada
3. **Resumen de ventas** - Total del dia, ordenes completadas, ticket promedio
4. **Administrar menu** - Agregar/editar/eliminar productos con imagen

---

## Flujo del sistema

```
CLIENTE                              PERSONAL
───────                              ────────
Ve menu  ◄────────────────────────── Administra menu
    │
Agrega al carrito (MongoDB)
    │
Confirma pedido ────────────────────► Ve orden entrante
    │                                     │
Ve estado "preparando" ◄──────────── Cambia estado
    │
Ve estado "listo"
    │
Paga
    │
Deja resena
    │
Se va                                 Ve resumen de ventas
```

---

## Credenciales de acceso

| Servicio | Usuario | Contrasena | URL |
|----------|---------|------------|-----|
| Admin Panel | - | `cafe2026` | http://127.0.0.1:5000/personal/login |
| MongoDB Atlas | bernank123_db_user | Ver config.py | cloud.mongodb.com |

---

## Para ejecutar

```bash
# Instalar dependencias
pip install -m pip install flask pymongo

# Ejecutar la app
python app.py

# Abrir en navegador
# http://127.0.0.1:5000
```

**Requisitos:** MongoDB Atlas configurado con URI en `config.py`.
