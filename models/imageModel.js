const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema(
    {
        image_path: {
            type: String,
            required: true,
        },
        // Foreign keys
        book: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "books",
            required: true,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("images", imageSchema); 