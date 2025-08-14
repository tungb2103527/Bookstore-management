# backend/clip_api/search_by_image.py
from fastapi import APIRouter, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
import numpy as np
import torch
from PIL import Image, UnidentifiedImageError
from transformers import CLIPProcessor, CLIPModel
from sklearn.preprocessing import normalize
import io
import logging

router = APIRouter()

# Logging (tùy chọn để debug)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Load CLIP model và processor
model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")

# Load embeddings từ file (embedding của ảnh bìa hoặc tiêu đề sách)
try:
    text_features = np.load("embeddings.npy")
    if text_features.ndim != 2 or text_features.shape[0] == 0:
        raise ValueError("embeddings.npy không hợp lệ hoặc rỗng.")
    text_features = normalize(text_features, axis=1)  # Normalize để so sánh cosine chính xác
except Exception as e:
    logger.error(f"Lỗi khi load embeddings.npy: {e}")
    raise RuntimeError("Không thể load embeddings từ embeddings.npy.")

# Load metadata (tên sách)
try:
    with open("books_metadata.txt", "r", encoding="utf-8") as f:
        book_titles = [line.strip() for line in f.readlines()]
    if len(book_titles) != text_features.shape[0]:
        raise ValueError("Số lượng metadata không khớp với số lượng embeddings.")
except Exception as e:
    logger.error(f"Lỗi khi load books_metadata.txt: {e}")
    raise RuntimeError("Không thể load metadata từ books_metadata.txt.")


@router.post("/search-by-image")
async def search_by_image(file: UploadFile = File(...)):
    try:
        # Đọc ảnh
        image_bytes = await file.read()

        try:
            pil_image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        except UnidentifiedImageError:
            raise HTTPException(status_code=400, detail="Không thể đọc ảnh, định dạng không hợp lệ.")

        # Chuyển ảnh thành embedding
        inputs = processor(images=pil_image, return_tensors="pt")
        with torch.no_grad():
            image_features = model.get_image_features(**inputs)
            image_features /= image_features.norm(p=2, dim=-1, keepdim=True)

        # So sánh với text/image embeddings đã lưu
        image_vector = image_features.cpu().numpy()  # shape (1, 512)
        similarities = np.dot(text_features, image_vector.T).squeeze()  # shape (n,)

        # Nếu similarity cao nhất quá thấp → không khớp
        max_score = float(similarities.max())
        if max_score < 0.2:
            return JSONResponse(content={"book": [], "message": "Không tìm thấy sách phù hợp", "max_score": max_score})

        # Trả về top 5 kết quả
        top_indices = similarities.argsort()[-5:][::-1]
        matched_books = [
            {"name": book_titles[i], "score": float(similarities[i])}
            for i in top_indices
        ]

        return JSONResponse(content={
            "book": matched_books,
            "max_score": max_score
        })

    except HTTPException as e:
        raise e
    except Exception as e:
        logger.error(f"Lỗi khi xử lý ảnh: {e}")
        raise HTTPException(status_code=500, detail=f"Lỗi server: {str(e)}")

# backend/clip_api/search_by_image.py

# from fastapi import APIRouter, File, UploadFile, HTTPException
# from fastapi.responses import JSONResponse
# import numpy as np
# import torch
# from PIL import Image
# from transformers import CLIPProcessor, CLIPModel
# import io
# import json

# router = APIRouter()

# # Load CLIP model và processor
# model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
# processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")

# # Load embeddings và metadata
# try:
#     image_embeddings = np.load("embeddings.npy")  # (num_books, 512)
#     with open("books_metadata.json", "r", encoding="utf-8") as f:
#         books_metadata = json.load(f)  # [{ "name": ..., "image": ... }, ...]
# except Exception as e:
#     raise RuntimeError(f"Không thể load dữ liệu embedding: {e}")

# @router.post("/search-by-image")
# async def search_by_image(file: UploadFile = File(...)):
#     try:
#         # Đọc và xử lý ảnh upload
#         image_bytes = await file.read()
#         pil_image = Image.open(io.BytesIO(image_bytes)).convert("RGB")

#         # Trích xuất embedding ảnh upload
#         inputs = processor(images=pil_image, return_tensors="pt")
#         with torch.no_grad():
#             image_features = model.get_image_features(**inputs)
#             image_features /= image_features.norm(p=2, dim=-1, keepdim=True)

#         # So sánh với các ảnh đã lưu (cosine similarity)
#         image_vector = image_features.cpu().numpy()
#         similarities = np.dot(image_embeddings, image_vector.T).squeeze()  # shape: (num_books,)

#         # Top 5 sách có ảnh gần nhất
#         top_indices = similarities.argsort()[-5:][::-1]
#         matched_books = [books_metadata[i] for i in top_indices]

#         return JSONResponse(content={"books": matched_books})
#     except Exception as e:
#         raise HTTPException(status_code=500, detail=f"Lỗi xử lý ảnh: {e}")