from pymongo import MongoClient


def init_mongo(uri, db_name):
    client = MongoClient(uri)
    return client[db_name]
