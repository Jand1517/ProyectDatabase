import os
from functools import wraps
from flask import Blueprint, render_template, request, jsonify, current_app, send_from_directory, session, redirect, url_for
from werkzeug.utils import secure_filename
from config import UPLOAD_FOLDER, ALLOWED_EXTENSIONS, ADMIN_PASSWORD
from db.sql.models import (
    get_categorias, get_all_productos, get_producto,
    create_producto, update_producto, delete_producto,
)

personal_bp = Blueprint("personal", __name__)


def _mongo():
    db = current_app.extensions.get("mongo_db")
    return db if "mongo_db" in current_app.extensions else None


def _allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get("admin_auth"):
            return redirect(url_for("personal.login"))
        return f(*args, **kwargs)
    return decorated


@personal_bp.route("/personal/login", methods=["GET", "POST"])
def login():
    error = None
    if request.method == "POST":
        password = request.form.get("password", "")
        if password == ADMIN_PASSWORD:
            session["admin_auth"] = True
            return redirect(url_for("personal.ordenes"))
        error = "Contrasena incorrecta"
    return render_template("personal/login.html", error=error)


@personal_bp.route("/personal/logout")
def logout():
    session.pop("admin_auth", None)
    return redirect(url_for("cliente.menu"))


@personal_bp.route("/personal/ordenes")
@admin_required
def ordenes():
    db = _mongo()
    orders = []
    pendientes = 0
    if db is not None:
        from db.nosql.models import get_orders, get_pending_orders_count
        estado = request.args.get("estado")
        orders = get_orders(db, estado=estado)
        pendientes = get_pending_orders_count(db)
    return render_template("personal/ordenes.html", ordenes=orders, pendientes=pendientes)


@personal_bp.route("/personal/api/order/<order_id>/status", methods=["POST"])
@admin_required
def api_update_order(order_id):
    db = _mongo()
    if db is not None:
        from db.nosql.models import update_order_status
        data = request.json
        update_order_status(db, order_id, data["estado"])
    return jsonify({"ok": True})


@personal_bp.route("/personal/ventas")
@admin_required
def ventas():
    db = _mongo()
    sales = {"total": 0, "count": 0}
    orders = []
    if db is not None:
        from db.nosql.models import get_orders, get_daily_sales
        sales = get_daily_sales(db)
        orders = get_orders(db, estado="pagada")
    return render_template("personal/ventas.html", ventas=sales, ordenes=orders)


@personal_bp.route("/personal/admin_menu")
@admin_required
def admin_menu():
    cats = get_categorias()
    prods = get_all_productos()
    return render_template("personal/admin_menu.html", categorias=cats, productos=prods)


@personal_bp.route("/personal/api/producto", methods=["POST"])
@admin_required
def api_create_producto():
    data = request.json
    pid = create_producto(
        data["nombre"], data["precio"], data.get("descripcion", ""),
        data.get("imagen"), data["categoria_id"],
    )
    return jsonify({"ok": True, "id": pid})


@personal_bp.route("/personal/api/producto/<int:pid>", methods=["PUT"])
@admin_required
def api_update_producto(pid):
    data = request.json
    update_producto(
        pid, data["nombre"], data["precio"], data.get("descripcion", ""),
        data.get("imagen"), data["categoria_id"],
    )
    return jsonify({"ok": True})


@personal_bp.route("/personal/api/producto/<int:pid>", methods=["DELETE"])
@admin_required
def api_delete_producto(pid):
    delete_producto(pid)
    return jsonify({"ok": True})


@personal_bp.route("/personal/api/upload", methods=["POST"])
@admin_required
def api_upload_image():
    if "file" not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No selected file"}), 400
    if file and _allowed_file(file.filename):
        filename = secure_filename(file.filename)
        os.makedirs(UPLOAD_FOLDER, exist_ok=True)
        file.save(os.path.join(UPLOAD_FOLDER, filename))
        return jsonify({"ok": True, "filename": filename})
    return jsonify({"error": "File type not allowed"}), 400


@personal_bp.route("/images/productos/<filename>")
def uploaded_file(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)
