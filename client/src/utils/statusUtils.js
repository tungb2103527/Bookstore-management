// Utility functions để hiển thị trạng thái đơn hàng và thanh toán bằng tiếng Việt

// Định nghĩa các trạng thái đơn hàng hợp lệ
export const validOrderStatuses = [
    { _id: "pending", order_status_name: "pending", display_name: "Chờ xác nhận" },
    { _id: "confirmed", order_status_name: "confirmed", display_name: "Đã xác nhận" },
    { _id: "preparing", order_status_name: "preparing", display_name: "Đang chuẩn bị" },
    { _id: "shipping", order_status_name: "shipping", display_name: "Đang vận chuyển" },
    { _id: "completed", order_status_name: "completed", display_name: "Hoàn thành" },
    { _id: "cancelled", order_status_name: "cancelled", display_name: "Đã hủy" }
];

// Mapping tất cả các trạng thái có thể có (bao gồm cả legacy)
export const orderStatusMapping = {
    "pending": "Chờ xác nhận",
    "confirmed": "Đã xác nhận", 
    "preparing": "Đang chuẩn bị",
    "shipping": "Đang vận chuyển",
    "completed": "Hoàn thành",
    "cancelled": "Đã hủy",
    // Xử lý các trường hợp legacy hoặc không nhất quán
    "processing": "Đang xử lý",
    "delivered": "Đã giao hàng",
    "returned": "Đã trả hàng",
    "refunded": "Đã hoàn tiền"
};

// Định nghĩa các trạng thái thanh toán hợp lệ
export const validPaymentStatuses = [
    { _id: "pending", payment_status_name: "pending", display_name: "Chờ thanh toán" },
    { _id: "paid", payment_status_name: "paid", display_name: "Đã thanh toán" },
    { _id: "failed", payment_status_name: "failed", display_name: "Thanh toán thất bại" },
    { _id: "refunded", payment_status_name: "refunded", display_name: "Đã hoàn tiền" },
    { _id: "cancelled", payment_status_name: "cancelled", display_name: "Đã hủy" }
];

// Định nghĩa các phương thức thanh toán
export const validPaymentMethods = [
    { _id: "cash_on_delivery", payment_method_name: "cash_on_delivery", display_name: "Thanh toán khi nhận hàng" },
    { _id: "vnpay", payment_method_name: "vnpay", display_name: "VNPay" },
    { _id: "bank_transfer", payment_method_name: "bank_transfer", display_name: "Chuyển khoản ngân hàng" },
    { _id: "cod", payment_method_name: "cod", display_name: "Thanh toán khi nhận hàng" },
    { _id: "momo", payment_method_name: "momo", display_name: "MoMo" }
];

// Hàm lấy màu sắc cho trạng thái đơn hàng
export const getOrderStatusColor = (status) => {
    if (!status) return "default";
    
    const statusColors = {
        "pending": "orange",
        "confirmed": "blue",
        "preparing": "blue",
        "shipping": "cyan",
        "completed": "green",
        "cancelled": "red",
        // Xử lý các trường hợp khác
        "processing": "blue",
        "delivered": "green",
        "returned": "volcano",
        "refunded": "volcano"
    };
    return statusColors[status] || "default";
};

// Hàm lấy màu sắc cho trạng thái thanh toán
export const getPaymentStatusColor = (status) => {
    if (!status) return "default";
    
    const statusColors = {
        "pending": "orange",
        "paid": "green",
        "failed": "red",
        "refunded": "volcano",
        "cancelled": "default"
    };
    return statusColors[status] || "default";
};

// Hàm lấy tên tiếng Việt cho trạng thái đơn hàng
export const getOrderStatusText = (status) => {
    if (!status) return "N/A";
    
    // Trước tiên, tìm trong validOrderStatuses
    const statusObj = validOrderStatuses.find(
        validStatus => validStatus.order_status_name === status.order_status_name
    );
    
    if (statusObj) {
        return statusObj.display_name;
    }
    
    // Nếu không tìm thấy, sử dụng mapping tổng quát
    const statusName = status.order_status_name || status;
    return orderStatusMapping[statusName] || statusName || "N/A";
};

// Hàm lấy tên tiếng Việt cho trạng thái thanh toán
export const getPaymentStatusText = (status) => {
    if (!status) return "N/A";
    
    // Tìm trạng thái trong validPaymentStatuses để lấy display_name chính xác
    const statusObj = validPaymentStatuses.find(
        validStatus => validStatus.payment_status_name === status.payment_status_name
    );
    
    return statusObj ? statusObj.display_name : status.payment_status_name || "N/A";
};

// Hàm lấy tên tiếng Việt cho phương thức thanh toán
export const getPaymentMethodText = (method) => {
    if (!method) return "N/A";
    
    // Tìm phương thức trong validPaymentMethods để lấy display_name chính xác
    const methodObj = validPaymentMethods.find(
        validMethod => validMethod.payment_method_name === method.payment_method_name || 
                      validMethod.payment_method_name === method
    );
    
    return methodObj ? methodObj.display_name : method.payment_method_name || method || "N/A";
};
