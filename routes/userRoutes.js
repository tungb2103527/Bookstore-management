const express = require("express");
const multer = require("multer");
const {
    loginController,
    registerController,
    authController,
    getAllProductController,
    searchProductByName,
    getProductByIdController,
    getUserAddressesController,
    createAddressController,
    updateAddressController,
    setDefaultAddressController,
    getUserOrdersController,
    getOrderDetailController,
    createOrderController,
    getUserProfileController,
    updateUserProfileController,
    changePasswordController,
    checkInventoryController,
} = require("../controllers/userCtrl");
const authMiddleware = require("../middlewares/authMiddleware");

//router object
const router = express.Router();

//routes
//LOGIN || POST
router.post("/login", loginController);

//REGISTER || POST
router.post("/register", registerController);

//Auth || POST
router.post("/getUserData", authMiddleware, authController);

// Lấy danh sách san pham
router.get("/product", getAllProductController);

// router
router.get("/product/search", searchProductByName);

// Lấy chi tiết sách theo ID
router.get("/product/:id", getProductByIdController);

// Address management routes
router.get("/addresses", authMiddleware, getUserAddressesController);
router.post("/addresses", authMiddleware, createAddressController);
router.put("/addresses/:id", authMiddleware, updateAddressController);
router.patch("/addresses/:id/default", authMiddleware, setDefaultAddressController);

// Order management routes
router.get("/orders", authMiddleware, getUserOrdersController);
router.get("/orders/:id", authMiddleware, getOrderDetailController);
router.post("/orders", authMiddleware, createOrderController);

// Inventory check route
router.post("/check-inventory", authMiddleware, checkInventoryController);

// Profile management routes
router.get("/profile", authMiddleware, getUserProfileController);
router.put("/profile", authMiddleware, updateUserProfileController);
router.put("/change-password", authMiddleware, changePasswordController);

module.exports = router;