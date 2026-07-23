from flask import Flask, redirect, url_for
from config import SQLITE_DB, MONGO_URI, MONGO_DB
from db.sql.connection import init_sqlite

app = Flask(__name__)
app.secret_key = "cafe-aroma-secret-2026"

mongo_db = None


def create_app():
    global mongo_db
    init_sqlite(SQLITE_DB)

    try:
        from db.nosql.connection import init_mongo
        mongo_db = init_mongo(MONGO_URI, MONGO_DB)
        app.extensions["mongo_db"] = mongo_db
        print("MongoDB conectado")
    except Exception as e:
        print(f"MongoDB no disponible: {e}")
        mongo_db = None

    from routes.cliente import cliente_bp
    from routes.personal import personal_bp

    app.register_blueprint(cliente_bp)
    app.register_blueprint(personal_bp)

    @app.route("/")
    def index():
        return redirect(url_for("cliente.menu"))

    return app


if __name__ == "__main__":
    create_app()
    app.run(debug=True, port=5000, use_reloader=False)
