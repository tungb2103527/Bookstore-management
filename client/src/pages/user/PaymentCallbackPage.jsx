import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Result, Spin, Card, Typography, Space, Button } from "antd";
import { CheckCircleOutlined, CloseCircleOutlined, LoadingOutlined } from "@ant-design/icons";
import axios from "axios";
import { getPaymentStatusText } from "../../utils/statusUtils";

const { Title, Text } = Typography;

const PaymentCallbackPage = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [status, setStatus] = useState("loading");
    const [message, setMessage] = useState("Đang xử lý kết quả thanh toán...");
    const [orderId, setOrderId] = useState(null);

    useEffect(() => {
        const processCallback = async () => {
            try {
                // Lấy các tham số từ URL
                const vnpResponseCode = searchParams.get("vnp_ResponseCode");
                const vnpTxnRef = searchParams.get("vnp_TxnRef");
                const resultCode = searchParams.get("resultCode");
                const orderIdParam = searchParams.get("orderId");

                console.log("Callback params:", { vnpResponseCode, vnpTxnRef, resultCode, orderIdParam });

                // Xác định loại thanh toán và kết quả
                let paymentSuccess = false;
                let orderIdToCheck = null;

                if (vnpResponseCode !== null) {
                    // VNPay callback
                    paymentSuccess = vnpResponseCode === "00";
                    orderIdToCheck = vnpTxnRef;
                    setOrderId(vnpTxnRef);
                } else if (orderIdParam) {
                    // Có thể là callback từ nguồn khác
                    orderIdToCheck = orderIdParam;
                    setOrderId(orderIdParam);
                    paymentSuccess = true; // Giả sử thành công nếu có orderId
                } else {
                    // Không phải VNPay callback
                    setStatus("error");
                    setMessage("Phương thức thanh toán không được hỗ trợ.");
                    return;
                }

                if (orderIdToCheck) {
                    // Kiểm tra trạng thái thanh toán từ server
                    const token = localStorage.getItem("token");
                    if (!token) {
                        setStatus("error");
                        setMessage("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!");
                        return;
                    }

                    const response = await axios.get(
                        `http://localhost:8080/api/v1/payment/status/${orderIdToCheck}`,
                        {
                            headers: { Authorization: `Bearer ${token}` }
                        }
                    );

                    if (response.data.success) {
                        const paymentStatus = response.data.data.paymentStatus;
                        
                        if (paymentStatus === "paid" || paymentSuccess) {
                            setStatus("success");
                            setMessage("Thanh toán thành công! Đơn hàng của bạn đã được xử lý.");
                        } else {
                            setStatus("error");
                            setMessage("Thanh toán thất bại hoặc đã bị hủy.");
                        }
                    } else {
                        // Nếu không thể kiểm tra từ server, dựa vào response code
                        if (paymentSuccess) {
                            setStatus("success");
                            setMessage("Thanh toán thành công! Đơn hàng của bạn đã được xử lý.");
                        } else {
                            setStatus("error");
                            setMessage("Thanh toán thất bại hoặc đã bị hủy.");
                        }
                    }
                } else {
                    setStatus("error");
                    setMessage("Thông tin thanh toán không hợp lệ.");
                }
            } catch (error) {
                console.error("Lỗi khi xử lý callback:", error);
                setStatus("error");
                setMessage("Có lỗi xảy ra khi xử lý kết quả thanh toán.");
            }
        };

        processCallback();
    }, [searchParams]);

    const getResultIcon = () => {
        switch (status) {
            case "success":
                return <CheckCircleOutlined style={{ fontSize: 64, color: "#52c41a" }} />;
            case "error":
                return <CloseCircleOutlined style={{ fontSize: 64, color: "#ff4d4f" }} />;
            default:
                return <LoadingOutlined style={{ fontSize: 64, color: "#1890ff" }} />;
        }
    };

    const getResultTitle = () => {
        switch (status) {
            case "success":
                return "Thanh toán thành công!";
            case "error":
                return "Thanh toán thất bại";
            default:
                return "Đang xử lý...";
        }
    };

    const getResultSubtitle = () => {
        switch (status) {
            case "success":
                return "Đơn hàng của bạn đã được xử lý thành công. Chúng tôi sẽ liên hệ với bạn sớm nhất.";
            case "error":
                return "Có lỗi xảy ra trong quá trình thanh toán. Vui lòng thử lại hoặc liên hệ hỗ trợ.";
            default:
                return "Vui lòng chờ trong giây lát...";
        }
    };

    return (
        <div style={{ 
            minHeight: "100vh", 
            display: "flex", 
            alignItems: "center", 
            justifyContent: "center",
            background: "#f0f2f5"
        }}>
            <Card style={{ width: 600, textAlign: "center" }}>
                <Space direction="vertical" size="large" style={{ width: "100%" }}>
                    <div>
                        {status === "loading" ? (
                            <Spin indicator={<LoadingOutlined style={{ fontSize: 64 }} spin />} />
                        ) : (
                            getResultIcon()
                        )}
                    </div>
                    
                    <div>
                        <Title level={2}>{getResultTitle()}</Title>
                        <Text type="secondary">{getResultSubtitle()}</Text>
                    </div>

                    <Space>
                        <Button 
                            type="primary" 
                            size="large"
                            onClick={() => navigate("/user/orders")}
                        >
                            Xem đơn hàng
                        </Button>
                        <Button 
                            size="large"
                            onClick={() => navigate("/home")}
                        >
                            Về trang chủ
                        </Button>
                    </Space>
                </Space>
            </Card>
        </div>
    );
};

export default PaymentCallbackPage; 