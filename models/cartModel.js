const mongoose = require("mongoose");

const cartSchema = new mongoose.Schema(
    {
        cart_total_price: {
            type: Number,
            default: 0,
        },
        // Foreign keys
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "users",
            required: true,
            unique: true, // Mỗi user chỉ có một cart
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("carts", cartSchema); 