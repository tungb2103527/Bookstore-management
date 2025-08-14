const mongoose = require("mongoose");

const cartItemSchema = new mongoose.Schema(
    {
        cart_item_quantity: {
            type: Number,
            required: true,
            min: 1,
        },
        cart_item_price: {
            type: Number,
            required: true,
        },
        // Foreign keys
        cart: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "carts",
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

// Đảm bảo mỗi sách chỉ xuất hiện một lần trong cart
cartItemSchema.index({ cart: 1, book: 1 }, { unique: true });

module.exports = mongoose.model("cart_items", cartItemSchema); 