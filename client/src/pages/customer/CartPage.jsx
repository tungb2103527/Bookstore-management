import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useSelector } from "react-redux";
import {
    UserOutlined,
    DeleteOutlined,
    PlusOutlined,
    MinusOutlined,
    ArrowLeftOutlined,
    ShoppingOutlined,
    ExclamationCircleOutlined
} from "@ant-design/icons";
import CartIcon from "../../components/CartIcon";
import {
    Button,
    Card,
    Row,
    Col,
    Typography,
    InputNumber,
    message,
    Popconfirm,
    Empty,
    Divider,
    Tag,
    Spin,
    Alert,
    Dropdown
} from "antd";
import "../../styles/CartPageStyles.css";

const { Title, Text, Paragraph } = Typography;

const CartPage = () => {
    const [cartData, setCartData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [updatingItems, setUpdatingItems] = useState(new Set());
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.user);

    useEffect(() => {
        if (user) {
            fetchCart();
        } else {
            setLoading(false);
        }
    }, [user]);

    const fetchCart = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem("token");
            const response = await axios.post(
                "http://localhost:8080/api/v1/cart/get-cart",
                { userId: user._id },
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                console.log("Debug - Cart data received:", response.data.data);
                console.log("Debug - Items detail:", response.data.data.items);
                setCartData(response.data.data);
            }
        } catch (error) {
            console.error("Lỗi khi lấy giỏ hàng:", error);
            message.error("Không thể tải giỏ hàng");
        } finally {
            setLoading(false);
        }
    };

    const updateQuantity = async (cartItemId, newQuantity) => {
        try {
            // Validate input
            if (!cartItemId) {
                message.error("ID sản phẩm không hợp lệ");
                return;
            }

            // Convert to number and validate
            const quantity = Number(newQuantity);
            console.log("Debug - newQuantity:", newQuantity, "quantity:", quantity, "type:", typeof quantity);
            
            if (isNaN(quantity) || quantity < 1) {
                console.log("Debug - Validation failed:", { isNaN: isNaN(quantity), quantity, newQuantity });
                message.error("Số lượng phải là số nguyên lớn hơn 0");
                return;
            }

            // Set updating state for this specific item
            setUpdatingItems(prev => new Set(prev).add(cartItemId));
            
            const token = localStorage.getItem("token");
            const response = await axios.put(
                "http://localhost:8080/api/v1/cart/update-cart-item",
                {
                    cartItemId,
                    quantity: quantity
                },
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                message.success("Đã cập nhật số lượng");
                fetchCart(); // Refresh cart data
            }
        } catch (error) {
            console.error("Lỗi khi cập nhật số lượng:", error);
            if (error.response?.data?.message) {
                message.error(error.response.data.message);
            } else {
                message.error("Không thể cập nhật số lượng");
            }
            // Refresh cart to show correct state
            fetchCart();
        } finally {
            // Remove updating state for this specific item
            setUpdatingItems(prev => {
                const newSet = new Set(prev);
                newSet.delete(cartItemId);
                return newSet;
            });
        }
    };

    const removeItem = async (cartItemId) => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.delete(
                `http://localhost:8080/api/v1/cart/remove-from-cart/${cartItemId}`,
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                message.success("Đã xóa sản phẩm khỏi giỏ hàng");
                fetchCart(); // Refresh cart data
            }
        } catch (error) {
            console.error("Lỗi khi xóa sản phẩm:", error);
            message.error("Không thể xóa sản phẩm");
        }
    };

    const clearCart = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.delete(
                "http://localhost:8080/api/v1/cart/clear-cart",
                {
                    headers: { Authorization: `Bearer ${token}` },
                    data: { userId: user._id }
                }
            );

            if (response.data.success) {
                message.success("Đã xóa toàn bộ giỏ hàng");
                fetchCart(); // Refresh cart data
            }
        } catch (error) {
            console.error("Lỗi khi xóa giỏ hàng:", error);
            message.error("Không thể xóa giỏ hàng");
        }
    };

    const handleCheckout = async () => {
        if (cartData.items.length === 0) {
            message.warning("Giỏ hàng trống!");
            return;
        }

        // Kiểm tra tồn kho trước khi checkout
        try {
            const token = localStorage.getItem("token");
            if (!token) {
                message.error("Vui lòng đăng nhập để tiếp tục!");
                navigate('/login');
                return;
            }

            const bookIds = cartData.items.map(item => item.book._id);
            
            const response = await axios.post(
                "http://localhost:8080/api/v1/user/check-inventory",
                { bookIds },
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                const inventoryData = response.data.data;
                const insufficientItems = [];

                for (const item of cartData.items) {
                    const bookInventory = inventoryData.find(inv => inv._id === item.book._id);
                    if (bookInventory && bookInventory.quantity < item.cart_item_quantity) {
                        insufficientItems.push({
                            name: item.book.name || item.book.book_name,
                            requested: item.cart_item_quantity,
                            available: bookInventory.quantity
                        });
                    }
                }

                if (insufficientItems.length > 0) {
                    const errorMessage = insufficientItems.map(item => 
                        `"${item.name}": yêu cầu ${item.requested} cuốn, chỉ còn ${item.available} cuốn trong kho`
                    ).join('\n');
                    
                    message.error(`Không thể checkout: Một số sản phẩm không đủ số lượng trong kho:\n${errorMessage}`);
                    return;
                }

                // Nếu đủ hàng, chuyển đến trang đặt hàng
                navigate("/user/order", {
                    state: {
                        cartItems: cartData.items.map(item => ({
                            _id: item.book._id,
                            name: item.book.name || item.book.book_name,
                            price: item.book.price || item.book.book_price,
                            quantity: item.cart_item_quantity,
                            image: item.book.image || item.book.book_image
                        }))
                    }
                });
            }
        } catch (error) {
            console.error("Lỗi khi kiểm tra tồn kho:", error);
            message.error("Không thể kiểm tra tồn kho. Vui lòng thử lại!");
        }
    };

    const handleContinueShopping = () => {
        navigate("/products");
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

    if (!user) {
        return (
            <div className="container mt-4">
                <Alert
                    message="Vui lòng đăng nhập"
                    description="Bạn cần đăng nhập để xem giỏ hàng"
                    type="warning"
                    showIcon
                    action={
                        <Button size="small" type="primary" onClick={() => navigate('/login')}>
                            Đăng nhập
                        </Button>
                    }
                />
            </div>
        );
    }

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "60vh" }}>
                <Spin size="large" />
            </div>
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

                <Title level={2} className="mb-4">
                    <CartIcon />
                    <span className="ms-2">Giỏ hàng của bạn</span>
                </Title>

                {!cartData || cartData.items.length === 0 ? (
                    <Card>
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="Giỏ hàng trống"
                        >
                            <Button type="primary" onClick={handleContinueShopping}>
                                Tiếp tục mua sắm
                            </Button>
                        </Empty>
                    </Card>
                ) : (
                    <Row gutter={[24, 24]}>
                        {/* Danh sách sản phẩm */}
                        <Col xs={24} lg={16}>
                            <Card title="Sản phẩm trong giỏ hàng" className="mb-3">
                                {cartData.items.map((item) => (
                                    <div key={item._id} className="mb-4">
                                        <Row gutter={[16, 16]} align="middle">
                                            <Col xs={24} sm={4}>
                                                <img
                                                    src={item.book.image}
                                                    alt={item.book.name}
                                                    className="img-fluid rounded"
                                                    style={{ 
                                                        width: "100%", 
                                                        height: "100px", 
                                                        objectFit: "cover" 
                                                    }}
                                                />
                                            </Col>
                                            <Col xs={24} sm={8}>
                                                <div>
                                                    <Title level={5} className="mb-1">
                                                        {item.book.name}
                                                    </Title>
                                                    <Text type="secondary">
                                                        Tác giả: {item.book.author}
                                                    </Text>
                                                    <br />
                                                    <Tag color="blue" className="mt-1">
                                                        {item.book.category.name}
                                                    </Tag>
                                                </div>
                                            </Col>
                                            <Col xs={12} sm={3}>
                                                <div className="text-center">
                                                    <Text strong className="text-danger fs-5">
                                                        {item.cart_item_price.toLocaleString()} đ
                                                    </Text>
                                                </div>
                                            </Col>
                                            <Col xs={12} sm={4}>
                                                <div className="d-flex align-items-center justify-content-center">
                                                    <div className="d-flex align-items-center border rounded" style={{ width: "120px" }}>
                                                        <Button
                                                            type="text"
                                                            icon={<MinusOutlined />}
                                                            onClick={() => {
                                                                console.log("Debug - Minus button clicked:", {
                                                                    currentQuantity: item.cart_item_quantity,
                                                                    itemId: item._id
                                                                });
                                                                
                                                                // Validate current values
                                                                const currentQty = Number(item.cart_item_quantity) || 0;
                                                                
                                                                if (currentQty <= 0) {
                                                                    message.error("Dữ liệu số lượng không hợp lệ");
                                                                    return;
                                                                }
                                                                
                                                                const newQuantity = Math.max(1, currentQty - 1);
                                                                console.log("Debug - Calculated newQuantity:", newQuantity);
                                                                updateQuantity(item._id, newQuantity);
                                                            }}
                                                            disabled={updatingItems.has(item._id) || item.cart_item_quantity <= 1}
                                                            style={{ border: 'none', padding: '8px 12px' }}
                                                        />
                                                        <div className="flex-grow-1 text-center px-2" style={{ minWidth: '40px' }}>
                                                            {updatingItems.has(item._id) ? (
                                                                <Spin size="small" />
                                                            ) : (
                                                                <span style={{ fontSize: '14px', fontWeight: '500' }}>
                                                                    {item.cart_item_quantity}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <Button
                                                            type="text"
                                                            icon={<PlusOutlined />}
                                                            onClick={() => {
                                                                console.log("Debug - Plus button clicked:", {
                                                                    currentQuantity: item.cart_item_quantity,
                                                                    maxQuantity: item.book.quantity,
                                                                    itemId: item._id,
                                                                    book: item.book
                                                                });
                                                                
                                                                // Validate current values
                                                                const currentQty = Number(item.cart_item_quantity) || 0;
                                                                const maxQty = Number(item.book?.quantity) || 999; // Default to 999 if not available
                                                                
                                                                console.log("Debug - Validation values:", { currentQty, maxQty, bookQuantity: item.book?.quantity });
                                                                
                                                                if (currentQty <= 0) {
                                                                    message.error("Dữ liệu số lượng không hợp lệ");
                                                                    return;
                                                                }
                                                                
                                                                const newQuantity = Math.min(maxQty, currentQty + 1);
                                                                console.log("Debug - Calculated newQuantity:", newQuantity);
                                                                updateQuantity(item._id, newQuantity);
                                                            }}
                                                            disabled={updatingItems.has(item._id) || (item.book?.quantity && item.cart_item_quantity >= item.book.quantity)}
                                                            style={{ border: 'none', padding: '8px 12px' }}
                                                        />
                                                    </div>
                                                </div>
                                                <div className="text-center mt-1">
                                                    <Text type="secondary" className="small">
                                                        {item.book?.quantity ? `Còn ${item.book.quantity} cuốn` : 'Có sẵn'}
                                                    </Text>
                                                </div>
                                            </Col>
                                            <Col xs={24} sm={5}>
                                                <div className="text-center">
                                                    <div className="mb-2">
                                                        <Text strong className="fs-5">
                                                            {(item.cart_item_price * item.cart_item_quantity).toLocaleString()} đ
                                                        </Text>
                                                    </div>
                                                    <Popconfirm
                                                        title="Xóa sản phẩm"
                                                        description="Bạn có chắc muốn xóa sản phẩm này khỏi giỏ hàng?"
                                                        onConfirm={() => removeItem(item._id)}
                                                        okText="Có"
                                                        cancelText="Không"
                                                    >
                                                        <Button 
                                                            type="text" 
                                                            danger 
                                                            icon={<DeleteOutlined />}
                                                            size="small"
                                                        >
                                                            Xóa
                                                        </Button>
                                                    </Popconfirm>
                                                </div>
                                            </Col>
                                        </Row>
                                        <Divider />
                                    </div>
                                ))}

                                <div className="d-flex justify-content-between align-items-center">
                                    <Popconfirm
                                        title="Xóa toàn bộ giỏ hàng"
                                        description="Bạn có chắc muốn xóa toàn bộ giỏ hàng?"
                                        onConfirm={clearCart}
                                        okText="Có"
                                        cancelText="Không"
                                    >
                                        <Button type="text" danger icon={<DeleteOutlined />}>
                                            Xóa toàn bộ giỏ hàng
                                        </Button>
                                    </Popconfirm>

                                    <Button onClick={handleContinueShopping}>
                                        Tiếp tục mua sắm
                                    </Button>
                                </div>
                            </Card>
                        </Col>

                        {/* Tổng đơn hàng */}
                        <Col xs={24} lg={8}>
                            <Card title="Tổng đơn hàng" className="position-sticky" style={{ top: "100px" }}>
                                <div className="mb-3">
                                    <div className="d-flex justify-content-between mb-2">
                                        <Text>Tạm tính:</Text>
                                        <Text>{cartData.cart.cart_total_price.toLocaleString()} đ</Text>
                                    </div>
                                    <div className="d-flex justify-content-between mb-2">
                                        <Text>Phí vận chuyển:</Text>
                                        <Text>
                                            {cartData.cart.cart_total_price >= 200000 ? (
                                                <span className="text-success">Miễn phí</span>
                                            ) : (
                                                "30.000 đ"
                                            )}
                                        </Text>
                                    </div>
                                    <Divider />
                                    <div className="d-flex justify-content-between mb-3">
                                        <Text strong className="fs-5">Tổng cộng:</Text>
                                        <Text strong className="fs-5 text-danger">
                                            {cartData.cart.cart_total_price >= 200000 
                                                ? cartData.cart.cart_total_price.toLocaleString()
                                                : (cartData.cart.cart_total_price + 30000).toLocaleString()
                                            } đ
                                        </Text>
                                    </div>
                                </div>

                                {cartData.cart.cart_total_price < 200000 && (
                                    <Alert
                                        message="Miễn phí vận chuyển"
                                        description={`Mua thêm ${(200000 - cartData.cart.cart_total_price).toLocaleString()} đ để được miễn phí vận chuyển`}
                                        type="info"
                                        showIcon
                                        className="mb-3"
                                    />
                                )}

                                <Button 
                                    type="primary" 
                                    size="large" 
                                    block
                                    icon={<ShoppingOutlined />}
                                    onClick={handleCheckout}
                                    disabled={cartData.items.length === 0}
                                >
                                    Tiến hành thanh toán
                                </Button>

                                <div className="mt-3">
                                    <Text type="secondary" className="small">
                                        <ExclamationCircleOutlined className="me-1" />
                                        Bằng việc tiến hành thanh toán, bạn đồng ý với các điều khoản và điều kiện của chúng tôi.
                                    </Text>
                                </div>
                            </Card>
                        </Col>
                    </Row>
                )}
            </div>
        </>
    );
};

export default CartPage; 