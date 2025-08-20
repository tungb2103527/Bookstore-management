import React, { useState, useEffect } from "react";
import Layout from "../../../components/Layout";
import { useSelector } from "react-redux";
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
    Select,
    Row,
    Col,
    Statistic,
    Badge,
    Tooltip
} from "antd";
import { 
    EyeOutlined, 
    ReloadOutlined, 
    EditOutlined,
    CheckCircleOutlined,
    TruckOutlined,
    StopOutlined
} from "@ant-design/icons";
import axios from "axios";
import { 
    validOrderStatuses, 
    validPaymentStatuses, 
    getOrderStatusColor, 
    getOrderStatusText, 
    getPaymentStatusColor, 
    getPaymentStatusText, 
    getPaymentMethodText 
} from "../../../utils/statusUtils";

const { Title, Text } = Typography;
const { Option } = Select;

const AdminOrdersPage = () => {
    const { user } = useSelector((state) => state.user);
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [detailModalVisible, setDetailModalVisible] = useState(false);
    const [updateModalVisible, setUpdateModalVisible] = useState(false);
    const [orderStatuses, setOrderStatuses] = useState([]);
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState("");

    useEffect(() => {
        fetchOrders();
        fetchOrderStatuses();
    }, []);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get("http://localhost:8080/api/v1/admin/orders", {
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

    const fetchOrderStatuses = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get("http://localhost:8080/api/v1/admin/order-statuses", {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data.success) {
                setOrderStatuses(response.data.data);
            }
        } catch (error) {
            console.error("Lỗi khi lấy danh sách trạng thái:", error);
            // Fallback về hardcoded statuses nếu API fail
            setOrderStatuses(validOrderStatuses);
        }
    };

    const showOrderDetail = async (orderId) => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(`http://localhost:8080/api/v1/admin/orders/${orderId}`, {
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

    const showUpdateStatus = (order) => {
        setSelectedOrder(order);
        // Sử dụng _id thực tế từ order_status nếu có
        if (order.order_status && order.order_status._id) {
            setSelectedStatus(order.order_status._id);
        } else {
            // Fallback: tìm trạng thái theo tên
            const currentStatus = orderStatuses.find(
                status => status.order_status_name === order.order_status?.order_status_name
            );
            setSelectedStatus(currentStatus ? currentStatus._id : "");
        }
        setUpdateModalVisible(true);
    };

    const handleUpdateStatus = async () => {
        if (!selectedStatus) {
            message.error("Vui lòng chọn trạng thái mới!");
            return;
        }

        setUpdatingStatus(true);
        try {
            const token = localStorage.getItem("token");
            // Sử dụng _id trực tiếp thay vì tìm kiếm
            const response = await axios.put(
                `http://localhost:8080/api/v1/admin/orders/${selectedOrder._id}/status`,
                { order_status: selectedStatus },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (response.data.success) {
                message.success("Cập nhật trạng thái thành công!");
                setUpdateModalVisible(false);
                fetchOrders(); // Refresh danh sách
            }
        } catch (error) {
            console.error("Lỗi khi cập nhật trạng thái:", error);
            message.error("Không thể cập nhật trạng thái!");
        } finally {
            setUpdatingStatus(false);
        }
    };

    const handleConfirmOrder = async (orderId) => {
        setUpdatingStatus(true);
        try {
            const token = localStorage.getItem("token");
            const response = await axios.put(
                `http://localhost:8080/api/v1/admin/orders/${orderId}/confirm`,
                {},
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (response.data.success) {
                message.success("Xác nhận đơn hàng thành công!");
                fetchOrders(); // Refresh danh sách
            }
        } catch (error) {
            console.error("Lỗi khi xác nhận đơn hàng:", error);
            message.error("Không thể xác nhận đơn hàng!");
        } finally {
            setUpdatingStatus(false);
        }
    };

    const handleRejectOrder = async (orderId) => {
        setUpdatingStatus(true);
        try {
            const token = localStorage.getItem("token");
            const response = await axios.put(
                `http://localhost:8080/api/v1/admin/orders/${orderId}/reject`,
                {},
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (response.data.success) {
                message.success("Từ chối đơn hàng thành công!");
                fetchOrders(); // Refresh danh sách
            }
        } catch (error) {
            console.error("Lỗi khi từ chối đơn hàng:", error);
            message.error("Không thể từ chối đơn hàng!");
        } finally {
            setUpdatingStatus(false);
        }
    };

    const columns = [
        {
            title: "Mã đơn hàng",
            dataIndex: "_id",
            key: "_id",
            render: (id) => <Text code>{id.slice(-8)}</Text>,
        },
        {
            title: "Khách hàng",
            dataIndex: "user",
            key: "user",
            render: (user) => (
                <div>
                    <div><Text strong>{user.name}</Text></div>
                    <div><Text type="secondary">{user.phone}</Text></div>
                </div>
            ),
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
                <Text strong>{price.toLocaleString("vi-VN")} ₫</Text>
            ),
        },
        {
            title: "Trạng thái",
            dataIndex: "order_status",
            key: "order_status",
            render: (status) => {
                if (!status) {
                    return <Tag color="default">N/A</Tag>;
                }
                
                const statusName = status.order_status_name;
                const displayName = status.display_name || getOrderStatusText(status);
                const color = getOrderStatusColor(statusName);
                
                return (
                    <Tag color={color}>
                        {displayName}
                    </Tag>
                );
            },
        },
        {
            title: "Phương thức thanh toán",
            dataIndex: "payment_method",
            key: "payment_method",
            render: (method) => getPaymentMethodText(method.payment_method_name),
        },
        {
            title: "Trạng thái thanh toán",
            dataIndex: "payment_status",
            key: "payment_status",
            render: (status) => (
                <Tag color={getPaymentStatusColor(status?.payment_status_name)}>
                    {getPaymentStatusText(status)}
                </Tag>
            ),
        },
        {
            title: "Thao tác",
            key: "actions",
            render: (_, record) => (
                <Space>
                    <Tooltip title="Xem chi tiết">
                        <Button
                            type="primary"
                            icon={<EyeOutlined />}
                            size="small"
                            onClick={() => showOrderDetail(record._id)}
                        />
                    </Tooltip>
                    <Tooltip title="Cập nhật trạng thái">
                        <Button
                            type="default"
                            icon={<EditOutlined />}
                            size="small"
                            onClick={() => showUpdateStatus(record)}
                        />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    const formatAddress = (address) => {
        if (!address) return "N/A";
        return `${address.address_detail}, ${address.address_ward_name}, ${address.address_district_name}, ${address.address_province_name}`;
    };

    // Thống kê
    const getStatistics = () => {
        const total = orders.length;
        
        // Sử dụng orderStatuses từ backend để tính toán thống kê
        const stats = {};
        orderStatuses.forEach(status => {
            stats[status.order_status_name] = orders.filter(
                order => order.order_status?.order_status_name === status.order_status_name
            ).length;
        });

        return { 
            total, 
            pending: stats.pending || 0,
            confirmed: stats.confirmed || 0,
            shipping: stats.shipping || 0,
            completed: stats.completed || 0,
            cancelled: stats.cancelled || 0
        };
    };

    const stats = getStatistics();

    return (
        <Layout>
            <div className="p-4">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <Title level={2}>Quản lý đơn hàng</Title>
                <Text type="secondary" style={{ display: 'block', textAlign: 'center', marginBottom: 16 }}>
                    {user?.role === 'employee' ? 'Nhân viên' : 'Admin'} - Quản lý và xử lý đơn hàng của khách hàng
                </Text>
                    <Button
                        icon={<ReloadOutlined />}
                        onClick={fetchOrders}
                        loading={loading}
                    >
                        Làm mới
                    </Button>
                </div>

                {/* Thống kê */}
                <Row gutter={16} className="mb-4">
                    <Col span={3}>
                        <Card>
                            <Statistic
                                title="Tổng đơn hàng"
                                value={stats.total}
                                valueStyle={{ color: '#3f8600' }}
                            />
                        </Card>
                    </Col>
                    <Col span={3}>
                        <Card>
                            <Statistic
                                title="Chờ xác nhận"
                                value={stats.pending}
                                valueStyle={{ color: '#faad14' }}
                                prefix={<Badge status="processing" />}
                            />
                        </Card>
                    </Col>
                    <Col span={3}>
                        <Card>
                            <Statistic
                                title="Đã xác nhận"
                                value={stats.confirmed}
                                valueStyle={{ color: '#1890ff' }}
                                prefix={<CheckCircleOutlined />}
                            />
                        </Card>
                    </Col>
                    <Col span={3}>
                        <Card>
                            <Statistic
                                title="Đang vận chuyển"
                                value={stats.shipping}
                                valueStyle={{ color: '#722ed1' }}
                                prefix={<TruckOutlined />}
                            />
                        </Card>
                    </Col>
                    <Col span={3}>
                        <Card>
                            <Statistic
                                title="Hoàn thành"
                                value={stats.completed}
                                valueStyle={{ color: '#52c41a' }}
                                prefix={<CheckCircleOutlined />}
                            />
                        </Card>
                    </Col>
                    <Col span={3}>
                        <Card>
                            <Statistic
                                title="Đã hủy"
                                value={stats.cancelled}
                                valueStyle={{ color: '#ff4d4f' }}
                                prefix={<StopOutlined />}
                            />
                        </Card>
                    </Col>
                    <Col span={3}>
                        <Card>
                            <Statistic
                                title="Chờ thanh toán"
                                value={orders.filter(order => order.payment_status?.payment_status_name === "pending").length}
                                valueStyle={{ color: '#faad14' }}
                                prefix={<Badge status="processing" />}
                            />
                        </Card>
                    </Col>
                    <Col span={3}>
                        <Card>
                            <Statistic
                                title="Đã thanh toán"
                                value={orders.filter(order => order.payment_status?.payment_status_name === "paid").length}
                                valueStyle={{ color: '#52c41a' }}
                                prefix={<CheckCircleOutlined />}
                            />
                        </Card>
                    </Col>
                </Row>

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
                                <Descriptions.Item label="Khách hàng">
                                    {selectedOrder.user.name} - {selectedOrder.user.phone}
                                </Descriptions.Item>
                                <Descriptions.Item label="Email">
                                    {selectedOrder.user.email}
                                </Descriptions.Item>
                                <Descriptions.Item label="Trạng thái">
                                    {selectedOrder.order_status ? (
                                        <Tag color={getOrderStatusColor(selectedOrder.order_status.order_status_name)}>
                                            {selectedOrder.order_status.display_name || getOrderStatusText(selectedOrder.order_status)}
                                        </Tag>
                                    ) : (
                                        <Tag color="default">N/A</Tag>
                                    )}
                                </Descriptions.Item>
                                <Descriptions.Item label="Phương thức thanh toán">
                                    {getPaymentMethodText(selectedOrder.payment_method.payment_method_name)}
                                </Descriptions.Item>
                                <Descriptions.Item label="Trạng thái thanh toán">
                                    <Tag color={getPaymentStatusColor(selectedOrder.payment_status?.payment_status_name)}>
                                        {getPaymentStatusText(selectedOrder.payment_status)}
                                    </Tag>
                                </Descriptions.Item>
                                <Descriptions.Item label="Địa chỉ giao hàng" span={2}>
                                    {formatAddress(selectedOrder.address)}
                                </Descriptions.Item>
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
                                        },
                                        {
                                            title: "Giá",
                                            dataIndex: "order_detail_price",
                                            key: "price",
                                            render: (price) => (
                                                <Text>{price.toLocaleString("vi-VN")} ₫</Text>
                                            ),
                                        },
                                        {
                                            title: "Số lượng",
                                            dataIndex: "order_detail_quantity",
                                            key: "quantity",
                                        },
                                        {
                                            title: "Thành tiền",
                                            key: "subtotal",
                                            render: (_, record) => (
                                                <Text strong>
                                                    {(record.order_detail_price * record.order_detail_quantity).toLocaleString("vi-VN")} ₫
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
                                    <div>
                                        <Text>Tổng tiền hàng: </Text>
                                        <Text strong>{selectedOrder.order_total_price.toLocaleString("vi-VN")} ₫</Text>
                                    </div>
                                    <div>
                                        <Text>Phí vận chuyển: </Text>
                                        <Text strong>{selectedOrder.order_shipping_fee.toLocaleString("vi-VN")} ₫</Text>
                                    </div>
                                    <div>
                                        <Text strong style={{ fontSize: "16px" }}>
                                            Tổng thanh toán: {(selectedOrder.order_total_price + selectedOrder.order_shipping_fee).toLocaleString("vi-VN")} ₫
                                        </Text>
                                    </div>
                                </Space>
                            </div>

                            {/* Nút xác nhận/từ chối đơn hàng */}
                            {selectedOrder?.order_status?.order_status_name === "pending" && (
                                <div className="mt-4 text-center">
                                    <Space>
                                        <Button
                                            type="primary"
                                            icon={<CheckCircleOutlined />}
                                            onClick={() => handleConfirmOrder(selectedOrder._id)}
                                            loading={updatingStatus}
                                        >
                                            Xác nhận đơn hàng
                                        </Button>
                                        <Button
                                            danger
                                            icon={<StopOutlined />}
                                            onClick={() => handleRejectOrder(selectedOrder._id)}
                                            loading={updatingStatus}
                                        >
                                            Từ chối đơn hàng
                                        </Button>
                                    </Space>
                                </div>
                            )}
                        </div>
                    )}
                </Modal>

                {/* Modal cập nhật trạng thái */}
                <Modal
                    title="Cập nhật trạng thái đơn hàng"
                    open={updateModalVisible}
                    onCancel={() => setUpdateModalVisible(false)}
                    onOk={handleUpdateStatus}
                    confirmLoading={updatingStatus}
                >
                    <div className="mb-3">
                        <Text strong>Trạng thái hiện tại: </Text>
                        {selectedOrder?.order_status ? (
                            <Tag color={getOrderStatusColor(selectedOrder.order_status.order_status_name)}>
                                {selectedOrder.order_status.display_name || getOrderStatusText(selectedOrder.order_status)}
                            </Tag>
                        ) : (
                            <Tag color="default">N/A</Tag>
                        )}
                    </div>
                    <div>
                        <Text strong>Trạng thái mới: </Text>
                        <Select
                            style={{ width: "100%", marginTop: 8 }}
                            value={selectedStatus}
                            onChange={setSelectedStatus}
                            placeholder="Chọn trạng thái mới"
                        >
                            {orderStatuses.map(status => (
                                <Option key={status._id} value={status._id}>
                                    {status.display_name}
                                </Option>
                            ))}
                        </Select>
                    </div>
                </Modal>
            </div>
        </Layout>
    );
};

export default AdminOrdersPage; 