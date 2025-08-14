import React, { useEffect, useState } from "react";
import axios from "axios";
import { UserOutlined } from "@ant-design/icons";
import { Button, Dropdown, message } from "antd";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import CartIcon from "../../components/CartIcon";

const priceRanges = [
    { label: "Dưới 50.000đ", min: 0, max: 50000 },
    { label: "50.000đ - 100.000đ", min: 50000, max: 100000 },
    { label: "Trên 100.000đ", min: 100000, max: Infinity },
];

const removeVietnameseTones = (str) => {
    return str
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D")
        .toLowerCase();
};

const ProductPage = () => {
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.user);
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [selectedPriceRange, setSelectedPriceRange] = useState(null);
    const [searchKeyword, setSearchKeyword] = useState("");

    const getAllProduct = async () => {
        try {
            const res = await axios.get("http://localhost:8080/api/v1/user/product");
            if (res.data.success) {
                setProducts(res.data.data);
                const uniqueCategories = [
                    ...new Set(res.data.data.map((p) => p.category.name)),
                ];
                setCategories(uniqueCategories);
            }
        } catch (error) {
            console.error("Lỗi khi lấy sản phẩm:", error);
        }
    };

    useEffect(() => {
        getAllProduct();
    }, []);

    const toggleCategory = (category) => {
        setSelectedCategories((prev) =>
            prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
        );
    };

    const filterBooks = () => {
        return products.filter((book) => {
            const inCategory =
                selectedCategories.length === 0 || selectedCategories.includes(book.category.name);
            const inPrice =
                !selectedPriceRange ||
                (book.price >= selectedPriceRange.min && book.price <= selectedPriceRange.max);
            const inSearch =
                searchKeyword === "" ||
                removeVietnameseTones(book.name).includes(removeVietnameseTones(searchKeyword));
            return inCategory && inPrice && inSearch;
        });
    };

    const handleImageSearch = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append("file", file);

        try {
            // Gửi ảnh lên server nhận diện sách
            const res = await axios.post("http://localhost:8000/search-by-image", formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });
            console.log("res.data:", res.data);

            // Kiểm tra kết quả trả về từ server nhận diện ảnh
            if (res.data && res.data.book && Array.isArray(res.data.book) && res.data.book.length > 0) {
                // Lấy tên của tất cả sách được nhận diện
                const matchedBookNames = res.data.book.map(book => book.name);
                console.log("Matched book names:", matchedBookNames);

                // Tìm kiếm tất cả sách được nhận diện
                let allMatchedProducts = [];
                
                for (const bookName of matchedBookNames) {
                    try {
                        const searchRes = await axios.get(`http://localhost:8080/api/v1/user/product/search?name=${encodeURIComponent(bookName)}`);
                        console.log(`Search results for "${bookName}":`, searchRes.data);
                        
                        if (searchRes.data && searchRes.data.success && Array.isArray(searchRes.data.data)) {
                            console.log(`Tìm thấy ${searchRes.data.data.length} sách cho "${bookName}"`);
                            allMatchedProducts = [...allMatchedProducts, ...searchRes.data.data];
                        } else {
                            console.log(`Không tìm thấy sách cho "${bookName}"`);
                        }
                    } catch (error) {
                        console.error(`Lỗi khi tìm kiếm sách "${bookName}":`, error);
                    }
                }

                // Loại bỏ sách trùng lặp và giới hạn 5 kết quả
                const uniqueProducts = allMatchedProducts.filter((product, index, self) => 
                    index === self.findIndex(p => p._id === product._id)
                ).slice(0, 5);

                console.log("Tổng số sản phẩm tìm được:", allMatchedProducts.length);
                console.log("Số sản phẩm sau khi loại bỏ trùng lặp:", uniqueProducts.length);
                console.log("Sản phẩm cuối cùng:", uniqueProducts);

                if (uniqueProducts.length > 0) {
                    setProducts(uniqueProducts);
                    setSelectedCategories([]);
                    setSelectedPriceRange(null);
                    setSearchKeyword("");
                } else {
                    alert("Không tìm thấy sách tương ứng.");
                }
            } else {
                alert("Không nhận diện được sách từ ảnh.");
            }
        } catch (error) {
            console.error("Lỗi tìm kiếm ảnh:", error);
            alert("Có lỗi xảy ra khi tìm kiếm sách bằng ảnh.");
        }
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
                {/* Thanh tìm kiếm */}
                <div className="row mb-4">
                    <div className="col-12">
                        <div className="card shadow-sm border-0">
                            <div className="card-body">
                                <div className="row g-3">
                                    <div className="col-md-8">
                                        <div className="input-group">
                                            <span className="input-group-text bg-primary text-white">
                                                <i className="bi bi-search"></i>
                                            </span>
                                            <input
                                                type="text"
                                                className="form-control border-start-0"
                                                placeholder="Tìm kiếm sách theo tên..."
                                                value={searchKeyword}
                                                onChange={(e) => setSearchKeyword(e.target.value)}
                                                style={{ borderLeft: 'none' }}
                                            />
                                        </div>
                                    </div>
                                    <div className="col-md-2">
                                        <button className="btn btn-primary w-100 h-100">
                                            <i className="bi bi-search me-2"></i>Tìm kiếm
                                        </button>
                                    </div>
                                    <div className="col-md-2">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            id="imageSearchInput"
                                            onChange={handleImageSearch}
                                            style={{ display: "none" }}
                                        />
                                        <label htmlFor="imageSearchInput" className="btn btn-outline-secondary w-100 h-100">
                                            <i className="bi bi-camera me-2"></i>Ảnh
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="row">
                    {/* Bộ lọc */}
                    <div className="col-lg-3 col-md-4">
                        <div className="card shadow-sm border-0 mb-4">
                            <div className="card-header bg-primary text-white">
                                <h5 className="mb-0">
                                    <i className="bi bi-funnel me-2"></i>Bộ lọc
                                </h5>
                            </div>
                            <div className="card-body">
                                {/* Danh mục */}
                                <div className="mb-4">
                                    <h6 className="fw-bold text-primary mb-3">
                                        <i className="bi bi-tags me-2"></i>Danh mục
                                    </h6>
                                    <div className="d-flex flex-column gap-2">
                                        {categories.map((cat) => (
                                            <div className="form-check" key={cat}>
                                                <input
                                                    type="checkbox"
                                                    className="form-check-input"
                                                    id={cat}
                                                    checked={selectedCategories.includes(cat)}
                                                    onChange={() => toggleCategory(cat)}
                                                />
                                                <label className="form-check-label text-secondary" htmlFor={cat}>
                                                    {cat}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Giá */}
                                <div className="mb-3">
                                    <h6 className="fw-bold text-primary mb-3">
                                        <i className="bi bi-currency-dollar me-2"></i>Khoảng giá
                                    </h6>
                                    <div className="d-flex flex-column gap-2">
                                        {priceRanges.map((range) => (
                                            <div className="form-check" key={range.label}>
                                                <input
                                                    className="form-check-input"
                                                    type="radio"
                                                    name="price"
                                                    id={range.label}
                                                    checked={selectedPriceRange?.label === range.label}
                                                    onChange={() => setSelectedPriceRange(range)}
                                                />
                                                <label className="form-check-label text-secondary" htmlFor={range.label}>
                                                    {range.label}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Nút xóa bộ lọc */}
                                {(selectedCategories.length > 0 || selectedPriceRange) && (
                                    <button 
                                        className="btn btn-outline-danger btn-sm w-100 mt-3"
                                        onClick={() => {
                                            setSelectedCategories([]);
                                            setSelectedPriceRange(null);
                                        }}
                                    >
                                        <i className="bi bi-x-circle me-2"></i>Xóa bộ lọc
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Danh sách sản phẩm */}
                    <div className="col-lg-9 col-md-8">
                        {/* Header danh sách sản phẩm */}
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <h4 className="mb-0">
                                <i className="bi bi-book me-2 text-primary"></i>
                                Danh sách sách ({filterBooks().length} sản phẩm)
                            </h4>
                            <div className="text-muted">
                                <i className="bi bi-grid me-1"></i>
                                Hiển thị dạng lưới
                            </div>
                        </div>

                        {/* Grid sản phẩm */}
                        <div className="row g-4">
                            {filterBooks().map((book) => (
                                <div className="col-xl-3 col-lg-4 col-md-6" key={book._id}>
                                    <div 
                                        className="card h-100 shadow-sm border-0 product-card" 
                                        style={{ 
                                            cursor: "pointer",
                                            transition: "all 0.3s ease",
                                            borderRadius: "12px"
                                        }} 
                                        onClick={() => navigate(`/book/${book._id}`)}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.transform = "translateY(-5px)";
                                            e.currentTarget.style.boxShadow = "0 8px 25px rgba(0,0,0,0.15)";
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.transform = "translateY(0)";
                                            e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.1)";
                                        }}
                                    >
                                        <div className="position-relative">
                                            <img
                                                src={book.image}
                                                className="card-img-top"
                                                alt={book.name}
                                                style={{ 
                                                    height: "280px", 
                                                    objectFit: "cover",
                                                    borderTopLeftRadius: "12px",
                                                    borderTopRightRadius: "12px"
                                                }}
                                            />
                                            <div className="position-absolute top-0 end-0 m-2">
                                                <span className="badge bg-primary rounded-pill">
                                                    {book.category.name}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="card-body d-flex flex-column">
                                            <h6 className="card-title fw-bold text-dark mb-2" style={{ 
                                                fontSize: "1rem",
                                                lineHeight: "1.4",
                                                display: "-webkit-box",
                                                WebkitLineClamp: 2,
                                                WebkitBoxOrient: "vertical",
                                                overflow: "hidden"
                                            }}>
                                                {book.name}
                                            </h6>
                                            <div className="mb-3">
                                                <span className="text-muted small">
                                                    <i className="bi bi-tag me-1"></i>
                                                    {book.category.name}
                                                </span>
                                            </div>
                                            <div className="mt-auto">
                                                <div className="d-flex justify-content-between align-items-center mb-3">
                                                    <span className="fw-bold text-primary fs-5">
                                                        {book.price.toLocaleString()} ₫
                                                    </span>
                                                    <span className="text-success small">
                                                        <i className="bi bi-check-circle me-1"></i>
                                                        Còn hàng
                                                    </span>
                                                </div>
                                                <Button 
                                                    type="primary" 
                                                    size="small" 
                                                    className="w-100"
                                                    style={{ borderRadius: "8px" }}
                                                >
                                                    <i className="bi bi-eye me-2"></i>
                                                    Xem chi tiết
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {filterBooks().length === 0 && (
                                <div className="col-12">
                                    <div className="text-center py-5">
                                        <i className="bi bi-search display-1 text-muted mb-3"></i>
                                        <h5 className="text-muted mb-2">Không tìm thấy sách phù hợp</h5>
                                        <p className="text-muted">Hãy thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</p>
                                        <button 
                                            className="btn btn-outline-primary"
                                            onClick={() => {
                                                setSelectedCategories([]);
                                                setSelectedPriceRange(null);
                                                setSearchKeyword("");
                                            }}
                                        >
                                            <i className="bi bi-arrow-clockwise me-2"></i>
                                            Xóa tất cả bộ lọc
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default ProductPage;