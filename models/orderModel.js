const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
    {
        order_note: {
            type: String,
            default: "",
        },
        order_total_price: {
            type: Number,
            required: true,
        },
        order_shipping_fee: {
            type: Number,
            default: 0,
        },
        order_discount_amount: {
            type: Number,
            default: 0,
        },
        order_coupon: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "coupons",
        },
        order_order_date: {
            type: Date,
            default: Date.now,
        },
        order_delivery_date: {
            type: Date,
        },
        order_cancel_date: {
            type: Date,
        },
        // Foreign keys
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "users",
            required: true,
        },
        order_status: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "order_statuses",
            required: true,
        },
        payment_method: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "payment_methods",
            required: true,
        },
        payment_status: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "payment_statuses",
            required: true,
        },
        address: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "addresses",
            required: true,
        },
        // VNPAY payment fields
        vnp_transaction_ref: {
            type: String,
            default: null,
        },
        vnp_transaction_no: {
            type: String,
            default: null,
        },
        vnp_bank_code: {
            type: String,
            default: null,
        },
        vnp_pay_date: {
            type: String,
            default: null,
        },
        vnp_response_code: {
            type: String,
            default: null,
        },
        vnp_create_date: {
            type: String,
            default: null,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("orders", orderSchema); 