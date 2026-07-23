from flask import Blueprint, render_template, request, redirect, url_for, session, jsonify, current_app
from db.sql.models import get_categorias, get_productos, get_producto

cliente_bp = Blueprint("cliente", __name__)


def _mongo():
    db = current_app.extensions.get("mongo_db")
    return db if "mongo_db" in current_app.extensions else None


def _sid():
    if "sid" not in session:
        import uuid
        session["sid"] = str(uuid.uuid4())
    return session["sid"]


def _cart_empty():
    return {"items": [], "total": 0}


@cliente_bp.route("/menu")
def menu():
    cats = get_categorias()
    cat_id = request.args.get("categoria", type=int)
    prods = get_productos(cat_id)
    return render_template("cliente/menu.html", categorias=cats, productos=prods, cat_actual=cat_id)


@cliente_bp.route("/carrito")
def carrito():
    db = _mongo()
    if db is not None:
        from db.nosql.models import get_cart
        cart = get_cart(db, _sid())
    else:
        cart = session.get("cart", _cart_empty())
    return render_template("cliente/carrito.html", carrito=cart)


@cliente_bp.route("/api/cart/add", methods=["POST"])
def api_add_cart():
    data = request.json
    prod = get_producto(data["producto_id"])
    if not prod:
        return jsonify({"error": "Producto no encontrado"}), 404

    db = _mongo()
    if db is not None:
        from db.nosql.models import add_to_cart
        add_to_cart(db, _sid(), prod)
    else:
        cart = session.get("cart", {"items": [], "total": 0})
        items = cart["items"]
        found = False
        for item in items:
            if item["producto_id"] == prod["id"]:
                item["cantidad"] += 1
                found = True
                break
        if not found:
            items.append({
                "producto_id": prod["id"],
                "nombre": prod["nombre"],
                "cantidad": 1,
                "precio": prod["precio"],
            })
        cart["total"] = sum(i["cantidad"] * i["precio"] for i in items)
        session["cart"] = cart
    return jsonify({"ok": True})


@cliente_bp.route("/api/cart/update", methods=["POST"])
def api_update_cart():
    data = request.json
    db = _mongo()
    if db is not None:
        from db.nosql.models import update_cart_qty
        update_cart_qty(db, _sid(), data["producto_id"], data["cantidad"])
    else:
        cart = session.get("cart", {"items": [], "total": 0})
        pid = data["producto_id"]
        qty = data["cantidad"]
        if qty <= 0:
            cart["items"] = [i for i in cart["items"] if i["producto_id"] != pid]
        else:
            for item in cart["items"]:
                if item["producto_id"] == pid:
                    item["cantidad"] = qty
                    break
        cart["total"] = sum(i["cantidad"] * i["precio"] for i in cart["items"])
        session["cart"] = cart
    return jsonify({"ok": True})


@cliente_bp.route("/api/cart/clear", methods=["POST"])
def api_clear_cart():
    db = _mongo()
    if db is not None:
        from db.nosql.models import clear_cart
        clear_cart(db, _sid())
    else:
        session.pop("cart", None)
    return jsonify({"ok": True})


@cliente_bp.route("/confirmar", methods=["GET", "POST"])
def confirmar():
    if request.method == "POST":
        db = _mongo()
        metodo = request.form.get("metodo_pago", "efectivo")
        if db is not None:
            from db.nosql.models import create_order
            oid = create_order(db, _sid(), metodo)
        else:
            cart = session.get("cart", {"items": [], "total": 0})
            if cart["items"]:
                import datetime
                oid = str(hash(datetime.datetime.now().isoformat()))[:12]
                session.pop("cart", None)
            else:
                oid = None
        if oid:
            return redirect(url_for("cliente.espera", order_id=oid))
        return redirect(url_for("cliente.menu"))
    return render_template("cliente/carrito.html", carrito=session.get("cart", _cart_empty()))


@cliente_bp.route("/espera/<order_id>")
def espera(order_id):
    db = _mongo()
    order = None
    if db is not None:
        from db.nosql.models import get_order
        order = get_order(db, order_id)
    return render_template("cliente/espera.html", orden=order)


@cliente_bp.route("/resena", methods=["GET", "POST"])
def resena():
    if request.method == "POST":
        pid = request.form.get("producto_id", type=int)
        cal = request.form.get("calificacion", type=int)
        com = request.form.get("comentario", "")
        if pid and cal:
            db = _mongo()
            if db is not None:
                from db.nosql.models import add_review
                add_review(db, pid, cal, com)
        return redirect(url_for("cliente.menu"))
    prods = get_productos()
    return render_template("cliente/resena.html", productos=prods)


@cliente_bp.route("/api/cart")
def api_get_cart():
    db = _mongo()
    if db is not None:
        from db.nosql.models import get_cart
        cart = get_cart(db, _sid())
    else:
        cart = session.get("cart", _cart_empty())
    return jsonify(cart or _cart_empty())
