/**
 * Created by CTT VNPAY
 */



let express = require('express');
let router = express.Router();
let $ = require('jquery');
const request = require('request');
const moment = require('moment');
const querystring = require('querystring');
const config = require('../config/default.json');
const crypto = require('crypto');
const OrderModel = require('../models/orderModel');


router.get('/', function (req, res, next) {
    res.render('orderlist', { title: 'Danh sách đơn hàng' })
});

// POST /api/v1/vnpay/create_payment_url
router.post('/create_payment_url', async (req, res) => {
    const { orderId, amount } = req.body;
    const userIp = req.headers['x-forwarded-for'] || req.connection.remoteAddress;

    const order = await OrderModel.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const crypto = require('crypto');
    const querystring = require('qs');
    const config = require('../config/default.json');

    const tmnCode = config.vnp_TmnCode;
    const secretKey = config.vnp_HashSecret;
    const vnpUrl = config.vnp_Url;
    const returnUrl = config.vnp_ReturnUrl;

    const createDate = moment().format('YYYYMMDDHHmmss');
    const orderCode = order._id;
    console.log('>>>>>>>>>>>>>>BE create_payment_url: orderCode', orderCode)

    let vnp_Params = {
        vnp_Version: '2.1.0',
        vnp_Command: 'pay',
        vnp_TmnCode: tmnCode,
        vnp_Locale: 'vn',
        vnp_CurrCode: 'VND',
        vnp_TxnRef: orderCode,
        vnp_OrderInfo: `Thanh toan don hang ${orderCode}`,
        vnp_OrderType: 'other',
        vnp_Amount: amount * 100,
        vnp_ReturnUrl: returnUrl,
        vnp_IpAddr: userIp,
        vnp_CreateDate: createDate,
    };

    vnp_Params = sortObject(vnp_Params);

    const signData = querystring.stringify(vnp_Params, { encode: false });
    const hmac = crypto.createHmac('sha512', secretKey);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');
    vnp_Params['vnp_SecureHash'] = signed;

    const paymentUrl = `${vnpUrl}?${querystring.stringify(vnp_Params, { encode: false })}`;

    return res.json({ paymentUrl });
});



router.get('/querydr', function (req, res, next) {

    let desc = 'truy van ket qua thanh toan';
    res.render('querydr', { title: 'Truy vấn kết quả thanh toán' })
});

router.get('/refund', function (req, res, next) {

    let desc = 'Hoan tien GD thanh toan';
    res.render('refund', { title: 'Hoàn tiền giao dịch thanh toán' })
});


router.get('/vnpay_return', async (req, res) => {
    const vnp_Params = { ...req.query };
    const secureHash = vnp_Params['vnp_SecureHash'];
    
    console.log('>>>>>>>>>>>>>>BE vnpay_return: Tất cả params:', JSON.stringify(vnp_Params, null, 2));

    delete vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHashType'];

    const crypto = require('crypto');
    const querystring = require('qs');
    const config = require('../config/default.json');

    const sortedParams = sortObject(vnp_Params);
    const signData = querystring.stringify(sortedParams, { encode: false });
    const hmac = crypto.createHmac("sha512", config.vnp_HashSecret);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest("hex");

    const isValid = secureHash === signed;
    const isSuccess = vnp_Params['vnp_ResponseCode'] === '00';

    const orderCode = vnp_Params['vnp_TxnRef'];
    console.log('>>>>>>>>>>>>>>BE vnpay_return: orderCode', orderCode);
    console.log('>>>>>>>>>>>>>>BE vnpay_return: secureHash', secureHash);
    console.log('>>>>>>>>>>>>>>BE vnpay_return: signed', signed);
    console.log('>>>>>>>>>>>>>>BE vnpay_return: isValid', isValid);
    console.log('>>>>>>>>>>>>>>BE vnpay_return: isSuccess', isSuccess);
    console.log('>>>>>>>>>>>>>>BE vnpay_return: vnp_ResponseCode', vnp_Params['vnp_ResponseCode']);

    try {
        console.log('>>>>>>>>>>>>>>BE: Tìm order với orderCode:', orderCode);
        const order = await OrderModel.findById(orderCode);
        console.log('>>>>>>>>>>>>>>BE: Order tìm được:', order ? 'Có' : 'Không có');
        
        if (!order) {
            console.log('>>>>>>>>>>>>>>BE: Không tìm thấy order, redirect về failed');
            console.log('>>>>>>>>>>>>>>BE: orderCode type:', typeof orderCode);
            console.log('>>>>>>>>>>>>>>BE: orderCode value:', orderCode);
            return res.redirect(`http://localhost:5173/user/orders?orderCode=${orderCode}&vnp_status=order_not_found`);
        }

        if (!isValid) {
            console.log('>>>>>>>>>>>>>>BE: thanh toán failed11111111111111111111111111111111');
            return res.redirect(`http://localhost:5173/user/orders?orderCode=${orderCode}&vnp_status=failed1`);
        }

        if (isSuccess) {
            console.log('>>>>>>>>>>>>>>BE: Thanh toán thành công, cập nhật order');
            
            try {
                // Tìm ObjectId của order_status "confirmed"
                const OrderStatusModel = require('../models/orderStatusModel');
                const PaymentStatusModel = require('../models/paymentStatusModel');
                
                const confirmedStatus = await OrderStatusModel.findOne({ order_status_name: 'confirmed' });
                const paidStatus = await PaymentStatusModel.findOne({ payment_status_name: 'paid' });
                
                console.log('>>>>>>>>>>>>>>BE: confirmedStatus:', confirmedStatus);
                console.log('>>>>>>>>>>>>>>BE: paidStatus:', paidStatus);
                
                if (!confirmedStatus || !paidStatus) {
                    console.log('>>>>>>>>>>>>>>BE: Không tìm thấy status, redirect về failed');
                    return res.redirect(`http://localhost:5173/user/orders?orderCode=${orderCode}&vnp_status=status_not_found`);
                }
                
                // Cập nhật đơn hàng
                order.order_status = confirmedStatus._id;
                order.payment_status = paidStatus._id;
                
                // Cập nhật thông tin VNPAY
                order.vnp_transaction_ref = vnp_Params['vnp_TxnRef'] || null;
                order.vnp_transaction_no = vnp_Params['vnp_TransactionNo'] || null;
                order.vnp_bank_code = vnp_Params['vnp_BankCode'] || null;
                order.vnp_pay_date = vnp_Params['vnp_PayDate'] || null;
                order.vnp_response_code = vnp_Params['vnp_ResponseCode'] || null;
                order.vnp_create_date = vnp_Params['vnp_CreateDate'] || null;
                
                await order.save();
                console.log('>>>>>>>>>>>>>>BE: Order đã được cập nhật thành công');
            } catch (updateError) {
                console.error('>>>>>>>>>>>>>>BE: Lỗi khi cập nhật order:', updateError);
                return res.redirect(`http://localhost:5173/user/orders?orderCode=${orderCode}&vnp_status=update_failed`);
            }

            // Redirect về FE
            return res.redirect(`http://localhost:5173/user/orders?orderCode=${orderCode}&vnp_status=success`);
        }

        // Nếu thanh toán thất bại
        console.log('>>>>>>>>>>>>>>BE: thanh toán failed2222222222222222222222222222222222');
        return res.redirect(`http://localhost:5173/user/orders?orderCode=${orderCode}&vnp_status=failed2`);
    } catch (error) {
        console.error(error);
        console.log('>>>>>>>>>>>>>>BE: thanh toán failed3333333333333333333333333333333333');
        return res.redirect(`http://localhost:5173/user/orders?orderCode=${orderCode}&vnp_status=failed33`);
    }
});


router.get('/vnpay_ipn', function (req, res, next) {
    let vnp_Params = req.query;
    let secureHash = vnp_Params['vnp_SecureHash'];

    let orderId = vnp_Params['vnp_TxnRef'];
    let rspCode = vnp_Params['vnp_ResponseCode'];

    delete vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHashType'];

    vnp_Params = sortObject(vnp_Params);
    let config = require('config');
    let secretKey = config.get('vnp_HashSecret');
    let querystring = require('qs');
    let signData = querystring.stringify(vnp_Params, { encode: false });
    let crypto = require("crypto");
    let hmac = crypto.createHmac("sha512", secretKey);
    let signed = hmac.update(new Buffer(signData, 'utf-8')).digest("hex");

    let paymentStatus = '0'; // Giả sử '0' là trạng thái khởi tạo giao dịch, chưa có IPN. Trạng thái này được lưu khi yêu cầu thanh toán chuyển hướng sang Cổng thanh toán VNPAY tại đầu khởi tạo đơn hàng.
    //let paymentStatus = '1'; // Giả sử '1' là trạng thái thành công bạn cập nhật sau IPN được gọi và trả kết quả về nó
    //let paymentStatus = '2'; // Giả sử '2' là trạng thái thất bại bạn cập nhật sau IPN được gọi và trả kết quả về nó

    let checkOrderId = true; // Mã đơn hàng "giá trị của vnp_TxnRef" VNPAY phản hồi tồn tại trong CSDL của bạn
    let checkAmount = true; // Kiểm tra số tiền "giá trị của vnp_Amout/100" trùng khớp với số tiền của đơn hàng trong CSDL của bạn
    if (secureHash === signed) { //kiểm tra checksum
        if (checkOrderId) {
            if (checkAmount) {
                if (paymentStatus == "0") { //kiểm tra tình trạng giao dịch trước khi cập nhật tình trạng thanh toán
                    if (rspCode == "00") {
                        //thanh cong
                        //paymentStatus = '1'
                        // Ở đây cập nhật trạng thái giao dịch thanh toán thành công vào CSDL của bạn
                        res.status(200).json({ RspCode: '00', Message: 'Success' })
                    }
                    else {
                        //that bai
                        //paymentStatus = '2'
                        // Ở đây cập nhật trạng thái giao dịch thanh toán thất bại vào CSDL của bạn
                        res.status(200).json({ RspCode: '00', Message: 'Success' })
                    }
                }
                else {
                    res.status(200).json({ RspCode: '02', Message: 'This order has been updated to the payment status' })
                }
            }
            else {
                res.status(200).json({ RspCode: '04', Message: 'Amount invalid' })
            }
        }
        else {
            res.status(200).json({ RspCode: '01', Message: 'Order not found' })
        }
    }
    else {
        res.status(200).json({ RspCode: '97', Message: 'Checksum failed' })
    }
});

router.post('/querydr', function (req, res, next) {

    process.env.TZ = 'Asia/Ho_Chi_Minh';
    let date = new Date();

    let config = require('config');
    let crypto = require("crypto");

    let vnp_TmnCode = config.get('vnp_TmnCode');
    let secretKey = config.get('vnp_HashSecret');
    let vnp_Api = config.get('vnp_Api');

    let vnp_TxnRef = req.body.orderId;
    let vnp_TransactionDate = req.body.transDate;

    let vnp_RequestId = moment(date).format('HHmmss');
    let vnp_Version = '2.1.0';
    let vnp_Command = 'querydr';
    let vnp_OrderInfo = 'Truy van GD ma:' + vnp_TxnRef;

    let vnp_IpAddr = req.headers['x-forwarded-for'] ||
        req.connection.remoteAddress ||
        req.socket.remoteAddress ||
        req.connection.socket.remoteAddress;

    let currCode = 'VND';
    let vnp_CreateDate = moment(date).format('YYYYMMDDHHmmss');

    let data = vnp_RequestId + "|" + vnp_Version + "|" + vnp_Command + "|" + vnp_TmnCode + "|" + vnp_TxnRef + "|" + vnp_TransactionDate + "|" + vnp_CreateDate + "|" + vnp_IpAddr + "|" + vnp_OrderInfo;

    let hmac = crypto.createHmac("sha512", secretKey);
    let vnp_SecureHash = hmac.update(new Buffer(data, 'utf-8')).digest("hex");

    let dataObj = {
        'vnp_RequestId': vnp_RequestId,
        'vnp_Version': vnp_Version,
        'vnp_Command': vnp_Command,
        'vnp_TmnCode': vnp_TmnCode,
        'vnp_TxnRef': vnp_TxnRef,
        'vnp_OrderInfo': vnp_OrderInfo,
        'vnp_TransactionDate': vnp_TransactionDate,
        'vnp_CreateDate': vnp_CreateDate,
        'vnp_IpAddr': vnp_IpAddr,
        'vnp_SecureHash': vnp_SecureHash
    };
    // /merchant_webapi/api/transaction
    request({
        url: vnp_Api,
        method: "POST",
        json: true,
        body: dataObj
    }, function (error, response, body) {
        console.log(response);
    });

});

router.post('/refund', function (req, res, next) {

    process.env.TZ = 'Asia/Ho_Chi_Minh';
    let date = new Date();

    let config = require('config');
    let crypto = require("crypto");

    let vnp_TmnCode = config.get('vnp_TmnCode');
    let secretKey = config.get('vnp_HashSecret');
    let vnp_Api = config.get('vnp_Api');

    let vnp_TxnRef = req.body.orderId;
    let vnp_TransactionDate = req.body.transDate;
    let vnp_Amount = req.body.amount * 100;
    let vnp_TransactionType = req.body.transType;
    let vnp_CreateBy = req.body.user;

    let currCode = 'VND';

    let vnp_RequestId = moment(date).format('HHmmss');
    let vnp_Version = '2.1.0';
    let vnp_Command = 'refund';
    let vnp_OrderInfo = 'Hoan tien GD ma:' + vnp_TxnRef;

    let vnp_IpAddr = req.headers['x-forwarded-for'] ||
        req.connection.remoteAddress ||
        req.socket.remoteAddress ||
        req.connection.socket.remoteAddress;


    let vnp_CreateDate = moment(date).format('YYYYMMDDHHmmss');

    let vnp_TransactionNo = '0';

    let data = vnp_RequestId + "|" + vnp_Version + "|" + vnp_Command + "|" + vnp_TmnCode + "|" + vnp_TransactionType + "|" + vnp_TxnRef + "|" + vnp_Amount + "|" + vnp_TransactionNo + "|" + vnp_TransactionDate + "|" + vnp_CreateBy + "|" + vnp_CreateDate + "|" + vnp_IpAddr + "|" + vnp_OrderInfo;
    let hmac = crypto.createHmac("sha512", secretKey);
    let vnp_SecureHash = hmac.update(new Buffer(data, 'utf-8')).digest("hex");

    let dataObj = {
        'vnp_RequestId': vnp_RequestId,
        'vnp_Version': vnp_Version,
        'vnp_Command': vnp_Command,
        'vnp_TmnCode': vnp_TmnCode,
        'vnp_TransactionType': vnp_TransactionType,
        'vnp_TxnRef': vnp_TxnRef,
        'vnp_Amount': vnp_Amount,
        'vnp_TransactionNo': vnp_TransactionNo,
        'vnp_CreateBy': vnp_CreateBy,
        'vnp_OrderInfo': vnp_OrderInfo,
        'vnp_TransactionDate': vnp_TransactionDate,
        'vnp_CreateDate': vnp_CreateDate,
        'vnp_IpAddr': vnp_IpAddr,
        'vnp_SecureHash': vnp_SecureHash
    };

    request({
        url: vnp_Api,
        method: "POST",
        json: true,
        body: dataObj
    }, function (error, response, body) {
        console.log(response);
    });

});

function sortObject(obj) {
    let sorted = {};
    let str = [];
    let key;
    for (key in obj) {
        if (obj.hasOwnProperty(key)) {
            str.push(encodeURIComponent(key));
        }
    }
    str.sort();
    for (key = 0; key < str.length; key++) {
        sorted[str[key]] = encodeURIComponent(obj[str[key]]).replace(/%20/g, "+");
    }
    return sorted;
}

module.exports = router;