const express = require("express");
const router = express.Router();
const upload = require("../middlewares/upload");
const multer = require("multer");

// Middleware bắt lỗi Multer
const multerErrorHandler = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        console.error("❌ Multer error:", err);
        return res.status(400).json({ success: false, message: "Lỗi Multer", error: err.message });
    } else if (err) {
        console.error("❌ Unknown error:", err);
        return res.status(500).json({ success: false, message: "Lỗi không xác định", error: err.message });
    }
    next();
};

router.post("/upload", upload.single("file"), (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: "Không có file nào được tải lên" });
        }

        const fileUrl = req.file.path; // Đường dẫn ảnh Cloudinary trả về
        console.log("📥 File đã tải lên:", req.file); // Kiểm tra log file
        res.json({ success: true, url: fileUrl });
    } catch (error) {
        next(error);
    }
}, multerErrorHandler);


module.exports = router;