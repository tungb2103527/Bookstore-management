import React, { useEffect, useState } from "react";
import axios from "axios";
import { UserOutlined } from "@ant-design/icons";
import { Button, message, Dropdown } from "antd";
import { useNavigate } from 'react-router-dom';
import { useSelector } from "react-redux";
import CartIcon from "../../components/CartIcon";
import BannerCarousel from "../../components/BannerCarousel";
import "../../styles/HomePageStyles.css";

const GuestHomePage = () => {
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.user);
    const [books, setBooks] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchBooks = async () => {
            try {
                const res = await axios.get("http://localhost:8080/api/v1/admin/book");
                if (res.data.success) {
                    setBooks(res.data.data);
                }
            } catch (error) {
                message.error("Không thể tải sách.");
            } finally {
                setLoading(false);
            }
        };
        fetchBooks();
    }, []);

    const removeAccents = (str) =>
        str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

    const handleSearch = (e) => {
        setSearchTerm(removeAccents(e.target.value));
    };

    const filteredBooks = books.filter((book) =>
        removeAccents(book.name || "").includes(searchTerm)
    );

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

    const features = [
        {
            icon: "https://cdn-icons-png.flaticon.com/512/190/190411.png",
            title: "Sách chính hãng 100%",
            description: "Cam kết chất lượng sách chính hãng, đảm bảo nội dung và hình thức"
        },
        {
            icon: "https://cdn-icons-png.flaticon.com/512/1524/1524855.png",
            title: "Giao hàng toàn quốc",
            description: "Dịch vụ giao hàng nhanh chóng, an toàn đến mọi tỉnh thành"
        },
        {
            icon: "https://cdn-icons-png.flaticon.com/512/942/942833.png",
            title: "Hỗ trợ đổi trả linh hoạt",
            description: "Chính sách đổi trả 30 ngày với điều kiện sách còn nguyên vẹn"
        },
        {
            icon: "https://cdn-icons-png.flaticon.com/512/1828/1828640.png",
            title: "Tư vấn tận tâm",
            description: "Đội ngũ tư vấn chuyên nghiệp, nhiệt tình hỗ trợ 24/7"
        }
    ];

    return (
        <div className="home-container">
            {/* Header */}
            <header className="home-header">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h1>NHÀ SÁCH ONLINE</h1>
                    <nav className="home-nav">
                        <a href="/home">Trang chủ</a>
                        <a href="/products">Sản phẩm</a>
                        <CartIcon />
                        {user ? (
                            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                                <div style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
                                    <UserOutlined style={{ fontSize: 20, color: "inherit" }} />
                                    <span>{user.name}</span>
                                </div>
                            </Dropdown>
                        ) : (
                            <Button type="primary" onClick={() => navigate('/login')}>Đăng nhập</Button>
                        )}
                    </nav>
                </div>
            </header>

            {/* Banner Carousel */}
            <BannerCarousel />

            {/* Features Section */}
            <section className="features-section">
                <h2 style={{ textAlign: "center", fontSize: "2rem", fontWeight: "700", color: "#495057", marginBottom: "1rem" }}>
                    Tại sao chọn chúng tôi?
                </h2>
                <div className="features-grid">
                    {features.map((feature, index) => (
                        <div key={index} className="feature-item">
                            <div className="feature-icon">
                                <img src={feature.icon} alt={feature.title} />
                            </div>
                            <h4>{feature.title}</h4>
                            <p>{feature.description}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Products Section */}
            <section className="products-section">
                <div className="products-header">
                    <h3>Sản phẩm nổi bật</h3>
                    <Button type="primary" size="large" onClick={() => navigate('/products')}>
                        Xem tất cả sản phẩm
                    </Button>
                </div>
                
                {loading ? (
                    <div className="loading-spinner">
                        <div className="spinner"></div>
                    </div>
                ) : filteredBooks.length === 0 ? (
                    <div className="empty-state">
                        <h4>Không tìm thấy sản phẩm</h4>
                        <p>Vui lòng thử lại với từ khóa khác</p>
                    </div>
                ) : (
                    <div className="products-grid">
                        {filteredBooks.slice(0, 8).map((book) => (
                            <div key={book._id} className="product-card">
                                <div className="product-image">
                                    <img
                                        src={book.image}
                                        alt={book.name}
                                    />
                                </div>
                                <div className="product-content">
                                    <h4 className="product-title">{book.name}</h4>
                                    <p className="product-author">
                                        <span>✍️</span> {book.author}
                                    </p>
                                    <p className="product-price">
                                        <span>💰</span> {book.price.toLocaleString()} VNĐ
                                    </p>
                                    <button
                                        className="product-button"
                                        onClick={() => navigate(`/book/${book._id}`)}
                                    >
                                        Xem Chi Tiết
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Footer */}
            <footer className="home-footer">
                <p>© 2025 Nhà sách Online. All rights reserved.</p>
            </footer>
        </div>
    );
};

export default GuestHomePage;
