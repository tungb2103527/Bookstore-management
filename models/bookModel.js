const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema(
    {

        name: {
            type: String,
            required: true,
        },
        author: {
            type: String,
            required: true,
        },
        publisher: {
            type: String,
            required: true,
        },
        price: {
            type: Number,
            required: true,
        },
        quantity: {
            type: Number,
            required: true,
            min: 0,
        },
        description: {
            type: String,
        },
        isbn: {
            type: String,
            unique: true,
            sparse: true, // Cho phép null/undefined
        },
        image: {
            type: String,
            required: true,
        },
        created_at: {
            type: Date,
            default: Date.now,
        },
        updated_at: {
            type: Date,
            default: Date.now,
        },
        // Foreign keys
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "categories",
            required: true,
        },
    },
    { timestamps: true }
);

// Middleware để tự động cập nhật book_updated_at
bookSchema.pre('save', function(next) {
    this.updated_at = new Date();
    next();
});

bookSchema.pre('findOneAndUpdate', function(next) {
    this.set({ updated_at: new Date() });
    next();
});

module.exports = mongoose.model("books", bookSchema)