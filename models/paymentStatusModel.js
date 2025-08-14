const mongoose = require("mongoose");

const paymentStatusSchema = new mongoose.Schema(
    {
        payment_status_name: {
            type: String,
            required: true,
            unique: true,
            enum: [
                "pending",      // Chờ thanh toán
                "paid",         // Đã thanh toán
                "failed",       // Thanh toán thất bại
                "refunded",     // Đã hoàn tiền
                "cancelled"     // Đã hủy
            ],
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("payment_statuses", paymentStatusSchema); 