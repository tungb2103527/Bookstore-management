const userModel = require("../models/userModel");
const bcrypt = require("bcryptjs");
const jwt = require('jsonwebtoken');
const mongoose = require("mongoose");
const Book = require("../models/bookModel");
const User = require("../models/userModel");
const Order = require("../models/orderModel");
const OrderDetail = require("../models/orderDetailModel");
const Address = require("../models/addressModel");
const OrderStatus = require("../models/orderStatusModel");
const PaymentMethod = require("../models/paymentMethodModel");
const PaymentStatus = require("../models/paymentStatusModel");

//register callback
const registerController = async (req, res) => {
    try {
        const existingUser = await userModel.findOne({
            email: req.body.email,
        });
        if (existingUser) {
            return res
                .status(200)
                .send({ message: "User Already Exist", success: false });
        }
        const password = req.body.password;
        const salt = await bcrypt.genSalt(10);
        const hashPassword = await bcrypt.hash(password, salt);
        req.body.password = hashPassword;
        // req.body.status = "pending";//
        req.body._id = new mongoose.Types.ObjectId();//
        
        // Đảm bảo role mặc định là customer nếu không được chỉ định
        if (!req.body.role) {
            req.body.role = "customer";
        }
        
        const newUser = new userModel(req.body);
        await newUser.save();
        
        res.status(201).send({ message: "Register Successfully", success: true });
    } catch (error) {
        console.log(error);
        res.status(500).send({
            success: false,
            message: `Register Controller ${error.message}`,
        });
    }
};
const loginController = async (req, res) => {
    try {
        // Kiểm tra mật khẩu có đủ độ dài không
        if (!req.body.password || req.body.password.length < 6) {
            return res.status(400).send({ 
                message: "Mật khẩu phải có ít nhất 6 ký tự!", 
                success: false 
            });
        }

        const user = await userModel.findOne({ email: req.body.email });
        if (!user) {
            return res
                .status(200)
                .send({ message: "Tài khoản không tồn tại trong hệ thống!", success: false });
        }

        // ✅ Kiểm tra trạng thái tài khoản
        // if (user.status === "pending") {
        //     return res.status(200).send({
        //         message: "Tài khoản của bạn chưa được duyệt!",
        //         success: false,
        //     });
        // }

        // if (user.isBlocked) {
        //     return res
        //         .status(200)
        //         .send({ message: "Tài khoản của bạn đã bị khóa!", success: false });
        // }
        // if (user.role === "customer") {
        //     const customer = await Customer.findOne({ email: req.body.email });
        //     if (customer.reputation_score < 10) {
        //         return res.status(200).send({
        //             message: "Bạn không thể đăng nhập vì điểm uy tín thấp!",
        //             success: false,
        //         });
        //     }
        // }

        const isMatch = await bcrypt.compare(req.body.password, user.password);
        if (!isMatch) {
            return res.status(200).send({
                message: "Email hoặc mật khẩu không chính xác!",
                success: false,
            });
        }
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
            expiresIn: "1d",
        });
        res
            .status(200)
            .send({ message: "Đăng nhập thành công", success: true, token });
    } catch (error) {
        console.log(error);
        res
            .status(500)
            .send({ message: `Lỗi trong Login Controller ${error.message}` });
    }
};

const authController = async (req, res) => {
    try {
        const user = await userModel.findById({ _id: req.body.userId });
        user.password = undefined;
        if (!user) {
            return res.status(200).send({
                message: "user not found",
                success: false,
            });
        } else {
            res.status(200).send({
                success: true,
                data: user,
            });
        }
    } catch (error) {
        console.log(error);
        res.status(500).send({
            message: "auth error",
            success: false,
            error,
        });
    }
};

//Product
const getAllProductController = async (req, res) => {
    try {
        const products = await Book.find()
            .populate("category")
            .sort({ name: 1 })
            .collation({ locale: "en", strength: 1 })
            .exec(); // Lấy tất cả sản phẩm từ DB

        res.status(200).json({
            success: true,
            count: products.length,
            data: products,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Lỗi server" });
    }
};

// controller
const searchProductByName = async (req, res) => {
    try {
        const keyword = req.query.name;
        const regex = new RegExp(keyword, "i");
        const products = await Book.find({ name: regex }).populate("category");
        res.status(200).send({ success: true, data: products });
    } catch (err) {
        res.status(500).send({ success: false, message: "Lỗi server" });
    }
};

// Lấy chi tiết sách theo ID
const getProductByIdController = async (req, res) => {
    try {
        const { id } = req.params;
        const product = await Book.findById(id).populate("category");
        
        if (!product) {
            return res.status(404).json({ 
                success: false, 
                message: "Không tìm thấy sách" 
            });
        }
        
        res.status(200).json({
            success: true,
            data: product,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ 
            success: false, 
            message: "Lỗi server" 
        });
    }
};

// Lấy danh sách địa chỉ của user
const getUserAddressesController = async (req, res) => {
    try {
        const userId = req.user.id;
        const addresses = await Address.find({ user: userId }).populate("user", "name phone");
        
        res.status(200).json({
            success: true,
            data: addresses,
        });
    } catch (error) {
        console.error("Lỗi khi lấy địa chỉ:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// Tạo địa chỉ mới
const createAddressController = async (req, res) => {
    try {
        const userId = req.user.id;
        const {
            address_province_name,
            address_district_name,
            address_ward_name,
            address_detail,
        } = req.body;

        // Tạo mã code tự động dựa trên tên
        const generateCode = (name) => {
            return name.replace(/\s+/g, '').toLowerCase().substring(0, 10);
        };

        // Nếu đây là địa chỉ đầu tiên của user, đặt làm mặc định
        const existingAddresses = await Address.find({ user: userId });
        const isDefault = existingAddresses.length === 0;

        const newAddress = new Address({
            user: userId,
            address_province_name,
            address_district_name,
            address_ward_name,
            address_province_code: generateCode(address_province_name),
            address_district_code: generateCode(address_district_name),
            address_ward_code: generateCode(address_ward_name),
            address_detail,
            isDefault,
        });

        await newAddress.save();

        res.status(201).json({
            success: true,
            message: "Thêm địa chỉ thành công!",
            data: newAddress,
        });
    } catch (error) {
        console.error("Lỗi khi tạo địa chỉ:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// Cập nhật địa chỉ
const updateAddressController = async (req, res) => {
    try {
        const userId = req.user.id;
        const addressId = req.params.id;
        const {
            address_province_name,
            address_district_name,
            address_ward_name,
            address_detail,
        } = req.body;

        // Kiểm tra địa chỉ có thuộc về user không
        const existingAddress = await Address.findOne({ _id: addressId, user: userId });
        if (!existingAddress) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy địa chỉ hoặc bạn không có quyền chỉnh sửa!",
            });
        }

        // Tạo mã code tự động dựa trên tên
        const generateCode = (name) => {
            return name.replace(/\s+/g, '').toLowerCase().substring(0, 10);
        };

        // Cập nhật địa chỉ
        const updatedAddress = await Address.findByIdAndUpdate(
            addressId,
            {
                address_province_name,
                address_district_name,
                address_ward_name,
                address_province_code: generateCode(address_province_name),
                address_district_code: generateCode(address_district_name),
                address_ward_code: generateCode(address_ward_name),
                address_detail,
            },
            { new: true }
        ).populate("user", "name phone");

        res.status(200).json({
            success: true,
            message: "Cập nhật địa chỉ thành công!",
            data: updatedAddress,
        });
    } catch (error) {
        console.error("Lỗi khi cập nhật địa chỉ:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// Đặt địa chỉ làm mặc định
const setDefaultAddressController = async (req, res) => {
    try {
        const userId = req.user.id;
        const addressId = req.params.id;

        // Kiểm tra địa chỉ có thuộc về user không
        const existingAddress = await Address.findOne({ _id: addressId, user: userId });
        if (!existingAddress) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy địa chỉ hoặc bạn không có quyền chỉnh sửa!",
            });
        }

        // Bỏ mặc định tất cả địa chỉ của user
        await Address.updateMany(
            { user: userId },
            { isDefault: false }
        );

        // Đặt địa chỉ được chọn làm mặc định
        const updatedAddress = await Address.findByIdAndUpdate(
            addressId,
            { isDefault: true },
            { new: true }
        ).populate("user", "name phone");

        res.status(200).json({
            success: true,
            message: "Đã đặt địa chỉ làm mặc định!",
            data: updatedAddress,
        });
    } catch (error) {
        console.error("Lỗi khi đặt địa chỉ mặc định:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// Lấy danh sách đơn hàng của user
const getUserOrdersController = async (req, res) => {
    try {
        const userId = req.user.id;
        const orders = await Order.find({ user: userId })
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
        console.error("Lỗi khi lấy đơn hàng:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// Kiểm tra tồn kho
const checkInventoryController = async (req, res) => {
    try {
        const { bookIds } = req.body;

        if (!bookIds || !Array.isArray(bookIds) || bookIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Danh sách ID sách không hợp lệ",
            });
        }

        const Book = require("../models/bookModel");
        const books = await Book.find({ _id: { $in: bookIds } })
            .select('_id name quantity');

        if (books.length !== bookIds.length) {
            return res.status(400).json({
                success: false,
                message: "Một số sách không tồn tại",
            });
        }

        res.status(200).json({
            success: true,
            data: books,
        });
    } catch (error) {
        console.error("Lỗi khi kiểm tra tồn kho:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// Lấy chi tiết đơn hàng
const getOrderDetailController = async (req, res) => {
    try {
        const userId = req.user.id;
        const orderId = req.params.id;

        const order = await Order.findOne({ _id: orderId, user: userId })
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

// Tạo đơn hàng mới
const createOrderController = async (req, res) => {
    try {
        const userId = req.user.id;
        const {
            address,
            payment_method,
            shipping_method,
            note,
            products,
            total_price,
            shipping_fee,
            total_payment,
            coupon_id,
            discount_amount,
        } = req.body;

        // Validation dữ liệu đầu vào
        if (!address || !payment_method || !products || products.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Thiếu thông tin bắt buộc để đặt hàng",
            });
        }

        // Kiểm tra và validation coupon nếu có
        let couponData = null;
        if (coupon_id) {
            const Coupon = require("../models/couponModel");
            couponData = await Coupon.findById(coupon_id);
            
            if (!couponData) {
                return res.status(400).json({
                    success: false,
                    message: "Mã giảm giá không tồn tại",
                });
            }

            // Kiểm tra trạng thái coupon
            if (!couponData.is_active) {
                return res.status(400).json({
                    success: false,
                    message: "Mã giảm giá đã bị vô hiệu hóa",
                });
            }

            // Kiểm tra thời gian hiệu lực
            const now = new Date();
            if (now < couponData.valid_from || now > couponData.valid_until) {
                return res.status(400).json({
                    success: false,
                    message: "Mã giảm giá đã hết hạn hoặc chưa có hiệu lực",
                });
            }

            // Kiểm tra số lần sử dụng
            if (couponData.used_count >= couponData.usage_limit) {
                return res.status(400).json({
                    success: false,
                    message: "Mã giảm giá đã hết lượt sử dụng",
                });
            }

            // Kiểm tra giá trị đơn hàng tối thiểu
            if (total_price < couponData.minimum_order_amount) {
                return res.status(400).json({
                    success: false,
                    message: `Đơn hàng phải có giá trị tối thiểu ${couponData.minimum_order_amount.toLocaleString('vi-VN')} VNĐ`,
                });
            }

            // Kiểm tra sách áp dụng (nếu có)
            if (couponData.applicable_books && couponData.applicable_books.length > 0) {
                const bookIds = products.map(p => p.book);
                const validBooks = bookIds.some(bookId => 
                    couponData.applicable_books.includes(bookId)
                );
                if (!validBooks) {
                    return res.status(400).json({
                        success: false,
                        message: "Mã giảm giá không áp dụng cho sản phẩm trong giỏ hàng",
                    });
                }
            }

            // Kiểm tra xem user đã sử dụng coupon này chưa
            const existingOrder = await Order.findOne({
                user: userId,
                order_coupon: coupon_id
            });

            if (existingOrder) {
                return res.status(400).json({
                    success: false,
                    message: "Bạn đã sử dụng mã giảm giá này trước đó",
                });
            }
        }

        // Lấy trạng thái "Chờ xác nhận" (pending)
        const pendingStatus = await OrderStatus.findOne({ order_status_name: "pending" });
        if (!pendingStatus) {
            return res.status(400).json({
                success: false,
                message: "Không tìm thấy trạng thái đơn hàng mặc định",
            });
        }

        // Kiểm tra phương thức thanh toán - chỉ cho phép COD hoặc VNPay
        let paymentMethodDoc;
        if (payment_method === "COD" || payment_method === "cod") {
            paymentMethodDoc = await PaymentMethod.findOne({ payment_method_name: "cash_on_delivery" });
        } else if (payment_method === "VNPay" || payment_method === "vnpay") {
            paymentMethodDoc = await PaymentMethod.findOne({ payment_method_name: "vnpay" });
        } else {
            return res.status(400).json({
                success: false,
                message: "Chỉ hỗ trợ thanh toán khi nhận hàng (COD) hoặc VNPay",
            });
        }
        
        if (!paymentMethodDoc) {
            return res.status(400).json({
                success: false,
                message: "Phương thức thanh toán không hợp lệ",
            });
        }

        // Xác định trạng thái thanh toán dựa trên phương thức
        let paymentStatus;
        if (payment_method === "COD" || payment_method === "cod") {
            // Nếu là COD, trạng thái thanh toán là "pending" (chờ thanh toán khi nhận hàng)
            paymentStatus = await PaymentStatus.findOne({ payment_status_name: "pending" });
        } else if (payment_method === "VNPay" || payment_method === "vnpay") {
            // Nếu là VNPay, trạng thái thanh toán cũng là "pending" (chờ thanh toán)
            paymentStatus = await PaymentStatus.findOne({ payment_status_name: "pending" });
        }

        if (!paymentStatus) {
            return res.status(400).json({
                success: false,
                message: "Không tìm thấy trạng thái thanh toán mặc định",
            });
        }

        // Tạo đơn hàng mới với trạng thái "Chờ xác nhận"
        const newOrder = new Order({
            user: userId,
            address,
            order_status: pendingStatus._id, // Chờ xác nhận
            payment_method: paymentMethodDoc._id,
            payment_status: paymentStatus._id,
            order_note: note || "",
            order_total_price: total_price,
            order_shipping_fee: shipping_fee,
            order_discount_amount: discount_amount || 0,
            order_coupon: coupon_id || null,
        });

        await newOrder.save();

        // Cập nhật số lần sử dụng coupon nếu có
        if (coupon_id && couponData) {
            const Coupon = require("../models/couponModel");
            await Coupon.findByIdAndUpdate(coupon_id, {
                $inc: { used_count: 1 }
            });
        }

        // Kiểm tra tồn kho trước khi tạo đơn hàng
        for (const product of products) {
            const book = await Book.findById(product.book);
            if (!book) {
                return res.status(400).json({
                    success: false,
                    message: `Không tìm thấy sách với ID: ${product.book}`,
                });
            }

            // Kiểm tra số lượng tồn kho
            if (book.quantity < product.quantity) {
                return res.status(400).json({
                    success: false,
                    message: `Sách "${book.name}" chỉ còn ${book.quantity} cuốn trong kho, không đủ để đặt ${product.quantity} cuốn`,
                });
            }
        }

        // Tạo chi tiết đơn hàng
        for (const product of products) {
            const orderDetail = new OrderDetail({
                order: newOrder._id,
                book: product.book,
                order_detail_price: product.price,
                order_detail_quantity: product.quantity,
            });
            await orderDetail.save();

            // Cập nhật số lượng sách
            await Book.findByIdAndUpdate(product.book, {
                $inc: { quantity: -product.quantity }
            });
        }

        // Xóa giỏ hàng sau khi đặt hàng thành công
        const Cart = require("../models/cartModel");
        await Cart.findOneAndDelete({ user: userId });

        // Trả về response khác nhau tùy theo phương thức thanh toán
        if (payment_method === "COD" || payment_method === "cod") {
            // Nếu là COD, trả về thông báo đặt hàng thành công
            res.status(201).json({
                success: true,
                message: "Đặt hàng thành công! Vui lòng chờ xác nhận từ admin.",
                data: {
                    order: newOrder,
                    payment_method: "COD",
                    next_step: "wait_confirmation"
                },
            });
        } else if (payment_method === "VNPay" || payment_method === "vnpay") {
            // Nếu là VNPay, trả về thông tin để chuyển đến trang thanh toán
            res.status(201).json({
                success: true,
                message: "Đặt hàng thành công! Vui lòng thanh toán để hoàn tất đơn hàng.",
                data: {
                    order: newOrder,
                    payment_method: "VNPay",
                    next_step: "redirect_to_payment",
                    order_id: newOrder._id,
                    amount: total_payment
                },
            });
        }

    } catch (error) {
        console.error("Lỗi khi tạo đơn hàng:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// Lấy thông tin cá nhân của user
const getUserProfileController = async (req, res) => {
    try {
        const userId = req.body.userId;
        const user = await userModel.findById(userId).select('-password');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy người dùng",
            });
        }

        res.json({
            success: true,
            data: user,
        });
    } catch (error) {
        console.error("Lỗi khi lấy thông tin cá nhân:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// Cập nhật thông tin cá nhân
const updateUserProfileController = async (req, res) => {
    try {
        const userId = req.body.userId;
        const { name, phone, address } = req.body;

        // Kiểm tra user có tồn tại không
        const user = await userModel.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy người dùng",
            });
        }

        // Cập nhật thông tin
        const updatedUser = await userModel.findByIdAndUpdate(
            userId,
            {
                name: name || user.name,
                phone: phone || user.phone,
                address: address || user.address,
            },
            { new: true }
        ).select('-password');

        res.json({
            success: true,
            message: "Cập nhật thông tin thành công!",
            data: updatedUser,
        });
    } catch (error) {
        console.error("Lỗi khi cập nhật thông tin cá nhân:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

// Đổi mật khẩu
const changePasswordController = async (req, res) => {
    try {
        const userId = req.body.userId;
        const { currentPassword, newPassword } = req.body;

        // Kiểm tra user có tồn tại không
        const user = await userModel.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy người dùng",
            });
        }

        // Kiểm tra mật khẩu hiện tại
        const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
        if (!isCurrentPasswordValid) {
            return res.status(400).json({
                success: false,
                message: "Mật khẩu hiện tại không chính xác",
            });
        }

        // Mã hóa mật khẩu mới
        const salt = await bcrypt.genSalt(10);
        const hashedNewPassword = await bcrypt.hash(newPassword, salt);

        // Cập nhật mật khẩu
        await userModel.findByIdAndUpdate(userId, {
            password: hashedNewPassword,
        });

        res.json({
            success: true,
            message: "Đổi mật khẩu thành công!",
        });
    } catch (error) {
        console.error("Lỗi khi đổi mật khẩu:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server",
            error: error.message,
        });
    }
};

module.exports = {
    loginController,
    registerController,
    authController,
    getAllProductController,
    searchProductByName,
    getProductByIdController,
    getUserAddressesController,
    createAddressController,
    updateAddressController,
    setDefaultAddressController,
    getUserOrdersController,
    getOrderDetailController,
    createOrderController,
    getUserProfileController,
    updateUserProfileController,
    changePasswordController,
    checkInventoryController,
};