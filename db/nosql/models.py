from datetime import datetime
from bson import ObjectId


def _col(db, name):
    return db[name]


def add_to_cart(db, session_id, producto):
    col = _col(db, "carrito")
    existing = col.find_one({"user_session": session_id})
    if existing:
        items = existing["items"]
        found = False
        for item in items:
            if item["producto_id"] == producto["id"]:
                item["cantidad"] += 1
                found = True
                break
        if not found:
            items.append({
                "producto_id": producto["id"],
                "nombre": producto["nombre"],
                "cantidad": 1,
                "precio": producto["precio"],
            })
        total = sum(i["cantidad"] * i["precio"] for i in items)
        col.update_one(
            {"user_session": session_id},
            {"$set": {"items": items, "total": total}},
        )
    else:
        col.insert_one({
            "user_session": session_id,
            "items": [{
                "producto_id": producto["id"],
                "nombre": producto["nombre"],
                "cantidad": 1,
                "precio": producto["precio"],
            }],
            "total": producto["precio"],
        })


def get_cart(db, session_id):
    col = _col(db, "carrito")
    cart = col.find_one({"user_session": session_id})
    if cart:
        cart["_id"] = str(cart["_id"])
    return cart


def update_cart_qty(db, session_id, producto_id, qty):
    col = _col(db, "carrito")
    cart = col.find_one({"user_session": session_id})
    if not cart:
        return
    items = cart["items"]
    if qty <= 0:
        items = [i for i in items if i["producto_id"] != producto_id]
    else:
        for item in items:
            if item["producto_id"] == producto_id:
                item["cantidad"] = qty
                break
    total = sum(i["cantidad"] * i["precio"] for i in items)
    col.update_one(
        {"user_session": session_id},
        {"$set": {"items": items, "total": total}},
    )


def clear_cart(db, session_id):
    col = _col(db, "carrito")
    col.delete_one({"user_session": session_id})


def create_order(db, session_id, metodo_pago="efectivo"):
    cart = get_cart(db, session_id)
    if not cart or not cart["items"]:
        return None
    col = _col(db, "ordenes")
    order = {
        "items": cart["items"],
        "total": cart["total"],
        "estado": "pendiente",
        "metodo_pago": metodo_pago,
        "timestamp": datetime.utcnow().isoformat(),
    }
    result = col.insert_one(order)
    clear_cart(db, session_id)
    return str(result.inserted_id)


def get_orders(db, estado=None):
    col = _col(db, "ordenes")
    query = {"estado": estado} if estado else {}
    orders = list(col.find(query).sort("timestamp", -1))
    for o in orders:
        o["_id"] = str(o["_id"])
    return orders


def get_order(db, order_id):
    col = _col(db, "ordenes")
    order = col.find_one({"_id": ObjectId(order_id)})
    if order:
        order["_id"] = str(order["_id"])
    return order


def update_order_status(db, order_id, nuevo_estado):
    col = _col(db, "ordenes")
    col.update_one(
        {"_id": ObjectId(order_id)},
        {"$set": {"estado": nuevo_estado}},
    )


def add_review(db, producto_id, calificacion, comentario):
    col = _col(db, "resenas")
    col.insert_one({
        "producto_id": producto_id,
        "calificacion": calificacion,
        "comentario": comentario,
        "timestamp": datetime.utcnow().isoformat(),
    })


def get_reviews(db, producto_id=None):
    col = _col(db, "resenas")
    query = {"producto_id": producto_id} if producto_id else {}
    reviews = list(col.find(query).sort("timestamp", -1))
    for r in reviews:
        r["_id"] = str(r["_id"])
    return reviews


def get_pending_orders_count(db):
    col = _col(db, "ordenes")
    return col.count_documents({"estado": "pendiente"})


def get_daily_sales(db):
    col = _col(db, "ordenes")
    today = datetime.utcnow().strftime("%Y-%m-%d")
    orders = list(col.find({
        "timestamp": {"$gte": today},
        "estado": {"$in": ["pagada", "listo"]},
    }))
    total = sum(o["total"] for o in orders)
    return {"total": total, "count": len(orders)}
