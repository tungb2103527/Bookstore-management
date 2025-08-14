const express = require("express");
const router = express.Router();
const {
    createCoupon,
    getAllCoupons,
    getCouponById,
    updateCoupon,
    deleteCoupon,
    toggleCouponStatus,
    validateCoupon,
    getCouponStats
} = require("../controllers/couponCtrl");

const authMiddleware = require("../middlewares/authMiddleware");

// Test route
router.get("/test", (req, res) => {
    res.json({ message: "Coupon routes working!" });
});

// Admin routes (cần đăng nhập và có role admin)
router.post("/", authMiddleware, createCoupon);
router.get("/admin/all", authMiddleware, getAllCoupons);
router.get("/admin/stats", authMiddleware, getCouponStats);
router.get("/admin/:id", authMiddleware, getCouponById);
router.put("/admin/:id", authMiddleware, updateCoupon);
router.delete("/admin/:id", authMiddleware, deleteCoupon);
router.patch("/admin/:id/toggle", authMiddleware, toggleCouponStatus);

// Customer routes (cần đăng nhập)
router.post("/validate", authMiddleware, validateCoupon);

// Public routes (không cần đăng nhập)
router.post("/validate-public", validateCoupon); // Route public để validate coupon

module.exports = router; 