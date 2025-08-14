const express = require("express");
const {
    getAllUsersController,
    getAllAccountController,
    getAccountController,
    createAccountController,
    updateAccountController,
    deleteAccountController,
    getAllBookCategoryController,
    getBookCategoryByIdController,
    createBookCategoryController,
    updateBookCategoryController,
    deleteBookCategoryController,
    getAllBookController,
    getBookByIdController,
    createBookController,
    updateBookController,
    deleteBookController,
    getAllOrdersController,
    getOrderByIdController,
    updateOrderStatusController,
    getOrderStatusesController,
} = require("../controllers/adminCtrl");
const authMiddleware = require("../middlewares/authMiddleware");
const upload = require("../middlewares/upload");

//router onject
const router = express.Router();

//routes
//GET METHOD || USERS
router.get("/getAllUsers", authMiddleware, getAllUsersController);

// Lấy danh sách tai khoan
router.get("/account", authMiddleware, getAllAccountController);

// Lấy mot tai khoan
router.get("/account/:id", authMiddleware, getAccountController);

//Them tai khoan
router.post("/account", authMiddleware, createAccountController);

//cap nhat tai khoan
router.put("/account/:id", authMiddleware, updateAccountController);

//Xoa tai khoan
router.delete("/account/:id", authMiddleware, deleteAccountController);

// Lấy danh sách danh mục
router.get(
    "/book-categories",
    authMiddleware,
    getAllBookCategoryController
);

// Lấy một danh mục
router.get(
    "/book-categories/:id",
    authMiddleware,
    getBookCategoryByIdController
);

// Thêm danh mục mới
router.post(
    "/book-categories",
    authMiddleware,
    createBookCategoryController
);

router.put(
    "/book-categories/:id",
    authMiddleware,
    updateBookCategoryController
);

// Xóa danh mục
router.delete(
    "/book-categories/:id",
    authMiddleware,
    deleteBookCategoryController
);

// Lấy danh sách san pham
router.get("/book", getAllBookController);

// Lấy thông tin một sản phẩm
router.get("/book/:id", getBookByIdController);

//Them san pham
router.post("/book", authMiddleware, upload.single("image"), createBookController);

// Cập nhật sản phẩm
router.put("/book/:id", authMiddleware, upload.single("image"), updateBookController);

//Xoa san pham
router.delete("/book/:id", authMiddleware, deleteBookController);

// ==================== ORDER MANAGEMENT ====================
//GET || GET ALL ORDERS
router.get("/orders", authMiddleware, getAllOrdersController);

//GET || GET ORDER BY ID
router.get("/orders/:id", authMiddleware, getOrderByIdController);

//PUT || UPDATE ORDER STATUS
router.put("/orders/:id/status", authMiddleware, updateOrderStatusController);

//PUT || CONFIRM ORDER
router.put("/orders/:id/confirm", authMiddleware, updateOrderStatusController);

//PUT || REJECT ORDER
router.put("/orders/:id/reject", authMiddleware, updateOrderStatusController);

//GET || GET ORDER STATUSES
router.get("/order-statuses", authMiddleware, getOrderStatusesController);

module.exports = router;