const mongoose = require("mongoose");

const orderStatusSchema = new mongoose.Schema(
    {
        order_status_name: {
            type: String,
            required: true,
            unique: true,
            enum: [
                "pending",           // Chờ xác nhận
                "preparing",         // Đang chuẩn bị
                "shipping",          // Đang vận chuyển
                "completed",         // Hoàn thành
                "cancelled"          // Đã hủy
            ],
        },
        display_name: {
            type: String,
            required: true,
            default: function() {
                const displayNames = {
                    "pending": "Chờ xác nhận",
                    "preparing": "Đang chuẩn bị",
                    "shipping": "Đang vận chuyển",
                    "completed": "Hoàn thành",
                    "cancelled": "Đã hủy"
                };
                return displayNames[this.order_status_name] || this.order_status_name;
            }
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("order_statuses", orderStatusSchema); 