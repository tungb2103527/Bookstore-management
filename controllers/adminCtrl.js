const User = require("../models/userModel");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const bookCategory = require("../models/categoryModel");
const Book = require("../models/bookModel");
const Order = require("../models/orderModel");
const OrderDetail = require("../models/orderDetailModel");
const OrderStatus = require("../models/orderStatusModel");
const cloudinary = require("../config/cloudinary");
const path = require("path");

const getAllUsersController = async (req, res) => {
    try {
        const users = await User.find({});
        res.status(200).send({
            success: true,
            message: "users data list",
            data: users,
        });
    } catch (error) {
        console.log(error);
        res.status(500).send({
            success: false,
            message: "error while fetching users",
            error,
        });
    }
};

//Tai khoan
// 📌 Lấy danh sách tất cả tài khoản từ bảng users
const getAllAccountController = async (req, res) => {
    try {
        // Lấy danh sách tất cả tài khoản từ `users`, ẩn mật khẩu
        const users = await User.find({ status: { $ne: "pending" } }).select("-password");

        res.status(200).json({
            success: true,
            data: users,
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

// 📌 Lấy thông tin một tài khoản từ bảng users
const getAccountController = async (req, res) => {
    try {
        // Tìm user theo ID (ẩn mật khẩu)
        const user = await User.findById(req.params.id).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy tài khoản",
            });
        }

        res.status(200).json({
            success: true,
            data: user,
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

const createAccountController = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            phone,
            address,
            role,
            isBlocked,
        } = req.body;
        if (!role) role = "customer";

        if (!name || !email || !password || !phone || !address || !role) {
            return res
                .status(400)
                .json({ success: false, message: "Vui lòng nhập đầy đủ thông tin!" });
        }

        // Kiểm tra email đã tồn tại chưa
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res
                .status(400)
                .json({ success: false, message: "Email đã tồn tại!" });
        }

        // Mã hóa mật khẩu
        const hashedPassword = await bcrypt.hash(password, 10);

        // Tạo user mới
        const newUser = new User({
            _id: new mongoose.Types.ObjectId(),
            name,
            email,
            password: hashedPassword,
            phone,
            address,
            role,
            isBlocked: isBlocked || false,
        });

        // Lưu dữ liệu vào bảng users
        await newUser.save();

        res.status(201).json({
            success: true,
            message: "Tạo tài khoản thành công!",
            user: newUser,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Lỗi server", error });
    }
};

const updateAccountController = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, phone, address, role, isBlocked } = req.body;
        let { password } = req.body;

        let updateData = { name, email, phone, address, isBlocked };

        // Kiểm tra user có tồn tại không
        let existingUser = await User.findById(id);
        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: "Tài khoản không tồn tại!",
            });
        }

        // Nếu có email mới, kiểm tra xem có bị trùng không
        if (email && email !== existingUser.email) {
            const existingEmail = await User.findOne({ email });
            if (existingEmail && existingEmail._id.toString() !== id) {
                return res.status(400).json({
                    success: false,
                    message: "Email đã tồn tại!",
                });
            }
            updateData.email = email;
        }

        // Nếu có mật khẩu mới, mã hóa trước khi cập nhật
        if (password) {
            updateData.password = await bcrypt.hash(password, 10);
        } else {
            updateData.password = existingUser.password;
        }

        // Kiểm tra xem user có liên kết với đơn hàng không
        const hasLinkedOrders = await Order.exists({ user: id });

        if (existingUser.role !== role) {
            if (hasLinkedOrders) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Không thể cập nhật vai trò vì tài khoản đã có đơn hàng!",
                });
            }
        }

        // Cập nhật thông tin trong bảng User
        await User.findByIdAndUpdate(id, { ...updateData, role }, { new: true });

        res.status(200).json({
            success: true,
            message: "Cập nhật tài khoản thành công!",
        });
    } catch (error) {
        console.error(error); // Log lỗi chi tiết
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

const deleteAccountController = async (req, res) => {
    try {
        const { id } = req.params;

        // Kiểm tra xem tài khoản có tồn tại không
        let existingUser = await User.findById(id);

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: "Tài khoản không tồn tại!",
            });
        }

        // Kiểm tra xem tài khoản có trong Order không
        const hasLinkedOrders = await Order.exists({ user: id });

        if (hasLinkedOrders) {
            return res.status(400).json({
                success: false,
                message: "Không thể xóa tài khoản vì đã có đơn hàng!",
            });
        }

        // Xóa tài khoản trong bảng users
        await User.findByIdAndDelete(id);

        res.status(200).json({
            success: true,
            message: "Xóa tài khoản thành công!",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

//Danh muc
const getAllBookCategoryController = async (req, res) => {
    try {
        const bookCategories = await bookCategory.find();
        res.status(200).json({ success: true, data: bookCategories });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi server", error });
    }
};

const getBookCategoryByIdController = async (req, res) => {
    try {
        const bookCategoryById = await bookCategory.findById(req.params.id); // Tìm theo ID

        if (!bookCategoryById) {
            return res
                .status(404)
                .json({ success: false, message: "Không tìm thấy danh mục" });
        }

        res.status(200).json({ success: true, data: bookCategoryById });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Lỗi server", error });
    }
};

const createBookCategoryController = async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) {
            return res
                .status(400)
                .json({ success: false, message: "Tên danh mục là bắt buộc!" });
        }

        const existingBookCategory = await bookCategory.findOne({ name });
        if (existingBookCategory) {
            return res
                .status(400)
                .json({ success: false, message: "Danh mục đã tồn tại!" });
        }

        const newBookCategory = new bookCategory({ name });
        await newBookCategory.save();

        res.status(201).json({
            success: true,
            message: "Thêm danh mục thành công!",
            bookCategory: newBookCategory,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi server", error });
    }
};

const updateBookCategoryController = async (req, res) => {
    try {
        const { id } = req.params;
        const { name } = req.body;

        const updatedBookCategory = await bookCategory.findByIdAndUpdate(
            id,
            { name },
            { new: true }
        );

        if (!updatedBookCategory) {
            return res
                .status(404)
                .json({ success: false, message: "Danh mục không tồn tại!" });
        }

        res.status(200).json({
            success: true,
            message: "Cập nhật danh mục thành công!",
            bookCategory: updatedBookCategory,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Lỗi server", error });
    }
};

const deleteBookCategoryController = async (req, res) => {
    try {
        const { id } = req.params;

        // Kiểm tra xem danh mục có tồn tại không
        const category = await bookCategory.findById(id);
        if (!category) {
            return res
                .status(404)
                .json({ success: false, message: "Danh mục không tồn tại!" });
        }

        // Kiểm tra xem danh mục có sản phẩm nào thuộc về nó không
        const isCategoryUsed = await Book.exists({ category: id });

        if (isCategoryUsed) {
            return res.status(400).json({
                success: false,
                message: "Không thể xóa danh mục vì đã có sản phẩm sử dụng!",
            });
        }

        // Nếu không có sản phẩm nào thuộc danh mục này, tiến hành xóa
        await bookCategory.findByIdAndDelete(id);

        res
            .status(200)
            .json({ success: true, message: "Xóa danh mục thành công!" });
    } catch (error) {
        console.error("Lỗi khi xóa danh mục:", error);
        res.status(500).json({ success: false, message: "Lỗi server", error });
    }
};

const getAllBookController = async (req, res) => {
    try {
        const books = await Book.find()
            .populate("category")
            .sort({ name: 1 }) // Sắp xếp theo tên sản phẩm (A → Z)
            .collation({ locale: "en", strength: 1 })
            .exec();

        res.status(200).json({
            success: true,
            count: books.length,
            data: books,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Lỗi server" });
    }
};

const createBookController = async (req, res) => {
    try {
        console.log("=== CREATE BOOK DEBUG ===");
        console.log("req.body:", req.body);
        console.log("req.file:", req.file);
        console.log("req.files:", req.files);
        
        const { name, author, publisher, category, price, quantity, description, isbn } = req.body;

        // Kiểm tra xem có file ảnh được upload không
        if (!req.file) {
            console.log("❌ No file uploaded");
            return res.status(400).json({ 
                success: false, 
                message: "Vui lòng tải ảnh lên!" 
            });
        }

        // Tạo sản phẩm mới với URL ảnh từ Cloudinary
        console.log("✅ File uploaded successfully:");
        console.log("File path:", req.file.path);
        console.log("File URL:", req.file.path);
        
        const newBook = new Book({
            name,
            author,
            publisher,
            category,
            price,
            quantity,
            description,
            isbn,
            image: req.file.path, // URL đầy đủ từ Cloudinary middleware
        });

        await newBook.save();

        res.status(201).json({ success: true, data: newBook });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Lỗi server" });
    }
};

// Lấy thông tin một cuốn sách theo ID
const getBookByIdController = async (req, res) => {
    try {
        const book = await Book.findById(req.params.id).populate("category");
        
        if (!book) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy sách",
            });
        }

        res.status(200).json({
            success: true,
            data: book,
        });
    } catch (error) {
        console.error("Lỗi khi lấy thông tin sách:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// Cập nhật thông tin sách
const updateBookController = async (req, res) => {
    try {
        const { name, author, publisher, category, price, quantity, description, isbn } = req.body;
        
        const book = await Book.findById(req.params.id);
        if (!book) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy sách",
            });
        }

        let imageUrl = book.image; // Giữ ảnh cũ nếu không có ảnh mới

        // Nếu có file ảnh mới được upload
        if (req.file) {
            // Xóa ảnh cũ trên Cloudinary nếu có
            if (book.image && book.image.includes("res.cloudinary.com")) {
                const publicId = extractPublicId(book.image);
                if (publicId) {
                    await cloudinary.uploader.destroy(publicId);
                }
            }

            console.log("✅ New file uploaded for update:");
            console.log("New file path:", req.file.path);
            imageUrl = req.file.path; // URL đầy đủ từ Cloudinary middleware
        }

        // Cập nhật thông tin sách
        const updatedBook = await Book.findByIdAndUpdate(
            req.params.id,
            {
                name,
                author,
                publisher,
                category,
                price,
                quantity,
                description,
                isbn,
                image: imageUrl,
            },
            { new: true }
        ).populate("category");

        res.status(200).json({
            success: true,
            message: "Cập nhật sách thành công",
            data: updatedBook,
        });
    } catch (error) {
        console.error("Lỗi khi cập nhật sách:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

function extractPublicId(imageUrl) {
    try {
        const parts = imageUrl.split("/");
        const folderIndex = parts.findIndex((part) => part === "upload");
        const publicIdWithExtension = parts.slice(folderIndex + 1).join("/");
        const publicId = publicIdWithExtension.replace(/\.[^/.]+$/, ""); // xóa đuôi .jpg, .png,...
        return publicId;
    } catch (err) {
        return null;
    }
}

const deleteBookController = async (req, res) => {
    try {
        const book = await Book.findById(req.params.id);
        if (!book) {
            return res.status(404).json({ message: "Sản phẩm không tồn tại!" });
        }

        // Nếu ảnh là link Cloudinary thì mới xóa
        if (book.image && book.image.includes("res.cloudinary.com")) {
            // Trích xuất public_id từ URL ảnh Cloudinary
            const publicId = extractPublicId(book.image);
            if (publicId) {
                await cloudinary.uploader.destroy(publicId);
                console.log("✅ Ảnh Cloudinary đã bị xóa:", publicId);
            } else {
                console.warn("⚠️ Không thể trích xuất public_id từ URL:", book.image);
            }
        }

        // Xóa sản phẩm khỏi database
        await Book.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: "Xóa sản phẩm thành công!" });
    } catch (error) {
        console.error("Lỗi khi xóa sản phẩm:", error);
        res.status(500).json({ message: "Lỗi server!" });
    }
};

// ==================== ORDER MANAGEMENT ====================

// Lấy danh sách tất cả đơn hàng
const getAllOrdersController = async (req, res) => {
    try {
        const orders = await Order.find()
            .populate("order_status")
            .populate("payment_method")
            .populate("payment_status")
            .populate("address")
            .populate("user")
            .sort({ order_order_date: -1 });

        res.status(200).json({
            success: true,
            data: orders,
        });
    } catch (error) {
        console.error("Lỗi khi lấy danh sách đơn hàng:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// Lấy chi tiết đơn hàng
const getOrderByIdController = async (req, res) => {
    try {
        const orderId = req.params.id;

        const order = await Order.findById(orderId)
            .populate("order_status")
            .populate("payment_method")
            .populate("payment_status")
            .populate("address")
            .populate("user");

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy đơn hàng",
            });
        }

        // Lấy chi tiết sản phẩm trong đơn hàng
        const orderDetails = await OrderDetail.find({ order: orderId })
            .populate("book");

        const orderWithDetails = {
            ...order.toObject(),
            order_details: orderDetails,
        };

        res.status(200).json({
            success: true,
            data: orderWithDetails,
        });
    } catch (error) {
        console.error("Lỗi khi lấy chi tiết đơn hàng:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// Cập nhật trạng thái đơn hàng
const updateOrderStatusController = async (req, res) => {
    try {
        const orderId = req.params.id;
        const { order_status, action } = req.body;
        
        // Xác định action từ URL path
        let orderAction = action;
        if (req.path.includes('/confirm')) {
            orderAction = 'confirm';
        } else if (req.path.includes('/reject')) {
            orderAction = 'reject';
        }

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy đơn hàng",
            });
        }

        // Nếu có action cụ thể (confirm/reject), xử lý logic tương ứng
        if (orderAction === "confirm") {
            // Tìm trạng thái "đã xác nhận"
            const confirmedStatus = await OrderStatus.findOne({ order_status_name: "confirmed" });
            if (!confirmedStatus) {
                return res.status(400).json({
                    success: false,
                    message: "Không tìm thấy trạng thái 'đã xác nhận'",
                });
            }
            
            // Cập nhật trạng thái thành "đã xác nhận"
            order.order_status = confirmedStatus._id;
            
            // Kiểm tra phương thức thanh toán
            const PaymentMethod = require("../models/paymentMethodModel");
            const paymentMethod = await PaymentMethod.findById(order.payment_method);
            
            if (paymentMethod.payment_method_name === "vnpay") {
                // VNPay: kiểm tra xem đã thanh toán chưa
                const PaymentStatus = require("../models/paymentStatusModel");
                const currentPaymentStatus = await PaymentStatus.findById(order.payment_status);
                
                if (currentPaymentStatus.payment_status_name === "pending") {
                    // Nếu chưa thanh toán, trả về lỗi
                    return res.status(400).json({
                        success: false,
                        message: "Không thể xác nhận đơn hàng VNPay chưa thanh toán",
                    });
                }
            }
            
            await order.save();
            
            return res.status(200).json({
                success: true,
                message: "Xác nhận đơn hàng thành công! Đơn hàng đã chuyển sang trạng thái 'đã xác nhận'",
                data: order,
            });
            
        } else if (orderAction === "reject") {
            // Tìm trạng thái "đã hủy"
            const cancelledStatus = await OrderStatus.findOne({ order_status_name: "cancelled" });
            if (!cancelledStatus) {
                return res.status(400).json({
                    success: false,
                    message: "Không tìm thấy trạng thái 'đã hủy'",
                });
            }
            
            // Cập nhật trạng thái thành "đã hủy"
            order.order_status = cancelledStatus._id;
            order.order_cancel_date = new Date();
            
            // Hoàn trả số lượng sách về kho
            const OrderDetail = require("../models/orderDetailModel");
            const Book = require("../models/bookModel");
            
            const orderDetails = await OrderDetail.find({ order: orderId });
            for (const detail of orderDetails) {
                await Book.findByIdAndUpdate(detail.book, {
                    $inc: { quantity: detail.order_detail_quantity }
                });
            }
            
            // Nếu đã thanh toán VNPay, cập nhật trạng thái thanh toán thành "refunded"
            const PaymentMethod = require("../models/paymentMethodModel");
            const paymentMethod = await PaymentMethod.findById(order.payment_method);
            
            if (paymentMethod.payment_method_name === "vnpay") {
                const PaymentStatus = require("../models/paymentStatusModel");
                const refundedStatus = await PaymentStatus.findOne({ payment_status_name: "refunded" });
                if (refundedStatus) {
                    order.payment_status = refundedStatus._id;
                }
            }
            
            await order.save();
            
            return res.status(200).json({
                success: true,
                message: "Từ chối đơn hàng thành công! Đơn hàng đã bị hủy và số lượng sách đã được hoàn trả về kho",
                data: order,
            });
        }

        // Xử lý cập nhật trạng thái thông thường (nếu có order_status)
        if (order_status) {
            let newStatus;
            
            // Kiểm tra xem order_status có phải là ObjectId hay không
            if (mongoose.Types.ObjectId.isValid(order_status)) {
                // Nếu là ObjectId, tìm theo _id
                newStatus = await OrderStatus.findById(order_status);
            } else {
                // Nếu là string, tìm theo order_status_name
                newStatus = await OrderStatus.findOne({ order_status_name: order_status });
            }
            
            if (!newStatus) {
                return res.status(400).json({
                    success: false,
                    message: "Trạng thái đơn hàng không hợp lệ",
                });
            }

            // Cập nhật trạng thái thông thường
            order.order_status = newStatus._id;
            
            // Nếu trạng thái là "hoàn thành", cập nhật ngày giao hàng
            if (newStatus.order_status_name === "completed") {
                order.order_delivery_date = new Date();
            }
            
            // Nếu trạng thái là "đã hủy", cập nhật ngày hủy
            if (newStatus.order_status_name === "cancelled") {
                order.order_cancel_date = new Date();
            }

            await order.save();

            return res.status(200).json({
                success: true,
                message: "Cập nhật trạng thái đơn hàng thành công!",
                data: order,
            });
        }

        return res.status(400).json({
            success: false,
            message: "Thiếu thông tin cần thiết để cập nhật trạng thái",
        });

    } catch (error) {
        console.error("Lỗi khi cập nhật trạng thái đơn hàng:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// Lấy danh sách trạng thái đơn hàng
const getOrderStatusesController = async (req, res) => {
    try {
        const orderStatuses = await OrderStatus.find();
        
        res.status(200).json({
            success: true,
            data: orderStatuses,
        });
    } catch (error) {
        console.error("Lỗi khi lấy trạng thái đơn hàng:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

module.exports = {
    getAllUsersController,
    getAllAccountController,
    getAccountController,
    createAccountController,
    updateAccountController,
    deleteAccountController,
    getAllBookCategoryController,
    getBookCategoryByIdController,
    createBookCategoryController,
    updateBookCategoryController,
    deleteBookCategoryController,
    getAllBookController,
    getBookByIdController,
    createBookController,
    updateBookController,
    deleteBookController,
    getAllOrdersController,
    getOrderByIdController,
    updateOrderStatusController,
    getOrderStatusesController,
};