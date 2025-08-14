const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
    {
        review_rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
        },
        review_comment: {
            type: String,
            required: true,
            maxlength: 1000,
        },
        review_created_at: {
            type: Date,
            default: Date.now,
        },
        // Foreign keys
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "users",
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

// Đảm bảo mỗi user chỉ review một lần cho mỗi sách
reviewSchema.index({ user: 1, book: 1 }, { unique: true });

module.exports = mongoose.model("reviews", reviewSchema); 