import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { 
    UserOutlined, 
    ArrowLeftOutlined,
    HeartOutlined,
    StarOutlined,
    BookOutlined,
    UserOutlined as AuthorIcon,
    BankOutlined,
    NumberOutlined,
    FileTextOutlined
} from "@ant-design/icons";
import CartIcon from "./CartIcon";
import ReviewSection from "./ReviewSection";
import { Button, Spin, message, Divider, Tag, Row, Col, Card, Typography, Dropdown } from "antd";
import { useSelector } from "react-redux";
import "../styles/BookDetailStyles.css";

const { Title, Text, Paragraph } = Typography;

const BookDetail = () => {
    const [book, setBook] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.user);

    useEffect(() => {
        fetchBookDetail();
    }, [id]);

    const fetchBookDetail = async () => {
        try {
            setLoading(true);
            const response = await axios.get(`http://localhost:8080/api/v1/user/product/${id}`);
            
            if (response.data.success) {
                setBook(response.data.data);
            } else {
                setError("Không thể tải thông tin sách");
                message.error("Không thể tải thông tin sách");
            }
        } catch (error) {
            console.error("Lỗi khi lấy chi tiết sách:", error);
            setError("Có lỗi xảy ra khi tải thông tin sách");
            message.error("Có lỗi xảy ra khi tải thông tin sách");
        } finally {
            setLoading(false);
        }
    };

    const handleAddToCart = async () => {
        try {
            const token = localStorage.getItem("token");
            if (!token) {
                message.warning("Vui lòng đăng nhập để thêm vào giỏ hàng!");
                navigate('/login');
                return;
            }

            const response = await axios.post(
                "http://localhost:8080/api/v1/cart/add-to-cart",
                {
                    userId: localStorage.getItem("userId"), // Cần lưu userId khi login
                    bookId: book._id,
                    quantity: 1
                },
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                message.success("Đã thêm vào giỏ hàng!");
            }
        } catch (error) {
            console.error("Lỗi khi thêm vào giỏ hàng:", error);
            if (error.response?.data?.message) {
                message.error(error.response.data.message);
            } else {
                message.error("Không thể thêm vào giỏ hàng");
            }
        }
    };

    const handleBuyNow = async () => {
        try {
            const token = localStorage.getItem("token");
            if (!token) {
                message.warning("Vui lòng đăng nhập để mua hàng!");
                navigate('/login');
                return;
            }

            // Kiểm tra tồn kho trước khi mua ngay
            try {
                const response = await axios.post(
                    "http://localhost:8080/api/v1/user/check-inventory",
                    { bookIds: [book._id] },
                    {
                        headers: { Authorization: `Bearer ${token}` }
                    }
                );

                if (response.data.success) {
                    const bookInventory = response.data.data[0];
                    if (bookInventory && bookInventory.quantity < 1) {
                        message.error(`Sách "${book.book_name}" đã hết hàng trong kho!`);
                        return;
                    }

                    // Nếu đủ hàng, chuyển đến trang đặt hàng
                    navigate("/user/order", {
                        state: {
                            cartItems: [{
                                _id: book._id,
                                name: book.book_name,
                                price: book.book_price,
                                quantity: 1,
                                image: book.book_image
                            }]
                        }
                    });
                }
            } catch (error) {
                console.error("Lỗi khi kiểm tra tồn kho:", error);
                message.error("Không thể kiểm tra tồn kho. Vui lòng thử lại!");
            }
        } catch (error) {
            console.error("Lỗi khi mua ngay:", error);
            message.error("Có lỗi xảy ra!");
        }
    };

    const handleBack = () => {
        navigate(-1);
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

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "60vh" }}>
                <Spin size="large" />
            </div>
        );
    }

    if (error || !book) {
        return (
            <div className="container mt-4">
                <div className="text-center">
                    <h3>Không tìm thấy thông tin sách</h3>
                    <Button type="primary" onClick={handleBack}>
                        <ArrowLeftOutlined /> Quay lại
                    </Button>
                </div>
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
                        onClick={handleBack}
                        className="p-0"
                    >
                        Quay lại
                    </Button>
                </div>

                <Row gutter={[24, 24]}>
                    {/* Hình ảnh sách */}
                    <Col xs={24} md={8}>
                        <Card className="h-100">
                            <div className="text-center">
                                <img
                                    src={book.image}
                                    alt={book.name}
                                    className="img-fluid rounded shadow"
                                    style={{ 
                                        maxHeight: "400px", 
                                        objectFit: "cover",
                                        width: "100%"
                                    }}
                                />
                            </div>
                        </Card>
                    </Col>

                    {/* Thông tin chi tiết */}
                    <Col xs={24} md={16}>
                        <Card className="h-100">
                            <div className="mb-3">
                                <Title level={2} className="mb-2">{book.name}</Title>
                                
                                {book.category && (
                                    <Tag color="blue" className="mb-2">
                                        <BookOutlined /> {book.category.name}
                                    </Tag>
                                )}
                            </div>

                            <Divider />

                            {/* Giá */}
                            <div className="mb-4">
                                <Title level={3} className="text-danger mb-0">
                                    {book.price?.toLocaleString()} đ
                                </Title>
                                <Text type="secondary">Giá đã bao gồm VAT</Text>
                            </div>

                            {/* Thông tin cơ bản */}
                            <div className="mb-4">
                                <Row gutter={[16, 16]}>
                                    {book.author && (
                                        <Col xs={24} sm={12}>
                                            <div className="d-flex align-items-center mb-2">
                                                <AuthorIcon className="me-2 text-primary" />
                                                <Text strong>Tác giả:</Text>
                                            </div>
                                            <Text>{book.author}</Text>
                                        </Col>
                                    )}
                                    
                                    {book.publisher && (
                                        <Col xs={24} sm={12}>
                                            <div className="d-flex align-items-center mb-2">
                                                <BankOutlined className="me-2 text-primary" />
                                                <Text strong>Nhà xuất bản:</Text>
                                            </div>
                                            <Text>{book.publisher}</Text>
                                        </Col>
                                    )}
                                    
                                    {book.quantity && (
                                        <Col xs={24} sm={12}>
                                            <div className="d-flex align-items-center mb-2">
                                                <NumberOutlined className="me-2 text-primary" />
                                                <Text strong>Số lượng:</Text>
                                            </div>
                                            <Text>{book.quantity}</Text>
                                        </Col>
                                    )}
                                </Row>
                            </div>

                            {/* Mô tả */}
                            {book.description && (
                                <div className="mb-4">
                                    <div className="d-flex align-items-center mb-2">
                                        <FileTextOutlined className="me-2 text-primary" />
                                        <Text strong>Mô tả:</Text>
                                    </div>
                                    <Paragraph className="text-muted">
                                        {book.description}
                                    </Paragraph>
                                </div>
                            )}

                            {/* Đánh giá */}
                            <div className="mb-4">
                                <div className="d-flex align-items-center mb-2">
                                    <StarOutlined className="me-2 text-warning" />
                                    <Text strong>Đánh giá:</Text>
                                    <div className="ms-2">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <StarOutlined 
                                                key={star} 
                                                className="text-warning me-1"
                                            />
                                        ))}
                                    </div>
                                    <Text className="ms-2">(4.5/5)</Text>
                                </div>
                                <Text type="secondary">Dựa trên 128 đánh giá</Text>
                            </div>

                            <Divider />

                            {/* Nút hành động */}
                            <div className="d-flex gap-3 flex-wrap">
                                <Button 
                                    type="primary" 
                                    size="large"
                                    onClick={handleAddToCart}
                                    style={{ minWidth: "140px" }}
                                >
                                    Thêm vào giỏ
                                </Button>
                                
                                <Button 
                                    type="default" 
                                    size="large"
                                    onClick={handleBuyNow}
                                    style={{ minWidth: "140px" }}
                                >
                                    Mua ngay
                                </Button>
                                
                                <Button 
                                    type="text" 
                                    size="large"
                                    icon={<HeartOutlined />}
                                    style={{ minWidth: "50px" }}
                                />
                            </div>
                        </Card>
                    </Col>
                </Row>

                {/* Thông tin bổ sung */}
                <Row gutter={[24, 24]} className="mt-4">
                    <Col xs={24} md={12}>
                        <Card title="Thông tin chi tiết" className="h-100">
                            <div className="row">
                                <div className="col-6">
                                    <Text strong>Mã sách:</Text>
                                </div>
                                <div className="col-6">
                                    <Text>{book._id}</Text>
                                </div>
                            </div>
                            <div className="row mt-2">
                                <div className="col-6">
                                    <Text strong>Ngày tạo:</Text>
                                </div>
                                <div className="col-6">
                                    <Text>{new Date(book.createdAt).toLocaleDateString('vi-VN')}</Text>
                                </div>
                            </div>
                            <div className="row mt-2">
                                <div className="col-6">
                                    <Text strong>Cập nhật:</Text>
                                </div>
                                <div className="col-6">
                                    <Text>{new Date(book.updatedAt).toLocaleDateString('vi-VN')}</Text>
                                </div>
                            </div>
                        </Card>
                    </Col>
                    
                    <Col xs={24} md={12}>
                        <Card title="Chính sách" className="h-100">
                            <ul className="list-unstyled">
                                <li className="mb-2">
                                    <Text>✓ Miễn phí vận chuyển cho đơn hàng từ 200.000đ</Text>
                                </li>
                                <li className="mb-2">
                                    <Text>✓ Đổi trả trong vòng 30 ngày</Text>
                                </li>
                                <li className="mb-2">
                                    <Text>✓ Bảo hành chất lượng sách</Text>
                                </li>
                                <li className="mb-2">
                                    <Text>✓ Hỗ trợ thanh toán nhiều phương thức</Text>
                                </li>
                            </ul>
                        </Card>
                    </Col>
                </Row>

                {/* Phần đánh giá sản phẩm */}
                <Row gutter={[24, 24]} className="mt-4">
                    <Col xs={24}>
                        <ReviewSection bookId={id} />
                    </Col>
                </Row>
            </div>
        </>
    );
};

export default BookDetail;
