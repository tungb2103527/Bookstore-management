const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        _id: mongoose.Schema.Types.ObjectId, // Giữ ID cố định cho bảng con
        name: {
            type: String,
            required: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
        },
        password: {
            type: String,
            required: true,
        },
        phone: {
            type: String,
            required: false,
        },
        address: {
            type: String,
            required: false,
        },
        role: {
            type: String,
            enum: ["admin", "employee", "customer"],
            required: false,
            default: "customer",
        },
        isBlocked: {
            type: Boolean,
            default: false,
        },
        status: {
            type: String,
            default: "",
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("users", userSchema);