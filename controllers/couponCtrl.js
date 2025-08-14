const Coupon = require("../models/couponModel");
const Book = require("../models/bookModel");

// 📌 Tạo coupon mới
const createCoupon = async (req, res) => {
    try {
        const {
            coupon_code,
            coupon_name,
            coupon_description,
            discount_type,
            discount_value,
            minimum_order_amount,
            maximum_discount_amount,
            usage_limit,
            valid_from,
            valid_until,
            applicable_books,
            applicable_categories
        } = req.body;

        // Kiểm tra các trường bắt buộc
        if (!coupon_code || !coupon_name || !discount_type || !discount_value || !minimum_order_amount || !usage_limit || !valid_from || !valid_until) {
            return res.status(400).json({
                success: false,
                message: "Vui lòng điền đầy đủ thông tin bắt buộc",
            });
        }

        // Kiểm tra coupon code đã tồn tại chưa
        const existingCoupon = await Coupon.findOne({ coupon_code: coupon_code?.toUpperCase() });
        if (existingCoupon) {
            return res.status(400).json({
                success: false,
                message: "Mã coupon đã tồn tại",
            });
        }

        // Tạo coupon mới
        const newCoupon = new Coupon({
            coupon_code: coupon_code?.toUpperCase(),
            coupon_name,
            coupon_description,
            discount_type,
            discount_value,
            minimum_order_amount,
            maximum_discount_amount,
            usage_limit,
            valid_from: new Date(valid_from),
            valid_until: new Date(valid_until),
            applicable_books,
            applicable_categories
        });

        await newCoupon.save();

        res.status(201).json({
            success: true,
            message: "Tạo coupon thành công",
            data: newCoupon,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// 📌 Lấy tất cả coupons (có phân trang và tìm kiếm)
const getAllCoupons = async (req, res) => {
    try {
        const { page = 1, limit = 10, search = "", status = "" } = req.query;
        const skip = (page - 1) * limit;

        // Xây dựng query
        let query = {};
        
        if (search) {
            query.$or = [
                { coupon_code: { $regex: search, $options: 'i' } },
                { coupon_name: { $regex: search, $options: 'i' } },
                { coupon_description: { $regex: search, $options: 'i' } }
            ];
        }

        if (status === "active") {
            query.is_active = true;
            query.valid_from = { $lte: new Date() };
            query.valid_until = { $gte: new Date() };
        } else if (status === "inactive") {
            query.is_active = false;
        } else if (status === "expired") {
            query.valid_until = { $lt: new Date() };
        }

        const coupons = await Coupon.find(query)
            .populate('applicable_books', 'book_title book_author')
            .populate('applicable_categories', 'name')
            .sort({ coupon_created_at: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Coupon.countDocuments(query);

        res.status(200).json({
            success: true,
            data: coupons,
            pagination: {
                current_page: parseInt(page),
                total_pages: Math.ceil(total / limit),
                total_items: total,
                items_per_page: parseInt(limit)
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// 📌 Lấy coupon theo ID
const getCouponById = async (req, res) => {
    try {
        const coupon = await Coupon.findById(req.params.id)
            .populate('applicable_books', 'book_title book_author book_price')
            .populate('applicable_categories', 'name');

        if (!coupon) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy coupon",
            });
        }

        res.status(200).json({
            success: true,
            data: coupon,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// 📌 Cập nhật coupon
const updateCoupon = async (req, res) => {
    try {
        const {
            coupon_name,
            coupon_description,
            discount_type,
            discount_value,
            minimum_order_amount,
            maximum_discount_amount,
            usage_limit,
            valid_from,
            valid_until,
            applicable_books,
            applicable_categories
        } = req.body;

        const coupon = await Coupon.findById(req.params.id);
        if (!coupon) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy coupon",
            });
        }

        // Cập nhật thông tin
        const updatedCoupon = await Coupon.findByIdAndUpdate(
            req.params.id,
            {
                coupon_name,
                coupon_description,
                discount_type,
                discount_value,
                minimum_order_amount,
                maximum_discount_amount,
                usage_limit,
                valid_from: new Date(valid_from),
                valid_until: new Date(valid_until),
                applicable_books,
                applicable_categories
            },
            { new: true }
        ).populate('applicable_books', 'book_title book_author')
         .populate('applicable_categories', 'name');

        res.status(200).json({
            success: true,
            message: "Cập nhật coupon thành công",
            data: updatedCoupon,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// 📌 Xóa coupon
const deleteCoupon = async (req, res) => {
    try {
        const coupon = await Coupon.findById(req.params.id);
        if (!coupon) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy coupon",
            });
        }

        await Coupon.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: "Xóa coupon thành công",
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// 📌 Toggle trạng thái active/inactive của coupon
const toggleCouponStatus = async (req, res) => {
    try {
        const coupon = await Coupon.findById(req.params.id);
        if (!coupon) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy coupon",
            });
        }

        coupon.is_active = !coupon.is_active;
        await coupon.save();

        res.status(200).json({
            success: true,
            message: `Coupon đã được ${coupon.is_active ? 'kích hoạt' : 'vô hiệu hóa'}`,
            data: coupon,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// 📌 Validate coupon cho khách hàng (có thể có hoặc không có user)
const validateCoupon = async (req, res) => {
    try {
        const { coupon_code, order_amount, book_ids = [] } = req.body;
        const userId = req.user?.id; // Lấy userId từ token nếu có

        // Validation dữ liệu đầu vào
        if (!coupon_code || !order_amount) {
            return res.status(400).json({
                success: false,
                message: "Thiếu thông tin bắt buộc: mã coupon và giá trị đơn hàng",
            });
        }

        // Tìm coupon theo code
        const coupon = await Coupon.findOne({ 
            coupon_code: coupon_code.toUpperCase(),
            is_active: true
        });

        if (!coupon) {
            return res.status(404).json({
                success: false,
                message: "Mã coupon không hợp lệ hoặc đã bị vô hiệu hóa",
            });
        }

        // Kiểm tra thời gian hiệu lực
        const now = new Date();
        if (now < coupon.valid_from || now > coupon.valid_until) {
            return res.status(400).json({
                success: false,
                message: "Coupon đã hết hạn hoặc chưa có hiệu lực",
            });
        }

        // Kiểm tra số lần sử dụng
        if (coupon.used_count >= coupon.usage_limit) {
            return res.status(400).json({
                success: false,
                message: "Coupon đã hết lượt sử dụng",
            });
        }

        // Kiểm tra giá trị đơn hàng tối thiểu
        if (order_amount < coupon.minimum_order_amount) {
            return res.status(400).json({
                success: false,
                message: `Đơn hàng phải có giá trị tối thiểu ${coupon.minimum_order_amount.toLocaleString('vi-VN')} VNĐ`,
            });
        }

        // Kiểm tra sách áp dụng (nếu có)
        if (coupon.applicable_books && coupon.applicable_books.length > 0) {
            const validBooks = book_ids.some(bookId => 
                coupon.applicable_books.includes(bookId)
            );
            if (!validBooks) {
                return res.status(400).json({
                    success: false,
                    message: "Coupon không áp dụng cho sản phẩm trong giỏ hàng",
                });
            }
        }

        // Kiểm tra xem user đã sử dụng coupon này chưa (chỉ khi có userId)
        if (userId) {
            const Order = require("../models/orderModel");
            const existingOrder = await Order.findOne({
                user: userId,
                order_coupon: coupon._id
            });

            if (existingOrder) {
                return res.status(400).json({
                    success: false,
                    message: "Bạn đã sử dụng mã giảm giá này trước đó",
                });
            }
        }

        // Tính toán giảm giá
        let discountAmount = 0;
        if (coupon.discount_type === "percentage") {
            discountAmount = (order_amount * coupon.discount_value) / 100;
            if (coupon.maximum_discount_amount && discountAmount > coupon.maximum_discount_amount) {
                discountAmount = coupon.maximum_discount_amount;
            }
        } else {
            discountAmount = coupon.discount_value;
        }

        // Đảm bảo discount không vượt quá tổng tiền hàng
        if (discountAmount > order_amount) {
            discountAmount = order_amount;
        }

        res.status(200).json({
            success: true,
            message: "Coupon hợp lệ",
            data: {
                coupon: {
                    _id: coupon._id,
                    coupon_code: coupon.coupon_code,
                    coupon_name: coupon.coupon_name,
                    discount_type: coupon.discount_type,
                    discount_value: coupon.discount_value,
                    maximum_discount_amount: coupon.maximum_discount_amount,
                    minimum_order_amount: coupon.minimum_order_amount
                },
                discount_amount: discountAmount,
                final_amount: order_amount - discountAmount
            }
        });
    } catch (error) {
        console.error("Lỗi khi validate coupon:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server khi kiểm tra coupon",
            error: error.message,
        });
    }
};

// 📌 Lấy thống kê coupon
const getCouponStats = async (req, res) => {
    try {
        const totalCoupons = await Coupon.countDocuments();
        const activeCoupons = await Coupon.countDocuments({ 
            is_active: true,
            valid_from: { $lte: new Date() },
            valid_until: { $gte: new Date() }
        });
        const expiredCoupons = await Coupon.countDocuments({
            valid_until: { $lt: new Date() }
        });
        const inactiveCoupons = await Coupon.countDocuments({ is_active: false });

        // Top 5 coupons được sử dụng nhiều nhất
        const topUsedCoupons = await Coupon.find({})
            .sort({ used_count: -1 })
            .limit(5)
            .select('coupon_code coupon_name used_count usage_limit');

        res.status(200).json({
            success: true,
            data: {
                total_coupons: totalCoupons,
                active_coupons: activeCoupons,
                expired_coupons: expiredCoupons,
                inactive_coupons: inactiveCoupons,
                top_used_coupons: topUsedCoupons
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

module.exports = {
    createCoupon,
    getAllCoupons,
    getCouponById,
    updateCoupon,
    deleteCoupon,
    toggleCouponStatus,
    validateCoupon,
    getCouponStats
};
