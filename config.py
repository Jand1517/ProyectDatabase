import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

SQLITE_DB = os.path.join(BASE_DIR, "db", "cafe_aroma.db")
UPLOAD_FOLDER = os.path.join(BASE_DIR, "static", "images", "productos")
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "gif", "webp"}

# Pega tu URI de MongoDB Atlas aqui
MONGO_URI = "mongodb+srv://bernank123_db_user:7AjXvXYQyBO5Vipj@cluster0.lidlss3.mongodb.net/?appName=Cluster0"
MONGO_DB = "cafe_aroma_nosql"

ADMIN_PASSWORD = "cafe2026"
