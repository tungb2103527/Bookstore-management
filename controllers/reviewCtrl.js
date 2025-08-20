const Review = require("../models/reviewModel");
const Book = require("../models/bookModel");
const User = require("../models/userModel");

// Tạo đánh giá mới
const createReview = async (req, res) => {
    try {
        const { bookId, rating, comment } = req.body;
        const userId = req.user.id; // Lấy từ middleware auth

        // Kiểm tra xem user đã đánh giá sách này chưa
        const existingReview = await Review.findOne({ user: userId, book: bookId });
        if (existingReview) {
            return res.status(400).json({ message: "Bạn đã đánh giá sách này rồi" });
        }

        // Kiểm tra sách có tồn tại không
        const book = await Book.findById(bookId);
        if (!book) {
            return res.status(404).json({ message: "Không tìm thấy sách" });
        }

        // Tạo đánh giá mới
        const review = new Review({
            user: userId,
            book: bookId,
            review_rating: rating,
            review_comment: comment
        });

        await review.save();

        // Populate thông tin user để trả về
        await review.populate('user', 'name email');

        res.status(201).json({
            success: true,
            message: "Đánh giá đã được tạo thành công",
            data: review
        });
    } catch (error) {
        console.error("Error creating review:", error);
        res.status(500).json({ message: "Lỗi server", error: error.message });
    }
};

// Lấy tất cả đánh giá của một sách
const getReviewsByBook = async (req, res) => {
    try {
        const { bookId } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        // Kiểm tra sách có tồn tại không
        const book = await Book.findById(bookId);
        if (!book) {
            return res.status(404).json({ message: "Không tìm thấy sách" });
        }

        // Lấy đánh giá với phân trang
        const reviews = await Review.find({ book: bookId })
            .populate('user', 'name email')
            .sort({ review_created_at: -1 })
            .skip(skip)
            .limit(limit);

        // Đếm tổng số đánh giá
        const totalReviews = await Review.countDocuments({ book: bookId });

        // Tính thống kê đánh giá
        const ratingStats = await Review.aggregate([
            { $match: { book: book._id } },
            {
                $group: {
                    _id: null,
                    averageRating: { $avg: "$review_rating" },
                    totalReviews: { $sum: 1 },
                    ratingCounts: {
                        $push: "$review_rating"
                    }
                }
            }
        ]);

        const stats = ratingStats[0] || { averageRating: 0, totalReviews: 0, ratingCounts: [] };
        
        // Tính số lượng từng mức đánh giá
        const ratingDistribution = {};
        for (let i = 1; i <= 5; i++) {
            ratingDistribution[i] = stats.ratingCounts.filter(r => r === i).length;
        }

        res.json({
            success: true,
            data: {
                reviews,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(totalReviews / limit),
                    totalReviews,
                    hasNext: page * limit < totalReviews,
                    hasPrev: page > 1
                },
                stats: {
                    averageRating: Math.round(stats.averageRating * 10) / 10,
                    totalReviews: stats.totalReviews,
                    ratingDistribution
                }
            }
        });
    } catch (error) {
        console.error("Error getting reviews:", error);
        res.status(500).json({ message: "Lỗi server", error: error.message });
    }
};

// Cập nhật đánh giá
const updateReview = async (req, res) => {
    try {
        const { reviewId } = req.params;
        const { rating, comment } = req.body;
        const userId = req.user.id;

        const review = await Review.findById(reviewId);
        if (!review) {
            return res.status(404).json({ message: "Không tìm thấy đánh giá" });
        }

        // Kiểm tra quyền: chỉ user tạo review hoặc admin mới được sửa
        if (review.user.toString() !== userId && req.user.role !== 'admin') {
            return res.status(403).json({ message: "Không có quyền cập nhật đánh giá này" });
        }

        review.review_rating = rating;
        review.review_comment = comment;
        await review.save();

        await review.populate('user', 'name email');

        res.json({
            success: true,
            message: "Đánh giá đã được cập nhật thành công",
            data: review
        });
    } catch (error) {
        console.error("Error updating review:", error);
        res.status(500).json({ message: "Lỗi server", error: error.message });
    }
};

// Xóa đánh giá
const deleteReview = async (req, res) => {
    try {
        const { reviewId } = req.params;
        const userId = req.user.id;

        const review = await Review.findById(reviewId);
        if (!review) {
            return res.status(404).json({ message: "Không tìm thấy đánh giá" });
        }

        // Kiểm tra quyền: chỉ user tạo review hoặc admin mới được xóa
        if (review.user.toString() !== userId && req.user.role !== 'admin') {
            return res.status(403).json({ message: "Không có quyền xóa đánh giá này" });
        }

        await Review.findByIdAndDelete(reviewId);

        res.json({
            success: true,
            message: "Đánh giá đã được xóa thành công"
        });
    } catch (error) {
        console.error("Error deleting review:", error);
        res.status(500).json({ message: "Lỗi server", error: error.message });
    }
};

// Lấy đánh giá của user cho một sách cụ thể
const getUserReviewForBook = async (req, res) => {
    try {
        const { bookId } = req.params;
        const userId = req.user.id;

        const review = await Review.findOne({ user: userId, book: bookId })
            .populate('user', 'name email');

        res.json({
            success: true,
            data: review
        });
    } catch (error) {
        console.error("Error getting user review:", error);
        res.status(500).json({ message: "Lỗi server", error: error.message });
    }
};

// Admin: Lấy tất cả đánh giá (quản lý)
const getAllReviews = async (req, res) => {
    try {
        // Kiểm tra quyền admin hoặc employee
        if (req.user.role !== 'admin' && req.user.role !== 'employee') {
            return res.status(403).json({ message: "Chỉ admin và nhân viên mới có quyền truy cập" });
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;
        const { bookId, userId, rating, sortBy = 'review_created_at', sortOrder = 'desc', searchTerm } = req.query;

        // Xây dựng filter
        const filter = {};
        if (bookId) filter.book = bookId;
        if (userId) filter.user = userId;
        if (rating) filter.review_rating = parseInt(rating);

        // Xây dựng sort
        const sort = {};
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

        let reviews;
        let totalReviews;

        // Nếu có searchTerm, tìm kiếm theo tên sách
        if (searchTerm && searchTerm.trim()) {
            // Tìm kiếm sách theo tên
            const bookFilter = { name: { $regex: searchTerm, $options: 'i' } };
            const books = await Book.find(bookFilter).select('_id');
            const bookIds = books.map(book => book._id);

            // Thêm filter book vào filter hiện tại
            if (bookIds.length > 0) {
                filter.book = { $in: bookIds };
            } else {
                // Nếu không tìm thấy sách nào, trả về danh sách rỗng
                return res.json({
                    success: true,
                    data: {
                        reviews: [],
                        pagination: {
                            currentPage: page,
                            totalPages: 0,
                            totalReviews: 0,
                            hasNext: false,
                            hasPrev: false
                        }
                    }
                });
            }
        }

        reviews = await Review.find(filter)
            .populate('user', 'name email')
            .populate('book', 'name author')
            .sort(sort)
            .skip(skip)
            .limit(limit);

        totalReviews = await Review.countDocuments(filter);

        res.json({
            success: true,
            data: {
                reviews,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(totalReviews / limit),
                    totalReviews,
                    hasNext: page * limit < totalReviews,
                    hasPrev: page > 1
                }
            }
        });
    } catch (error) {
        console.error("Error getting all reviews:", error);
        res.status(500).json({ message: "Lỗi server", error: error.message });
    }
};

// Admin/Employee: Thống kê đánh giá
const getReviewStats = async (req, res) => {
    try {
        // Kiểm tra quyền admin hoặc employee
        if (req.user.role !== 'admin' && req.user.role !== 'employee') {
            return res.status(403).json({ message: "Chỉ admin và nhân viên mới có quyền truy cập" });
        }

        const stats = await Review.aggregate([
            {
                $group: {
                    _id: null,
                    totalReviews: { $sum: 1 },
                    averageRating: { $avg: "$review_rating" },
                    ratingDistribution: {
                        $push: "$review_rating"
                    }
                }
            }
        ]);

        const result = stats[0] || { totalReviews: 0, averageRating: 0, ratingDistribution: [] };
        
        // Tính phân bố đánh giá
        const ratingDistribution = {};
        for (let i = 1; i <= 5; i++) {
            ratingDistribution[i] = result.ratingDistribution.filter(r => r === i).length;
        }

        // Top sách được đánh giá nhiều nhất
        const topReviewedBooks = await Review.aggregate([
            {
                $group: {
                    _id: "$book",
                    reviewCount: { $sum: 1 },
                    averageRating: { $avg: "$review_rating" }
                }
            },
            {
                $sort: { reviewCount: -1 }
            },
            {
                $limit: 10
            },
            {
                $lookup: {
                    from: "books",
                    localField: "_id",
                    foreignField: "_id",
                    as: "bookInfo"
                }
            },
            {
                $unwind: "$bookInfo"
            },
            {
                $project: {
                    bookName: "$bookInfo.name",
                    author: "$bookInfo.author",
                    reviewCount: 1,
                    averageRating: { $round: ["$averageRating", 1] }
                }
            }
        ]);

        res.json({
            success: true,
            data: {
                totalReviews: result.totalReviews,
                averageRating: Math.round(result.averageRating * 10) / 10,
                ratingDistribution,
                topReviewedBooks
            }
        });
    } catch (error) {
        console.error("Error getting review stats:", error);
        res.status(500).json({ message: "Lỗi server", error: error.message });
    }
};

module.exports = {
    createReview,
    getReviewsByBook,
    updateReview,
    deleteReview,
    getUserReviewForBook,
    getAllReviews,
    getReviewStats
}; 