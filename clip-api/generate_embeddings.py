# generate_embeddings.py
import pymongo
import numpy as np
import torch
from transformers import CLIPProcessor, CLIPModel

# Kết nối MongoDB
client = pymongo.MongoClient("mongodb+srv://tungb2103527:mQu0F8mIO2v6nry4@cluster0.jd7nr8c.mongodb.net")
db = client["bookstoremanagement"]
collection = db["books"]

# Lấy tiêu đề sách từ MongoDB
book_docs = list(collection.find({}, {"name": 1}))
book_titles = [doc["name"] for doc in book_docs]

if not book_titles:
    raise ValueError("Không tìm thấy tiêu đề sách nào trong MongoDB!")

print(f"✅ Đã lấy {len(book_titles)} tiêu đề sách")

# Load model CLIP
model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")

# Tạo embedding
inputs = processor(text=book_titles, return_tensors="pt", padding=True, truncation=True)
with torch.no_grad():
    text_features = model.get_text_features(**inputs)
    text_features /= text_features.norm(p=2, dim=-1, keepdim=True)

# Lưu
np.save("embeddings.npy", text_features.numpy())
with open("books_metadata.txt", "w", encoding="utf-8") as f:
    for title in book_titles:
        f.write(title + "\n")

print("🎉 Đã lưu embeddings.npy và books_metadata.txt")

# import torch
# import json
# import numpy as np
# import requests
# from PIL import Image
# from io import BytesIO
# from pymongo import MongoClient
# from transformers import CLIPProcessor, CLIPModel
# from tqdm import tqdm

# # --- 1. Kết nối MongoDB ---
# client = MongoClient("mongodb://localhost:27017")
# db = client["bookstoremanagement"]
# collection = db["books"]

# # --- 2. Load mô hình CLIP ---
# device = "cuda" if torch.cuda.is_available() else "cpu"
# model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32").to(device)
# processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")

# # --- 3. Khởi tạo danh sách lưu ---
# all_embeddings = []
# books_metadata = []

# print("🔎 Đang lấy dữ liệu sách từ MongoDB...")

# # --- 4. Lặp qua từng sách ---
# for book in tqdm(collection.find({"image": {"$exists": True, "$ne": ""}})):
#     image_url = book["image"]

#     try:
#         response = requests.get(image_url, timeout=10)
#         response.raise_for_status()
#         image = Image.open(BytesIO(response.content)).convert("RGB")
#     except Exception as e:
#         print(f"❌ Không tải được ảnh từ {image_url} — lỗi: {e}")
#         continue

#     try:
#         inputs = processor(images=image, return_tensors="pt").to(device)
#         with torch.no_grad():
#             image_features = model.get_image_features(**inputs)
#             image_features = image_features / image_features.norm(p=2, dim=-1, keepdim=True)

#         all_embeddings.append(image_features.cpu().numpy())
#         books_metadata.append({
#             "id": str(book["_id"]),
#             "name": book.get("name", ""),
#             "image": book.get("image", "")
#         })

#     except Exception as e:
#         print(f"⚠️ Lỗi khi xử lý ảnh {image_url} — {e}")

# # --- 5. Lưu lại nếu có dữ liệu ---
# if not all_embeddings:
#     raise ValueError("Không có embedding nào được tạo. Hãy kiểm tra ảnh hoặc kết nối mạng.")

# # Lưu embeddings
# all_embeddings = np.concatenate(all_embeddings, axis=0)
# np.save("embeddings.npy", all_embeddings)

# # Lưu metadata
# with open("books_metadata.json", "w", encoding="utf-8") as f:
#     json.dump(books_metadata, f, ensure_ascii=False, indent=2)

# print("✅ Tạo embedding từ ảnh Cloudinary thành công.")
# print(f"🔢 Số lượng sách: {len(books_metadata)}")