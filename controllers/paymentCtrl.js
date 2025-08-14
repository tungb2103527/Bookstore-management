const crypto = require('crypto');
const querystring = require('querystring');
const Order = require('../models/orderModel');
const PaymentStatus = require('../models/paymentStatusModel');

// Hàm sắp xếp object theo thứ tự alphabet
const sortObject = (obj) => {
    const sorted = {};
    const keys = Object.keys(obj).sort();
    
    for (const key of keys) {
        if (obj.hasOwnProperty(key)) {
            sorted[key] = obj[key];
        }
    }
    
    return sorted;
};

// Tạo URL thanh toán VNPay
const createVNPayUrl = async (req, res) => {
    try {
        const { orderId, amount, returnUrl } = req.body;
        
        // Kiểm tra dữ liệu đầu vào
        if (!orderId || !amount) {
            return res.status(400).json({
                success: false,
                message: "Thiếu thông tin đơn hàng hoặc số tiền"
            });
        }

        // Validate amount
        if (amount <= 0 || !Number.isInteger(amount)) {
            return res.status(400).json({
                success: false,
                message: "Số tiền không hợp lệ"
            });
        }

        // Validate orderId format (MongoDB ObjectId)
        if (!/^[0-9a-fA-F]{24}$/.test(orderId)) {
            return res.status(400).json({
                success: false,
                message: "ID đơn hàng không hợp lệ"
            });
        }

        // Validate returnUrl
        if (returnUrl && !returnUrl.startsWith('http')) {
            return res.status(400).json({
                success: false,
                message: "URL callback không hợp lệ"
            });
        }

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy đơn hàng"
            });
        }

        // Kiểm tra trạng thái đơn hàng
        if (order.payment_status && order.payment_status.payment_status_name === 'paid') {
            return res.status(400).json({
                success: false,
                message: "Đơn hàng đã được thanh toán"
            });
        }

        // Cấu hình VNPay
        const vnpUrl = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
        const secretKey = '366R6L1I0OEQZVLWGB1P7UPGSQ8CKJO6';
        const tmnCode = '1ULY492B';

        // Lấy IP của user
        const userIp = req.headers['x-forwarded-for'] || 
                      req.connection.remoteAddress || 
                      req.socket.remoteAddress || 
                      '127.0.0.1';

        // Tạo thời gian hết hạn (24 giờ)
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        // Định dạng thời gian theo yêu cầu của VNPay (YYYYMMDDHHmmss)
        const formatDate = (date) => {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            const seconds = String(date.getSeconds()).padStart(2, '0');
            return `${year}${month}${day}${hours}${minutes}${seconds}`;
        };

        // Tạo params cho VNPay - Đảm bảo đúng thứ tự và định dạng
        const vnpParams = {
            vnp_Amount: Math.round(amount * 100), // VNPay yêu cầu số tiền nhân 100
            vnp_Command: 'pay',
            vnp_CreateDate: formatDate(new Date()),
            vnp_CurrCode: 'VND',
            vnp_ExpireDate: formatDate(tomorrow),
            vnp_IpAddr: userIp,
            vnp_Locale: 'vn',
            vnp_OrderInfo: `Thanh toan don hang ${orderId}`,
            vnp_OrderType: 'other',
            vnp_ReturnUrl: returnUrl || 'http://localhost:8080/api/v1/payment/vnpay/callback',
            vnp_TmnCode: tmnCode,
            vnp_TxnRef: orderId,
            vnp_Version: '2.1.0'
        };

        console.log('VNPay Params before sorting:', vnpParams);

        // Sắp xếp params theo thứ tự alphabet
        const sortedParams = sortObject(vnpParams);
        
        console.log('VNPay Params after sorting:', sortedParams);
        
        // Tạo chuỗi query string
        const signData = querystring.stringify(sortedParams, { encode: false });
        
        console.log('Sign data:', signData);
        
        // Tạo chữ ký
        const hmac = crypto.createHmac('sha512', secretKey);
        const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');
        
        console.log('Generated signature:', signed);
        
        // Thêm chữ ký vào params
        sortedParams['vnp_SecureHash'] = signed;
        
        // Tạo URL thanh toán
        const paymentUrl = `${vnpUrl}?${querystring.stringify(sortedParams, { encode: false })}`;

        console.log('VNPay Payment URL created:', {
            orderId,
            amount,
            paymentUrl: paymentUrl.substring(0, 100) + '...',
            fullUrl: paymentUrl
        });

        res.status(200).json({
            success: true,
            data: {
                paymentUrl,
                orderId,
                amount
            }
        });

    } catch (error) {
        console.error("Lỗi khi tạo URL thanh toán VNPay:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server khi tạo URL thanh toán",
            error: error.message
        });
    }
};

// Xử lý callback từ VNPay
const handleVNPayCallback = async (req, res) => {
    try {
        const vnpParams = req.query;
        console.log('VNPay Callback received:', vnpParams);

        // Kiểm tra các tham số bắt buộc
        if (!vnpParams['vnp_TxnRef'] || !vnpParams['vnp_ResponseCode'] || !vnpParams['vnp_SecureHash']) {
            return res.status(400).json({
                success: false,
                message: "Thiếu thông tin callback từ VNPay"
            });
        }

        const secureHash = vnpParams['vnp_SecureHash'];
        
        // Xóa vnp_SecureHash và vnp_SecureHashType khỏi params
        const paramsToSign = { ...vnpParams };
        delete paramsToSign['vnp_SecureHash'];
        delete paramsToSign['vnp_SecureHashType'];

        // Sắp xếp params theo thứ tự alphabet
        const sortedParams = sortObject(paramsToSign);
        
        // Tạo chuỗi query string
        const signData = querystring.stringify(sortedParams, { encode: false });
        
        // Tạo chữ ký để so sánh
        const secretKey = '366R6L1I0OEQZVLWGB1P7UPGSQ8CKJO6';
        const hmac = crypto.createHmac("sha512", secretKey);
        const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest("hex");

        console.log('Signature verification:', {
            received: secureHash,
            calculated: signed,
            isValid: secureHash === signed
        });

        // Kiểm tra chữ ký
        if (secureHash === signed) {
            const orderId = vnpParams['vnp_TxnRef'];
            const responseCode = vnpParams['vnp_ResponseCode'];
            const amount = parseInt(vnpParams['vnp_Amount']) / 100;
            const transactionId = vnpParams['vnp_TransactionNo'];

            console.log('Processing payment:', {
                orderId,
                responseCode,
                amount,
                transactionId
            });

            const order = await Order.findById(orderId);
            if (!order) {
                console.error('Order not found:', orderId);
                return res.status(404).json({
                    success: false,
                    message: "Không tìm thấy đơn hàng"
                });
            }

            // Cập nhật trạng thái thanh toán
            if (responseCode === "00") {
                // Thanh toán thành công
                const paidStatus = await PaymentStatus.findOne({ payment_status_name: "paid" });
                if (paidStatus) {
                    order.payment_status = paidStatus._id;
                    await order.save();
                    console.log('Payment status updated to paid for order:', orderId);
                }

                res.status(200).json({
                    success: true,
                    message: "Thanh toán thành công",
                    data: {
                        orderId,
                        amount,
                        responseCode,
                        transactionId
                    }
                });
            } else {
                // Thanh toán thất bại
                const failedStatus = await PaymentStatus.findOne({ payment_status_name: "failed" });
                if (failedStatus) {
                    order.payment_status = failedStatus._id;
                    await order.save();
                    console.log('Payment status updated to failed for order:', orderId);
                }

                res.status(400).json({
                    success: false,
                    message: "Thanh toán thất bại",
                    data: {
                        orderId,
                        amount,
                        responseCode,
                        transactionId
                    }
                });
            }
        } else {
            console.error('Invalid signature for VNPay callback');
            res.status(400).json({
                success: false,
                message: "Chữ ký không hợp lệ"
            });
        }

    } catch (error) {
        console.error("Lỗi khi xử lý callback VNPay:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server khi xử lý callback",
            error: error.message
        });
    }
};

// Kiểm tra trạng thái thanh toán
const checkPaymentStatus = async (req, res) => {
    try {
        const { orderId } = req.params;

        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: "Thiếu ID đơn hàng"
            });
        }

        const order = await Order.findById(orderId)
            .populate('payment_status')
            .populate('order_status');

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy đơn hàng"
            });
        }

        console.log('Payment status check:', {
            orderId,
            paymentStatus: order.payment_status?.payment_status_name,
            orderStatus: order.order_status?.order_status_name
        });

        res.status(200).json({
            success: true,
            data: {
                orderId: order._id,
                paymentStatus: order.payment_status?.payment_status_name,
                orderStatus: order.order_status?.order_status_name,
                totalAmount: order.order_total_price + order.order_shipping_fee
            }
        });

    } catch (error) {
        console.error("Lỗi khi kiểm tra trạng thái thanh toán:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server khi kiểm tra trạng thái thanh toán",
            error: error.message
        });
    }
};

module.exports = {
    createVNPayUrl,
    handleVNPayCallback,
    checkPaymentStatus
}; 