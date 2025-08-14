const mongoose = require("mongoose");

const roleSchema = new mongoose.Schema(
    {
        role_name: {
            type: String,
            required: true,
            unique: true,
            enum: [
                "admin",        // Quản trị viên
                "employee",     // Nhân viên
                "customer"      // Khách hàng
            ],
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("roles", roleSchema); 