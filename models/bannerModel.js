const mongoose = require("mongoose");

const bannerSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            trim: true,
        },
        image_url: {
            type: String,
            required: true,
            trim: true,
        },
        link_url: {
            type: String,
            trim: true,
        },
        order: {
            type: Number,
            default: 0,
        },
        is_active: {
            type: Boolean,
            default: true,
        },
        start_date: {
            type: Date,
            default: Date.now,
        },
        end_date: {
            type: Date,
        },
        banner_created_at: {
            type: Date,
            default: Date.now,
        },
        banner_updated_at: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

// Middleware để tự động cập nhật banner_updated_at
bannerSchema.pre('save', function(next) {
    this.banner_updated_at = new Date();
    next();
});

bannerSchema.pre('findOneAndUpdate', function(next) {
    this.set({ banner_updated_at: new Date() });
    next();
});

// Index để tối ưu tìm kiếm
bannerSchema.index({ is_active: 1, order: 1 });

module.exports = mongoose.model("banners", bannerSchema);
