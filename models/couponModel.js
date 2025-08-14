const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema(
    {
        coupon_code: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            uppercase: true,
        },
        coupon_name: {
            type: String,
            required: true,
            trim: true,
        },
        coupon_description: {
            type: String,
            trim: true,
        },
        discount_type: {
            type: String,
            enum: ["percentage", "fixed"],
            required: true,
        },
        discount_value: {
            type: Number,
            required: true,
            min: 0,
        },
        minimum_order_amount: {
            type: Number,
            required: true,
            min: 0,
        },
        maximum_discount_amount: {
            type: Number,
            min: 0,
        },
        usage_limit: {
            type: Number,
            required: true,
            min: 1,
        },
        used_count: {
            type: Number,
            default: 0,
            min: 0,
        },
        valid_from: {
            type: Date,
            required: true,
        },
        valid_until: {
            type: Date,
            required: true,
        },
        is_active: {
            type: Boolean,
            default: true,
        },
        applicable_books: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "books",
        }],
        applicable_categories: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "categories",
        }],
        coupon_created_at: {
            type: Date,
            default: Date.now,
        },
        coupon_updated_at: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

// Middleware để tự động cập nhật coupon_updated_at
couponSchema.pre('save', function(next) {
    this.coupon_updated_at = new Date();
    next();
});

couponSchema.pre('findOneAndUpdate', function(next) {
    this.set({ coupon_updated_at: new Date() });
    next();
});

// Index để tối ưu tìm kiếm
couponSchema.index({ is_active: 1, valid_from: 1, valid_until: 1 });

module.exports = mongoose.model("coupons", couponSchema);
