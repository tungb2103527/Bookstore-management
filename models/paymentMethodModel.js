const mongoose = require("mongoose");

const paymentMethodSchema = new mongoose.Schema(
    {
        payment_method_name: {
            type: String,
            required: true,
            unique: true,
            enum: [
                "cash_on_delivery",    // Thanh toán khi nhận hàng
                "bank_transfer",       // Chuyển khoản ngân hàng
                "credit_card",         // Thẻ tín dụng
                "debit_card",          // Thẻ ghi nợ
                "e_wallet",            // Ví điện tử
                "momo",                // MoMo
                "zalopay",             // ZaloPay
                "vnpay"                // VNPay
            ],
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("payment_methods", paymentMethodSchema); 