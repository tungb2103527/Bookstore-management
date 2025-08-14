const mongoose = require("mongoose");

const orderDetailSchema = new mongoose.Schema(
    {
        order_detail_price: {
            type: Number,
            required: true,
        },
        order_detail_quantity: {
            type: Number,
            required: true,
            min: 1,
        },
        // Foreign keys
        order: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "orders",
            required: true,
        },
        book: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "books",
            required: true,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("order_details", orderDetailSchema); 