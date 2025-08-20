import React, { useState, useEffect, useRef } from "react";
import { 
    Card, 
    Button, 
    Space, 
    Typography, 
    Divider, 
    Steps,
    Result,
    Descriptions,
    Tag,
    message,
    Modal,
    Spin,
    Dropdown
} from "antd";
import { 
    CheckCircleOutlined, 
    ClockCircleOutlined,
    DollarOutlined,
    ShoppingOutlined,
    CreditCardOutlined,
    WalletOutlined,
    UserOutlined,
    ArrowLeftOutlined
} from "@ant-design/icons";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import CartIcon from "../../components/CartIcon";
import { 
    getOrderStatusColor, 
    getOrderStatusText, 
    getPaymentMethodText 
} from "../../utils/statusUtils";

const { Title, Text } = Typography;
const { Step } = Steps;

const PaymentPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const { user } = useSelector((state) => state.user);
    const [currentStep, setCurrentStep] = useState(0);
    const [orderData, setOrderData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [paymentModalVisible, setPaymentModalVisible] = useState(false);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(null);
    const [orderNotFound, setOrderNotFound] = useState(false);
    
    // Thêm state để kiểm soát polling
    const [isPolling, setIsPolling] = useState(false);
    const [pollCount, setPollCount] = useState(0);
    const maxPolls = 60; // Tối đa 5 phút (60 * 5 giây)
    const pollingRef = useRef(null);

    // Menu items cho user dropdown
    const userMenuItems = [
        {
            key: 'profile',
            label: 'Hồ sơ cá nhân',
            onClick: () => navigate('/user/profile')
        },
        {
            key: 'orders',
            label: 'Đơn hàng của tôi',
            onClick: () => navigate('/user/orders')
        },
        {
            key: 'logout',
            label: 'Đăng xuất',
            onClick: () => {
                localStorage.clear();
                navigate('/login');
            }
        }
    ];

    useEffect(() => {
        // Lấy dữ liệu đơn hàng từ location state
        if (location.state?.orderData) {
            setOrderData(location.state.orderData);
            console.log("Dữ liệu đơn hàng từ location state:", location.state.orderData);
            console.log("Phương thức thanh toán:", location.state.orderData.payment_method);
        } else {
            // Thử lấy orderId từ URL params
            const orderId = searchParams.get("orderId");
            if (orderId) {
                fetchOrderData(orderId);
            } else {
                // Nếu không có dữ liệu, hiển thị thông báo lỗi sau 3 giây
                setTimeout(() => {
                    setOrderNotFound(true);
                }, 3000);
            }
        }

        // Cleanup function để dừng polling khi component unmount
        return () => {
            stopPolling();
        };
    }, [location.state, searchParams]);

    const fetchOrderData = async (orderId) => {
        try {
            setLoading(true);
            const token = localStorage.getItem("token");
            if (!token) {
                message.error("Vui lòng đăng nhập để tiếp tục!");
                navigate('/login');
                return;
            }

            const response = await axios.get(
                `http://localhost:8080/api/v1/user/orders/${orderId}`,
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                const order = response.data.data;
                console.log("Dữ liệu đơn hàng từ API:", order);
                console.log("Phương thức thanh toán từ API:", order.payment_method);
                
                // Chuẩn bị dữ liệu cho trang thanh toán
                const orderDataForPayment = {
                    _id: order._id,
                    order_total_price: order.order_total_price,
                    order_shipping_fee: order.order_shipping_fee,
                    order_order_date: order.order_order_date,
                    order_status: order.order_status,
                    payment_method: order.payment_method?.payment_method_name || order.payment_method,
                    products: order.order_details || [],
                    address: order.address,
                    shipping_method: "standard",
                    note: order.order_note,
                    order_discount_amount: order.order_discount_amount // Thêm giảm giá
                };
                setOrderData(orderDataForPayment);
                console.log("Dữ liệu đơn hàng đã chuẩn bị:", orderDataForPayment);
                console.log("Phương thức thanh toán đã chuẩn bị:", orderDataForPayment.payment_method);
            } else {
                message.error("Không thể tải thông tin đơn hàng!");
                setOrderNotFound(true);
            }
        } catch (error) {
            console.error("Lỗi khi lấy thông tin đơn hàng:", error);
            if (error.response?.status === 401) {
                message.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!");
                navigate('/login');
            } else {
                message.error("Không thể tải thông tin đơn hàng!");
                setOrderNotFound(true);
            }
        } finally {
            setLoading(false);
        }
    };

    const handlePaymentSuccess = () => {
        setCurrentStep(2);
        message.success("Thanh toán thành công!");
    };

    const handlePaymentFailure = () => {
        setCurrentStep(3);
        message.error("Thanh toán thất bại!");
    };

    const handlePaymentMethodSelect = (method) => {
        setSelectedPaymentMethod(method);
        setPaymentModalVisible(true);
    };

    const processPayment = async () => {
        if (!selectedPaymentMethod || !orderData) {
            message.error("Vui lòng chọn phương thức thanh toán!");
            return;
        }

        // Chỉ xử lý VNPay
        if (!isVnPayPayment(orderData.payment_method)) {
            message.error("Phương thức thanh toán không hợp lệ!");
            return;
        }

        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            if (!token) {
                message.error("Vui lòng đăng nhập để tiếp tục!");
                navigate('/login');
                return;
            }

            const amount = calculateTotalPayment();
            
            // Chỉ xử lý VNPay
            if (selectedPaymentMethod === "vnpay") {
                const res = await fetch(`http://localhost:8080/api/v1/vnpay/create_payment_url`,{
                    method: 'POST',
                    headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    orderId: orderData._id,
                    amount: amount
                })
            });
            const data = await res.json();
            if (data && data.paymentUrl) {
                // Đóng modal trước khi chuyển hướng
                setPaymentModalVisible(false);
                message.success("Đang chuyển đến cổng thanh toán VNPay...");
                // Chờ một chút để người dùng thấy thông báo
                setTimeout(() => {
                    window.location.href = data.paymentUrl;
                }, 1000);
            } else {
                message.error('Không thể tạo liên kết thanh toán.');
            }
        }
    } catch (error) {
        message.error('Lỗi khi tạo thanh toán: ' + error.message);
    } finally {
        setLoading(false);
    }
    };

    const checkPaymentStatus = async () => {
        // Kiểm tra giới hạn polling
        if (pollCount >= maxPolls) {
            console.log(`⏰ Đã đạt giới hạn polling (${maxPolls} lần), dừng kiểm tra`);
            message.warning("Đã kiểm tra trạng thái thanh toán trong 5 phút. Vui lòng kiểm tra lại sau.");
            stopPolling();
            return;
        }

        try {
            const token = localStorage.getItem("token");
            if (!token) {
                message.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!");
                stopPolling();
                navigate('/login');
                return;
            }

            console.log(`🔍 Kiểm tra trạng thái thanh toán lần ${pollCount + 1}/${maxPolls}`);

            const response = await axios.get(
                `http://localhost:8080/api/v1/payment/status/${orderData._id}`,
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                const paymentStatus = response.data.data.paymentStatus;
                console.log(`📊 Trạng thái thanh toán: ${paymentStatus}`);
                
                if (paymentStatus === "paid") {
                    console.log('✅ Thanh toán thành công, dừng polling');
                    handlePaymentSuccess();
                    stopPolling();
                    return;
                } else if (paymentStatus === "failed") {
                    console.log('❌ Thanh toán thất bại, dừng polling');
                    handlePaymentFailure();
                    stopPolling();
                    return;
                } else if (paymentStatus === "pending") {
                    // Tăng số lần polling và tiếp tục nếu chưa đạt giới hạn
                    setPollCount(prev => prev + 1);
                    
                    if (pollCount + 1 < maxPolls) {
                        console.log(`⏳ Vẫn đang chờ, kiểm tra lại sau 5 giây... (${pollCount + 1}/${maxPolls})`);
                        pollingRef.current = setTimeout(() => {
                            checkPaymentStatus();
                        }, 5000); // Tăng lên 5 giây thay vì 3 giây
                    } else {
                        console.log('⏰ Đã đạt giới hạn polling, dừng kiểm tra');
                        message.warning("Đã kiểm tra trạng thái thanh toán trong 5 phút. Vui lòng kiểm tra lại sau.");
                        stopPolling();
                    }
                } else {
                    console.log(`⚠️ Trạng thái không xác định: ${paymentStatus}, dừng polling`);
                    stopPolling();
                }
            } else {
                console.error("Không thể kiểm tra trạng thái thanh toán:", response.data.message);
                
                // Tăng số lần polling và tiếp tục nếu chưa đạt giới hạn
                setPollCount(prev => prev + 1);
                
                if (pollCount + 1 < maxPolls) {
                    console.log(`🔄 Có lỗi, kiểm tra lại sau 5 giây... (${pollCount + 1}/${maxPolls})`);
                    pollingRef.current = setTimeout(() => {
                        checkPaymentStatus();
                    }, 5000);
                } else {
                    console.log('⏰ Đã đạt giới hạn polling sau nhiều lỗi, dừng kiểm tra');
                    message.warning("Đã gặp nhiều lỗi khi kiểm tra trạng thái. Vui lòng kiểm tra lại sau.");
                    stopPolling();
                }
            }
        } catch (error) {
            console.error("Lỗi khi kiểm tra trạng thái thanh toán:", error);
            
            if (error.response?.status === 401) {
                message.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!");
                stopPolling();
                navigate('/login');
                return;
            } else {
                // Tăng số lần polling và tiếp tục nếu chưa đạt giới hạn
                setPollCount(prev => prev + 1);
                
                if (pollCount + 1 < maxPolls) {
                    console.log(`🔄 Có lỗi mạng, kiểm tra lại sau 5 giây... (${pollCount + 1}/${maxPolls})`);
                    pollingRef.current = setTimeout(() => {
                        checkPaymentStatus();
                    }, 5000);
                } else {
                    console.log('⏰ Đã đạt giới hạn polling sau nhiều lỗi mạng, dừng kiểm tra');
                    message.warning("Đã gặp nhiều lỗi mạng. Vui lòng kiểm tra lại sau.");
                    stopPolling();
                }
            }
        }
    };

    // Hàm bắt đầu polling
    const startPolling = () => {
        if (isPolling) {
            console.log('⚠️ Polling đang chạy, không bắt đầu mới');
            return;
        }
        
        setIsPolling(true);
        setPollCount(0);
        console.log('🔄 Bắt đầu polling trạng thái thanh toán');
        console.log('📊 Cấu hình polling: Tối đa', maxPolls, 'lần, mỗi 5 giây');
        message.info("Đang kiểm tra trạng thái thanh toán...");
        
        // Bắt đầu kiểm tra sau 2 giây
        pollingRef.current = setTimeout(() => {
            checkPaymentStatus();
        }, 2000);
    };

    // Hàm dừng polling
    const stopPolling = () => {
        if (pollingRef.current) {
            clearTimeout(pollingRef.current);
            pollingRef.current = null;
        }
        setIsPolling(false);
        setPollCount(0);
        console.log('🛑 Đã dừng polling');
        console.log('📊 Tổng số lần kiểm tra:', pollCount);
    };

    // Hàm dừng polling thủ công (cho người dùng)
    const stopPollingManual = () => {
        stopPolling();
        message.info("Đã dừng kiểm tra tự động. Bạn có thể kiểm tra thủ công sau.");
        console.log('👤 Người dùng đã dừng polling thủ công');
    };

    const isVnPayPayment = (method) => {
        if (typeof method === 'object' && method?.payment_method_name) {
            return method.payment_method_name === 'vnpay';
        } else if (typeof method === 'string') {
            return method === 'vnpay' || method === 'VNPay';
        }
        return false;
    };

    const isCodPayment = (method) => {
        if (typeof method === 'object' && method?.payment_method_name) {
            return method.payment_method_name === 'cash_on_delivery';
        } else if (typeof method === 'string') {
            return method === 'cod' || method === 'COD';
        }
        return false;
    };

    // Helper function để tính tổng tiền thanh toán
    const calculateTotalPayment = () => {
        const totalPrice = orderData?.order_total_price || 0;
        const shippingFee = orderData?.order_shipping_fee || 0;
        const discountAmount = orderData?.order_discount_amount || 0;
        return totalPrice + shippingFee - discountAmount;
    };

    // Helper function để format tiền
    const formatCurrency = (amount) => {
        return amount.toLocaleString("vi-VN") + " ₫";
    };

    if (!orderData) {
        if (orderNotFound) {
            return (
                <>
                    {/* Header */}
                    <header className="bg-white shadow px-4 py-3 d-flex justify-content-between align-items-center position-sticky top-0 z-3">
                        <h1 className="fs-3 fw-bold text-success">NHÀ SÁCH ONLINE</h1>
                        <nav className="d-flex align-items-center gap-3 text-secondary fw-medium">
                            <a href="/home" className="text-decoration-none text-reset" style={{ cursor: "pointer" }}>Trang chủ</a>
                            <a href="/products" className="text-decoration-none text-reset" style={{ cursor: "pointer" }}>Sản phẩm</a>
                            <CartIcon />
                            {user ? (
                                <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                                    <div style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
                                        <UserOutlined style={{ fontSize: 20, color: "inherit" }} />
                                        <span>{user.name}</span>
                                    </div>
                                </Dropdown>
                            ) : (
                                <Button type="default" onClick={() => navigate('/login')}>Đăng nhập</Button>
                            )}
                        </nav>
                    </header>

                    {/* Main content */}
                    <div className="container mt-4">
                        <div className="p-4">
                            <Result
                                status="404"
                                title="Không tìm thấy thông tin đơn hàng"
                                subTitle="Vui lòng quay lại trang chủ"
                                extra={
                                    <Button type="primary" onClick={() => navigate("/home")}>
                                        Về trang chủ
                                    </Button>
                                }
                            />
                        </div>
                    </div>
                </>
            );
        }
        
        return (
            <>
                {/* Header */}
                <header className="bg-white shadow px-4 py-3 d-flex justify-content-between align-items-center position-sticky top-0 z-3">
                    <h1 className="fs-3 fw-bold text-success">NHÀ SÁCH ONLINE</h1>
                    <nav className="d-flex align-items-center gap-3 text-secondary fw-medium">
                        <a href="/home" className="text-decoration-none text-reset" style={{ cursor: "pointer" }}>Trang chủ</a>
                        <a href="/products" className="text-decoration-none text-reset" style={{ cursor: "pointer" }}>Sản phẩm</a>
                        <CartIcon />
                        {user ? (
                            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                                <div style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
                                    <UserOutlined style={{ fontSize: 20, color: "inherit" }} />
                                    <span>{user.name}</span>
                                </div>
                            </Dropdown>
                        ) : (
                            <Button type="default" onClick={() => navigate('/login')}>Đăng nhập</Button>
                        )}
                    </nav>
                </header>

                {/* Main content */}
                <div className="container mt-4">
                    <div className="p-4">
                        <div className="text-center">
                            <Spin size="large" />
                            <p className="mt-4">Đang tải thông tin đơn hàng...</p>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            {/* Header */}
            <header className="bg-white shadow px-4 py-3 d-flex justify-content-between align-items-center position-sticky top-0 z-3">
                <h1 className="fs-3 fw-bold text-success">NHÀ SÁCH ONLINE</h1>
                <nav className="d-flex align-items-center gap-3 text-secondary fw-medium">
                    <a href="/home" className="text-decoration-none text-reset" style={{ cursor: "pointer" }}>Trang chủ</a>
                    <a href="/products" className="text-decoration-none text-reset" style={{ cursor: "pointer" }}>Sản phẩm</a>
                    <CartIcon />
                    {user ? (
                        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                            <div style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
                                <UserOutlined style={{ fontSize: 20, color: "inherit" }} />
                                <span>{user.name}</span>
                            </div>
                        </Dropdown>
                    ) : (
                        <Button type="default" onClick={() => navigate('/login')}>Đăng nhập</Button>
                    )}
                </nav>
            </header>

            {/* Main content */}
            <div className="container mt-4">
                {/* Breadcrumb */}
                <div className="mb-3">
                    <Button 
                        type="link" 
                        icon={<ArrowLeftOutlined />} 
                        onClick={() => navigate(-1)}
                        className="p-0"
                    >
                        Quay lại
                    </Button>
                </div>
                
                <Title level={2} className="text-center mb-4">Thanh toán đơn hàng</Title>

                <div className="max-w-4xl mx-auto">
                    {/* Steps */}
                    <Card className="mb-6" style={{ borderRadius: "12px", boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)" }}>
                        <Steps current={currentStep}>
                            <Step 
                                title="Đặt hàng" 
                                description="Đã hoàn thành"
                                icon={<ShoppingOutlined />}
                            />
                            <Step 
                                title="Thanh toán" 
                                description="Đang xử lý"
                                icon={<DollarOutlined />}
                            />
                            <Step 
                                title="Hoàn tất" 
                                description="Chờ xác nhận"
                                icon={<CheckCircleOutlined />}
                            />
                        </Steps>
                    </Card>

                    {/* Thông tin đơn hàng */}
                    <Card title="Thông tin đơn hàng" className="mb-6" style={{ borderRadius: "12px", boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)" }}>
                        <Descriptions bordered column={2}>
                            <Descriptions.Item label="Mã đơn hàng">
                                <Text code>{orderData?._id || 'N/A'}</Text>
                            </Descriptions.Item>
                            <Descriptions.Item label="Ngày đặt">
                                {orderData?.order_order_date ? new Date(orderData.order_order_date).toLocaleString("vi-VN") : 'N/A'}
                            </Descriptions.Item>
                            <Descriptions.Item label="Trạng thái đơn hàng">
                                <Tag color={getOrderStatusColor(orderData?.order_status?.order_status_name)}>
                                    {getOrderStatusText(orderData?.order_status)}
                                </Tag>
                            </Descriptions.Item>
                            <Descriptions.Item label="Phương thức thanh toán">
                                <Tag color="blue">
                                    {getPaymentMethodText(orderData?.payment_method)}
                                </Tag>
                            </Descriptions.Item>
                            <Descriptions.Item label="Tổng tiền hàng">
                                <Text strong>{formatCurrency(orderData?.order_total_price || 0)}</Text>
                            </Descriptions.Item>
                            <Descriptions.Item label="Phí vận chuyển">
                                <Text>{formatCurrency(orderData?.order_shipping_fee || 0)}</Text>
                            </Descriptions.Item>
                            {orderData?.order_discount_amount > 0 && (
                                <Descriptions.Item label="Giảm giá">
                                    <Text type="danger">-{formatCurrency(orderData?.order_discount_amount || 0)}</Text>
                                </Descriptions.Item>
                            )}
                            <Descriptions.Item label="Tổng thanh toán" span={2}>
                                <div className="text-center">
                                    <Text strong style={{ fontSize: "20px", color: "#1890ff" }}>
                                        {formatCurrency(calculateTotalPayment())}
                                    </Text>
                                    {orderData?.order_discount_amount > 0 && (
                                        <div className="mt-2">
                                            <Tag color="green" icon={<CheckCircleOutlined />}>
                                                Bạn đã tiết kiệm {formatCurrency(orderData?.order_discount_amount || 0)}
                                            </Tag>
                                        </div>
                                    )}
                                </div>
                            </Descriptions.Item>
                        </Descriptions>

                        {/* Danh sách sản phẩm
                        {orderData?.products && orderData.products.length > 0 && (
                            <div className="mt-4">
                                <Divider orientation="left">Danh sách sản phẩm</Divider>
                                <div>
                                    {orderData.products.map((product, index) => (
                                        <div key={index} className="flex justify-between items-center p-2 border rounded mb-2">
                                            <div className="flex items-center gap-3">
                                                <div className="w-12 h-16 bg-gray-200 rounded flex items-center justify-center">
                                                    {product.image ? (
                                                        <img 
                                                            src={product.image} 
                                                            alt={product.name || 'Sản phẩm'} 
                                                            className="w-full h-full object-cover rounded"
                                                        />
                                                    ) : (
                                                        <span className="text-gray-500 text-xs">No Image</span>
                                                    )}
                                                </div>
                                                <div>
                                                    <Text strong>{product.name || product.book?.name || 'Tên sản phẩm'}</Text>
                                                    <br />
                                                    <Text type="secondary">
                                                        Số lượng: {product.quantity || product.order_detail_quantity || 0}
                                                    </Text>
                                                </div>
                                            </div>
                                            <Text strong>
                                                {(product.price || product.order_detail_price || 0).toLocaleString("vi-VN")} ₫
                                            </Text>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )} */}
                    </Card>

                    {/* Thanh toán */}
                    {currentStep === 1 && isVnPayPayment(orderData?.payment_method) && (
                        <Card title="Thanh toán" className="mb-6" style={{ borderRadius: "12px", boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)" }}>
                            <div className="text-center">
                                <Title level={4}>Thanh toán qua VNPay</Title>
                                <p className="text-muted mb-4">
                                    Bạn đã chọn thanh toán qua VNPay. Vui lòng click vào nút bên dưới để tiến hành thanh toán.
                                </p>
                                
                                {/* Hiển thị số tiền cần thanh toán */}
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                                    <div className="text-lg font-semibold text-blue-800 mb-2">
                                        Số tiền cần thanh toán:
                                    </div>
                                    <div className="text-2xl font-bold text-blue-600">
                                        {formatCurrency(calculateTotalPayment())}
                                    </div>
                                    {orderData?.order_discount_amount > 0 && (
                                        <div className="text-sm text-green-600 mt-1">
                                            Đã giảm {formatCurrency(orderData?.order_discount_amount || 0)} từ mã giảm giá
                                        </div>
                                    )}
                                </div>
                                
                                {/* Hiển thị trạng thái polling */}
                                {isPolling && (
                                    <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                        <div className="flex items-center justify-center space-x-2 mb-2">
                                            <Spin size="small" />
                                            <span className="text-blue-600 font-medium">
                                                Đang kiểm tra trạng thái thanh toán...
                                            </span>
                                        </div>
                                        <div className="text-sm text-blue-500 mb-2">
                                            Lần kiểm tra: {pollCount + 1}/{maxPolls} 
                                            (Tối đa 5 phút)
                                        </div>
                                        <Button 
                                            size="small" 
                                            onClick={stopPollingManual}
                                            danger
                                        >
                                            Dừng kiểm tra tự động
                                        </Button>
                                    </div>
                                )}
                                
                                <Space>
                                    <Button 
                                        type="primary" 
                                        size="large"
                                        onClick={() => handlePaymentMethodSelect("vnpay")}
                                        icon={<CreditCardOutlined />}
                                        style={{ 
                                            backgroundColor: "#0055a4", 
                                            borderColor: "#0055a4",
                                            borderRadius: "8px",
                                            fontWeight: "bold",
                                            boxShadow: "0 4px 12px rgba(0, 85, 164, 0.3)"
                                        }}
                                        disabled={isPolling}
                                    >
                                        {isPolling ? 'Đang xử lý...' : 'Thanh toán qua VNPay'}
                                    </Button>
                                    
                                    <Button 
                                        size="large"
                                        onClick={() => navigate("/user/orders")}
                                        style={{
                                            borderRadius: "8px",
                                            fontWeight: "bold"
                                        }}
                                    >
                                        Xem đơn hàng
                                    </Button>
                                </Space>
                            </div>
                        </Card>
                    )}

                    {/* Thông báo cho COD */}
                    {currentStep === 1 && isCodPayment(orderData?.payment_method) && (
                        <Card title="Thông báo" className="mb-6" style={{ borderRadius: "12px", boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)" }}>
                            <div className="text-center">
                                <Title level={4}>Đơn hàng COD</Title>
                                <p className="text-muted mb-4">
                                    Bạn đã chọn thanh toán khi nhận hàng (COD). Đơn hàng sẽ được xử lý và giao đến địa chỉ của bạn.
                                </p>
                                
                                {/* Hiển thị số tiền cần thanh toán khi nhận hàng */}
                                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                                    <div className="text-lg font-semibold text-green-800 mb-2">
                                        Số tiền cần thanh toán khi nhận hàng:
                                    </div>
                                    <div className="text-2xl font-bold text-green-600">
                                        {formatCurrency(calculateTotalPayment())}
                                    </div>
                                    {orderData?.order_discount_amount > 0 && (
                                        <div className="text-sm text-green-600 mt-1">
                                            Đã giảm {formatCurrency(orderData?.order_discount_amount || 0)} từ mã giảm giá
                                        </div>
                                    )}
                                </div>
                                
                                <Button 
                                    type="primary" 
                                    size="large"
                                    onClick={() => setCurrentStep(2)}
                                    icon={<CheckCircleOutlined />}
                                >
                                    Xác nhận đơn hàng
                                </Button>
                            </div>
                        </Card>
                    )}

                    {/* Kết quả thành công */}
                    {currentStep === 2 && (
                        <Card style={{ borderRadius: "12px", boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)" }}>
                            <Result
                                status="success"
                                title="Thanh toán thành công!"
                                subTitle="Đơn hàng của bạn đã được xử lý thành công. Chúng tôi sẽ liên hệ với bạn sớm nhất."
                                extra={[
                                    <Button 
                                        type="primary" 
                                        key="orders"
                                        onClick={() => navigate("/user/orders")}
                                        style={{
                                            borderRadius: "8px",
                                            fontWeight: "bold",
                                            boxShadow: "0 4px 12px rgba(24, 144, 255, 0.3)"
                                        }}
                                    >
                                        Xem đơn hàng
                                    </Button>,
                                    <Button 
                                        key="home"
                                        onClick={() => navigate("/home")}
                                        style={{
                                            borderRadius: "8px",
                                            fontWeight: "bold"
                                        }}
                                    >
                                        Về trang chủ
                                    </Button>
                                ]}
                            />
                        </Card>
                    )}

                    {/* Kết quả thất bại */}
                    {currentStep === 3 && (
                        <Card style={{ borderRadius: "12px", boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)" }}>
                            <Result
                                status="error"
                                title="Thanh toán thất bại"
                                subTitle="Có lỗi xảy ra trong quá trình thanh toán. Vui lòng thử lại."
                                extra={[
                                    <Button 
                                        type="primary" 
                                        key="retry"
                                        onClick={() => {
                                            setCurrentStep(1);
                                            // Reset polling state khi thử lại
                                            setIsPolling(false);
                                            setPollCount(0);
                                        }}
                                        style={{
                                            borderRadius: "8px",
                                            fontWeight: "bold",
                                            boxShadow: "0 4px 12px rgba(24, 144, 255, 0.3)"
                                        }}
                                    >
                                        Thử lại
                                    </Button>,
                                    <Button 
                                        key="orders"
                                        onClick={() => navigate("/user/orders")}
                                        style={{
                                            borderRadius: "8px",
                                            fontWeight: "bold"
                                        }}
                                    >
                                        Xem đơn hàng
                                    </Button>
                                ]}
                            />
                        </Card>
                    )}

                    {/* Nút điều hướng */}
                    {currentStep === 0 && (
                        <Card style={{ borderRadius: "12px", boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)" }}>
                            <div className="text-center">
                                <Space>
                                    {isVnPayPayment(orderData?.payment_method) ? (
                                        <Button 
                                            type="primary" 
                                            size="large"
                                            onClick={() => setCurrentStep(1)}
                                            style={{
                                                borderRadius: "8px",
                                                fontWeight: "bold",
                                                boxShadow: "0 4px 12px rgba(24, 144, 255, 0.3)"
                                            }}
                                        >
                                            Tiến hành thanh toán
                                        </Button>
                                    ) : isCodPayment(orderData?.payment_method) ? (
                                        <Button 
                                            type="primary" 
                                            size="large"
                                            onClick={() => setCurrentStep(2)}
                                            style={{
                                                borderRadius: "8px",
                                                fontWeight: "bold",
                                                boxShadow: "0 4px 12px rgba(24, 144, 255, 0.3)"
                                            }}
                                        >
                                            Xác nhận đơn hàng
                                        </Button>
                                    ) : (
                                        <Button 
                                            type="primary" 
                                            size="large"
                                            onClick={() => setCurrentStep(1)}
                                            style={{
                                                borderRadius: "8px",
                                                fontWeight: "bold",
                                                boxShadow: "0 4px 12px rgba(24, 144, 255, 0.3)"
                                            }}
                                        >
                                            Tiếp tục
                                        </Button>
                                    )}
                                    <Button 
                                        size="large"
                                        onClick={() => navigate("/user/orders")}
                                        style={{
                                            borderRadius: "8px",
                                            fontWeight: "bold"
                                        }}
                                    >
                                        Xem đơn hàng
                                    </Button>
                                </Space>
                                
                                {/* Thông báo cho đơn hàng VNPay */}
                                {isVnPayPayment(orderData?.payment_method) && (
                                    <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                        <p className="text-blue-800 mb-2">
                                            <strong>Lưu ý:</strong> Đơn hàng này sử dụng phương thức thanh toán VNPay.
                                        </p>
                                        <p className="text-blue-600 text-sm mb-0">
                                            • Bạn có thể thanh toán ngay bây giờ hoặc thanh toán sau trong phần "Đơn hàng của tôi"
                                        </p>
                                    </div>
                                )}
                            </div>
                        </Card>
                    )}

                    {/* Modal xác nhận thanh toán */}
                    <Modal
                        title="Xác nhận thanh toán"
                        open={paymentModalVisible}
                        onCancel={() => setPaymentModalVisible(false)}
                        footer={[
                            <Button key="cancel" onClick={() => setPaymentModalVisible(false)} style={{ borderRadius: "8px" }}>
                                Hủy
                            </Button>,
                            <Button 
                                key="confirm" 
                                type="primary" 
                                loading={loading}
                                onClick={processPayment}
                                style={{
                                    borderRadius: "8px",
                                    fontWeight: "bold",
                                    boxShadow: "0 4px 12px rgba(24, 144, 255, 0.3)"
                                }}
                            >
                                Xác nhận thanh toán
                            </Button>
                        ]}
                    >
                        <div className="text-center">
                            <p>Bạn có chắc chắn muốn thanh toán đơn hàng này?</p>
                            
                            {/* Hiển thị chi tiết số tiền */}
                            <div className="text-left bg-gray-50 p-3 rounded-lg my-3">
                                <div className="flex justify-between mb-2">
                                    <span>Tổng tiền hàng:</span>
                                    <span>{formatCurrency(orderData?.order_total_price || 0)}</span>
                                </div>
                                <div className="flex justify-between mb-2">
                                    <span>Phí vận chuyển:</span>
                                    <span>{formatCurrency(orderData?.order_shipping_fee || 0)}</span>
                                </div>
                                {orderData?.order_discount_amount > 0 && (
                                    <div className="flex justify-between mb-2 text-red-600">
                                        <span>Giảm giá:</span>
                                        <span>-{formatCurrency(orderData?.order_discount_amount || 0)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between font-bold text-lg border-t pt-2">
                                    <span>Tổng thanh toán:</span>
                                    <span className="text-blue-600">
                                        {formatCurrency(calculateTotalPayment())}
                                    </span>
                                </div>
                            </div>
                            
                            <p>Phương thức: {getPaymentMethodText(orderData?.payment_method)}</p>
                        </div>
                    </Modal>
                </div>
            </div>
        </>
    );
};

export default PaymentPage; 