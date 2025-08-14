const express = require("express");
const {
    getAllUsersController,
} = require("../controllers/employeeCtrl");
const authMiddleware = require("../middlewares/authMiddleware");

//router onject
const router = express.Router();

//routes
//GET METHOD || USERS
router.get("/getAllUsers", authMiddleware, getAllUsersController);

module.exports = router;