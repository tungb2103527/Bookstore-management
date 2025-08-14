const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema(
    {
        address_province_name: {
            type: String,
            required: true,
        },
        address_district_name: {
            type: String,
            required: true,
        },
        address_ward_name: {
            type: String,
            required: true,
        },
        address_province_code: {
            type: String,
            required: true,
        },
        address_district_code: {
            type: String,
            required: true,
        },
        address_ward_code: {
            type: String,
            required: true,
        },
        address_detail: {
            type: String,
            required: true,
        },
        // Foreign keys
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "users",
            required: true,
        },
        isDefault: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("addresses", addressSchema); 