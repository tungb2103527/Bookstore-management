const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        category_created_at: {
            type: Date,
            default: Date.now,
        },
        category_updated_at: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

// Middleware để tự động cập nhật category_updated_at
categorySchema.pre('save', function(next) {
    this.category_updated_at = new Date();
    next();
});

categorySchema.pre('findOneAndUpdate', function(next) {
    this.set({ category_updated_at: new Date() });
    next();
});

module.exports = mongoose.model("categories", categorySchema)