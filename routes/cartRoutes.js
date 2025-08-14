const express = require("express");
const {
    getCartController,
    addToCartController,
    updateCartItemController,
    removeFromCartController,
    clearCartController
} = require("../controllers/cartCtrl");
const authMiddleware = require("../middlewares/authMiddleware");

const router = express.Router();

// Tất cả routes đều yêu cầu authentication
router.use(authMiddleware);

// Lấy giỏ hàng
router.post("/get-cart", getCartController);

// Thêm sản phẩm vào giỏ hàng
router.post("/add-to-cart", addToCartController);

// Cập nhật số lượng sản phẩm
router.put("/update-cart-item", updateCartItemController);

// Xóa sản phẩm khỏi giỏ hàng
router.delete("/remove-from-cart/:cartItemId", removeFromCartController);

// Xóa toàn bộ giỏ hàng
router.delete("/clear-cart", clearCartController);

module.exports = router; 