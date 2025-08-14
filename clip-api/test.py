from pymongo import MongoClient
from tqdm import tqdm
client = MongoClient("mongodb://localhost:27017")
db = client["bookstoremanagement"]
collection = db["books"]

print("Tổng số sách:", collection.count_documents({}))
print("Sách có ảnh:", collection.count_documents({"image": {"$exists": True, "$ne": ""}}))
print("5 sách có ảnh:")
for book in collection.find({"image": {"$exists": True, "$ne": ""}}).limit(5):
    print(book["name"], book["image"])
for book in tqdm(collection.find({"image": {"$exists": True, "$ne": ""}})):
    image_url = book["image"]
    print(f"📷 {book.get('name', '')} → {image_url}")
print(collection.find_one())
