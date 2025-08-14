from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from search_by_image import router as search_router

app = FastAPI()

# Cho phép React frontend truy cập
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Thay bằng frontend thật nếu cần
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Gắn router
app.include_router(search_router)
