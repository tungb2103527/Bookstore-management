const express = require("express");
const router = express.Router();
const {
    createBanner,
    getAllBanners,
    getBannerById,
    updateBanner,
    deleteBanner,
    toggleBannerStatus,
    getActiveBanners,
    getBannerStats
} = require("../controllers/bannerCtrl");

const authMiddleware = require("../middlewares/authMiddleware");
const upload = require("../middlewares/upload");

// 📌 Routes cho admin (cần đăng nhập và quyền admin)
router.post("/admin/banner", authMiddleware, upload.single("image"), createBanner);
router.get("/admin/banner", authMiddleware, getAllBanners);
router.get("/admin/banner/:id", authMiddleware, getBannerById);
router.put("/admin/banner/:id", authMiddleware, upload.single("image"), updateBanner);
router.delete("/admin/banner/:id", authMiddleware, deleteBanner);
router.patch("/admin/banner/:id/toggle", authMiddleware, toggleBannerStatus);
router.get("/admin/banner-stats", authMiddleware, getBannerStats);

// 📌 Routes cho public (không cần đăng nhập)
router.get("/banner/active", getActiveBanners);

module.exports = router;
