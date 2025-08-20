import React, { useState, useEffect } from "react";
import { 
    Table, 
    Card, 
    Tag, 
    Button, 
    Space, 
    Modal, 
    Descriptions, 
    Image,
    Typography,
    message,
    Badge,
    Dropdown,
    Divider
} from "antd";
import { EyeOutlined, ReloadOutlined, ArrowLeftOutlined, UserOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import CartIcon from "../../components/CartIcon";
import { 
    validOrderStatuses, 
    getOrderStatusColor, 
    getOrderStatusText, 
    getPaymentMethodText 
} from "../../utils/statusUtils";

const { Title, Text } = Typography;

const UserOrdersPage = () => {
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.user);
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [detailModalVisible, setDetailModalVisible] = useState(false);

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get("http://localhost:8080/api/v1/user/orders", {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data.success) {
                setOrders(response.data.data);
            }
        } catch (error) {
            console.error("Lỗi khi lấy danh sách đơn hàng:", error);
            message.error("Không thể tải danh sách đơn hàng!");
        } finally {
            setLoading(false);
        }
    };

    // Helper function để format tiền
    const formatCurrency = (amount) => {
        return amount.toLocaleString("vi-VN") + " ₫";
    };

    // Helper function để tính tổng tiền thanh toán
    const calculateTotalPayment = (order) => {
        const totalPrice = order.order_total_price || 0;
        const shippingFee = order.order_shipping_fee || 0;
        const discountAmount = order.order_discount_amount || 0;
        return totalPrice + shippingFee - discountAmount;
    };

    const showOrderDetail = async (orderId) => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(`http://localhost:8080/api/v1/user/orders/${orderId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data.success) {
                setSelectedOrder(response.data.data);
                setDetailModalVisible(true);
            }
        } catch (error) {
            console.error("Lỗi khi lấy chi tiết đơn hàng:", error);
            message.error("Không thể tải chi tiết đơn hàng!");
        }
    };

    // Hàm xử lý thanh toán đơn hàng
    const handlePayment = (order) => {
        // Chuẩn bị dữ liệu đơn hàng để truyền đến trang thanh toán
        const orderDataForPayment = {
            _id: order._id,
            order_total_price: order.order_total_price,
            order_shipping_fee: order.order_shipping_fee,
            order_order_date: order.order_order_date,
            order_status: order.order_status,
            payment_method: order.payment_method.payment_method_name,
            products: order.order_details?.map(detail => ({
                _id: detail.book._id,
                name: detail.book.name,
                price: detail.order_detail_price,
                quantity: detail.order_detail_quantity,
                image: detail.book.image
            })) || [],
            address: order.address,
            shipping_method: "standard", // Mặc định
            note: order.order_note,
            order_discount_amount: order.order_discount_amount || 0
        };
        
        // Chuyển đến trang thanh toán
        navigate("/user/payment", { 
            state: { orderData: orderDataForPayment } 
        });
    };

    const columns = [
        {
            title: "Mã đơn hàng",
            dataIndex: "_id",
            key: "_id",
            render: (id) => <Text code>{id.slice(-8)}</Text>,
        },
        {
            title: "Ngày đặt",
            dataIndex: "order_order_date",
            key: "order_order_date",
            render: (date) => new Date(date).toLocaleDateString("vi-VN"),
        },
        {
            title: "Tổng tiền",
            dataIndex: "order_total_price",
            key: "order_total_price",
            render: (price) => (
                <Text strong style={{ color: '#1890ff' }}>
                    {formatCurrency(price)}
                </Text>
            ),
        },
        {
            title: "Trạng thái",
            dataIndex: "order_status",
            key: "order_status",
            render: (status) => (
                <Tag color={getOrderStatusColor(status?.order_status_name)}>
                    {getOrderStatusText(status)}
                </Tag>
            ),
        },
        {
            title: "Phương thức thanh toán",
            dataIndex: "payment_method",
            key: "payment_method",
            render: (method) => getPaymentMethodText(method.payment_method_name),
        },
        {
            title: "Trạng thái thanh toán",
            key: "payment_status",
            render: (_, record) => {
                // Kiểm tra trạng thái thanh toán
                const isVnPay = record.payment_method?.payment_method_name === "vnpay";
                const isPending = record.order_status?.order_status_name === "pending";
                
                if (isVnPay && isPending) {
                    return <Tag color="orange">Chưa thanh toán</Tag>;
                } else if (isVnPay && !isPending) {
                    return <Tag color="green">Đã thanh toán</Tag>;
                } else if (record.payment_method?.payment_method_name === "cash_on_delivery") {
                    return <Tag color="blue">Thanh toán khi nhận hàng</Tag>;
                } else {
                    return <Tag color="default">N/A</Tag>;
                }
            },
        },
        {
            title: "Thao tác",
            key: "actions",
            render: (_, record) => (
                <Space>
                    <Button
                        type="primary"
                        icon={<EyeOutlined />}
                        size="small"
                        onClick={() => showOrderDetail(record._id)}
                    >
                        Chi tiết
                    </Button>
                    {/* Hiển thị nút thanh toán cho đơn hàng VNPay chưa thanh toán */}
                    {record.payment_method?.payment_method_name === "vnpay" && 
                     record.order_status?.order_status_name === "pending" && (
                        <Button
                            type="primary"
                            danger
                            size="small"
                            onClick={() => handlePayment(record)}
                        >
                            Thanh toán
                        </Button>
                    )}
                </Space>
            ),
        },
    ];

    const formatAddress = (address) => {
        if (!address) return "N/A";
        return `${address.address_detail}, ${address.address_ward_name}, ${address.address_district_name}, ${address.address_province_name}`;
    };

    const handleLogout = () => {
        localStorage.clear();
        navigate('/login');
        message.success('Đã đăng xuất thành công!');
    };

    const userMenuItems = [
        {
            key: 'profile',
            label: 'Thông tin cá nhân',
            onClick: () => navigate('/user/profile')
        },
        {
            key: 'orders',
            label: 'Đơn hàng của tôi',
            onClick: () => navigate('/user/orders')
        },
        {
            type: 'divider'
        },
        {
            key: 'logout',
            label: 'Đăng xuất',
            onClick: handleLogout
        }
    ];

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
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <Title level={2}>Đơn hàng của tôi</Title>
                    <Button
                        icon={<ReloadOutlined />}
                        onClick={fetchOrders}
                        loading={loading}
                    >
                        Làm mới
                    </Button>
                </div>

                <Card>
                    <Table
                        columns={columns}
                        dataSource={orders}
                        rowKey="_id"
                        loading={loading}
                        pagination={{
                            pageSize: 10,
                            showSizeChanger: true,
                            showQuickJumper: true,
                            showTotal: (total, range) =>
                                `${range[0]}-${range[1]} của ${total} đơn hàng`,
                        }}
                    />
                </Card>

                {/* Modal chi tiết đơn hàng */}
                <Modal
                    title="Chi tiết đơn hàng"
                    open={detailModalVisible}
                    onCancel={() => setDetailModalVisible(false)}
                    footer={null}
                    width={800}
                >
                    {selectedOrder && (
                        <div>
                            <Descriptions title="Thông tin đơn hàng" bordered column={2}>
                                <Descriptions.Item label="Mã đơn hàng">
                                    <Text code>{selectedOrder._id}</Text>
                                </Descriptions.Item>
                                <Descriptions.Item label="Ngày đặt">
                                    {new Date(selectedOrder.order_order_date).toLocaleString("vi-VN")}
                                </Descriptions.Item>
                                <Descriptions.Item label="Trạng thái">
                                    <Tag color={getOrderStatusColor(selectedOrder.order_status?.order_status_name)}>
                                        {getOrderStatusText(selectedOrder.order_status)}
                                    </Tag>
                                </Descriptions.Item>
                                <Descriptions.Item label="Phương thức thanh toán">
                                    <Tag color="blue">
                                        {getPaymentMethodText(selectedOrder.payment_method.payment_method_name)}
                                    </Tag>
                                </Descriptions.Item>
                                <Descriptions.Item label="Địa chỉ giao hàng" span={2}>
                                    {formatAddress(selectedOrder.address)}
                                </Descriptions.Item>
                                {selectedOrder.order_coupon && (
                                    <Descriptions.Item label="Mã giảm giá" span={2}>
                                        <Tag color="green">
                                            {selectedOrder.order_coupon.coupon_code} - {selectedOrder.order_coupon.coupon_name}
                                        </Tag>
                                    </Descriptions.Item>
                                )}
                                <Descriptions.Item label="Ghi chú" span={2}>
                                    {selectedOrder.order_note || "Không có"}
                                </Descriptions.Item>
                            </Descriptions>

                            <div className="mt-4">
                                <Title level={4}>Sản phẩm đã đặt</Title>
                                <Table
                                    columns={[
                                        {
                                            title: "Sản phẩm",
                                            key: "image",
                                            width: 80,
                                            render: (_, record) => (
                                                <Image
                                                    src={record.book.image}
                                                    alt={record.book.name}
                                                    width={60}
                                                    height={80}
                                                    style={{ objectFit: "cover" }}
                                                />
                                            ),
                                        },
                                        {
                                            title: "Tên sản phẩm",
                                            dataIndex: ["book", "name"],
                                            key: "name",
                                            render: (text) => <Text strong>{text}</Text>,
                                        },
                                        {
                                            title: "Đơn giá",
                                            dataIndex: "order_detail_price",
                                            key: "price",
                                            render: (price) => (
                                                <Text strong style={{ color: '#1890ff' }}>
                                                    {formatCurrency(price)}
                                                </Text>
                                            ),
                                        },
                                        {
                                            title: "Số lượng",
                                            dataIndex: "order_detail_quantity",
                                            key: "quantity",
                                            render: (quantity) => (
                                                <Text style={{ fontWeight: '500' }}>{quantity}</Text>
                                            ),
                                        },
                                        {
                                            title: "Thành tiền",
                                            key: "subtotal",
                                            render: (_, record) => (
                                                <Text strong style={{ color: '#52c41a', fontSize: '14px' }}>
                                                    {formatCurrency(record.order_detail_price * record.order_detail_quantity)}
                                                </Text>
                                            ),
                                        },
                                    ]}
                                    dataSource={selectedOrder.order_details}
                                    pagination={false}
                                    rowKey="_id"
                                    size="small"
                                />
                            </div>

                            <div className="mt-4 text-end">
                                <Space direction="vertical" align="end">
                                    {/* Tổng tiền hàng */}
                                    <div>
                                        <Text>Tổng tiền hàng: </Text>
                                        <Text strong style={{ fontSize: '14px' }}>
                                            {formatCurrency(selectedOrder.order_total_price)}
                                        </Text>
                                    </div>
                                    
                                    {/* Phí vận chuyển */}
                                    <div>
                                        <Text>Phí vận chuyển: </Text>
                                        <Text strong style={{ fontSize: '14px' }}>
                                            {selectedOrder.order_shipping_fee === 0 ? (
                                                <span style={{ color: '#52c41a' }}>Miễn phí</span>
                                            ) : (
                                                formatCurrency(selectedOrder.order_shipping_fee)
                                            )}
                                        </Text>
                                    </div>
                                    
                                    {/* Giảm giá từ coupon */}
                                    {selectedOrder.order_discount_amount > 0 && (
                                        <div>
                                            <Text>Giảm giá: </Text>
                                            <Text strong style={{ fontSize: '14px', color: '#ff4d4f' }}>
                                                -{formatCurrency(selectedOrder.order_discount_amount)}
                                            </Text>
                                        </div>
                                    )}
                                    
                                    <Divider style={{ margin: '8px 0' }} />
                                    
                                    {/* Tổng thanh toán */}
                                    <div>
                                        <Text strong style={{ fontSize: "18px", color: "#1890ff" }}>
                                            Tổng thanh toán: {formatCurrency(calculateTotalPayment(selectedOrder))}
                                        </Text>
                                    </div>
                                    
                                    {/* Thông tin tiết kiệm */}
                                    {selectedOrder.order_discount_amount > 0 && (
                                        <div style={{ 
                                            backgroundColor: '#f6ffed', 
                                            padding: '8px 12px', 
                                            borderRadius: '6px',
                                            border: '1px solid #b7eb8f',
                                            textAlign: 'center'
                                        }}>
                                            <Text type="success" style={{ fontSize: '12px' }}>
                                                🎉 Bạn đã tiết kiệm được {formatCurrency(selectedOrder.order_discount_amount)}
                                            </Text>
                                        </div>
                                    )}
                                </Space>
                            </div>
                        </div>
                    )}
                </Modal>
            </div>
        </>
    );
};

export default UserOrdersPage; 