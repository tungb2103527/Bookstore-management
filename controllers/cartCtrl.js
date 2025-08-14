const Cart = require("../models/cartModel");
const CartItem = require("../models/cartItemModel");
const Book = require("../models/bookModel");
const mongoose = require("mongoose");

// Lấy giỏ hàng của user
const getCartController = async (req, res) => {
    try {
        const userId = req.body.userId;
        
        // Tìm hoặc tạo giỏ hàng cho user
        let cart = await Cart.findOne({ user: userId });
        
        if (!cart) {
            cart = new Cart({
                user: userId,
                cart_total_price: 0
            });
            await cart.save();
        }

        // Lấy các item trong giỏ hàng với thông tin sách
        const cartItems = await CartItem.find({ cart: cart._id })
            .populate({
                path: 'book',
                select: 'name author price quantity image category',
                populate: {
                    path: 'category',
                    select: 'name'
                }
            });

        res.status(200).json({
            success: true,
            data: {
                cart: cart,
                items: cartItems
            }
        });
    } catch (error) {
        console.error("Lỗi khi lấy giỏ hàng:", error);
        res.status(500).json({ 
            success: false, 
            message: "Lỗi server" 
        });
    }
};

// Thêm sản phẩm vào giỏ hàng
const addToCartController = async (req, res) => {
    try {
        const { userId, bookId, quantity = 1 } = req.body;

        // Kiểm tra sách tồn tại
        const book = await Book.findById(bookId);
        if (!book) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy sách"
            });
        }

        // Kiểm tra số lượng tồn kho
        if (book.quantity < quantity) {
            return res.status(400).json({
                success: false,
                message: "Số lượng sách trong kho không đủ"
            });
        }

        // Tìm hoặc tạo giỏ hàng
        let cart = await Cart.findOne({ user: userId });
        if (!cart) {
            cart = new Cart({
                user: userId,
                cart_total_price: 0
            });
            await cart.save();
        }

        // Kiểm tra sách đã có trong giỏ hàng chưa
        let cartItem = await CartItem.findOne({ 
            cart: cart._id, 
            book: bookId 
        });

        if (cartItem) {
            // Cập nhật số lượng
            const newQuantity = cartItem.cart_item_quantity + quantity;
            if (book.quantity < newQuantity) {
                return res.status(400).json({
                    success: false,
                    message: "Số lượng sách trong kho không đủ"
                });
            }
            
            cartItem.cart_item_quantity = newQuantity;
            cartItem.cart_item_price = book.price;
            await cartItem.save();
        } else {
            // Tạo item mới
            cartItem = new CartItem({
                cart: cart._id,
                book: bookId,
                cart_item_quantity: quantity,
                cart_item_price: book.price
            });
            await cartItem.save();
        }

        // Cập nhật tổng tiền giỏ hàng
        await updateCartTotal(cart._id);

        res.status(200).json({
            success: true,
            message: "Đã thêm vào giỏ hàng",
            data: cartItem
        });
    } catch (error) {
        console.error("Lỗi khi thêm vào giỏ hàng:", error);
        res.status(500).json({ 
            success: false, 
            message: "Lỗi server" 
        });
    }
};

// Cập nhật số lượng sản phẩm trong giỏ hàng
const updateCartItemController = async (req, res) => {
    try {
        const { cartItemId, quantity } = req.body;

        // Validate input
        if (!cartItemId) {
            return res.status(400).json({
                success: false,
                message: "Thiếu ID sản phẩm giỏ hàng"
            });
        }

        if (!quantity || quantity < 1) {
            return res.status(400).json({
                success: false,
                message: "Số lượng phải lớn hơn 0"
            });
        }

        const cartItem = await CartItem.findById(cartItemId).populate('book');
        if (!cartItem) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy sản phẩm trong giỏ hàng"
            });
        }

        // Kiểm tra số lượng tồn kho
        if (cartItem.book.quantity < quantity) {
            return res.status(400).json({
                success: false,
                message: "Số lượng sách trong kho không đủ"
            });
        }

        // Cập nhật số lượng
        cartItem.cart_item_quantity = parseInt(quantity);
        await cartItem.save();

        // Cập nhật tổng tiền giỏ hàng
        await updateCartTotal(cartItem.cart);

        res.status(200).json({
            success: true,
            message: "Đã cập nhật giỏ hàng",
            data: cartItem
        });
    } catch (error) {
        console.error("Lỗi khi cập nhật giỏ hàng:", error);
        res.status(500).json({ 
            success: false, 
            message: "Lỗi server" 
        });
    }
};

// Xóa sản phẩm khỏi giỏ hàng
const removeFromCartController = async (req, res) => {
    try {
        const { cartItemId } = req.params;

        const cartItem = await CartItem.findById(cartItemId);
        if (!cartItem) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy sản phẩm trong giỏ hàng"
            });
        }

        const cartId = cartItem.cart;
        await CartItem.findByIdAndDelete(cartItemId);

        // Cập nhật tổng tiền giỏ hàng
        await updateCartTotal(cartId);

        res.status(200).json({
            success: true,
            message: "Đã xóa sản phẩm khỏi giỏ hàng"
        });
    } catch (error) {
        console.error("Lỗi khi xóa khỏi giỏ hàng:", error);
        res.status(500).json({ 
            success: false, 
            message: "Lỗi server" 
        });
    }
};

// Xóa toàn bộ giỏ hàng
const clearCartController = async (req, res) => {
    try {
        const userId = req.body.userId;

        const cart = await Cart.findOne({ user: userId });
        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy giỏ hàng"
            });
        }

        // Xóa tất cả items trong giỏ hàng
        await CartItem.deleteMany({ cart: cart._id });

        // Reset tổng tiền
        cart.cart_total_price = 0;
        await cart.save();

        res.status(200).json({
            success: true,
            message: "Đã xóa toàn bộ giỏ hàng"
        });
    } catch (error) {
        console.error("Lỗi khi xóa giỏ hàng:", error);
        res.status(500).json({ 
            success: false, 
            message: "Lỗi server" 
        });
    }
};

// Hàm helper để cập nhật tổng tiền giỏ hàng
const updateCartTotal = async (cartId) => {
    const cartItems = await CartItem.find({ cart: cartId });
    const total = cartItems.reduce((sum, item) => {
        return sum + (item.cart_item_price * item.cart_item_quantity);
    }, 0);

    await Cart.findByIdAndUpdate(cartId, { cart_total_price: total });
};

module.exports = {
    getCartController,
    addToCartController,
    updateCartItemController,
    removeFromCartController,
    clearCartController
}; 