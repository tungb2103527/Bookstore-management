const express = require("express");
const router = express.Router();
const {
    createReview,
    getReviewsByBook,
    updateReview,
    deleteReview,
    getUserReviewForBook,
    getAllReviews,
    getReviewStats
} = require("../controllers/reviewCtrl");

// Middleware để kiểm tra authentication
const authMiddleware = require("../middlewares/authMiddleware");

// Routes cho customer (cần đăng nhập)
router.post("/", authMiddleware, createReview); // Tạo đánh giá mới
router.get("/book/:bookId", getReviewsByBook); // Lấy đánh giá của sách (public)
router.get("/user/book/:bookId", authMiddleware, getUserReviewForBook); // Lấy đánh giá của user cho sách
router.put("/:reviewId", authMiddleware, updateReview); // Cập nhật đánh giá
router.delete("/:reviewId", authMiddleware, deleteReview); // Xóa đánh giá

// Routes cho admin (cần đăng nhập và có role admin)
router.get("/admin/all", authMiddleware, getAllReviews); // Lấy tất cả đánh giá
router.get("/admin/stats", authMiddleware, getReviewStats); // Thống kê đánh giá

module.exports = router; 