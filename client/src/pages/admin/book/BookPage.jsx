import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AiOutlineEdit, AiOutlineSearch } from "react-icons/ai";
import { MdOutlineAddBox, MdOutlineDelete } from "react-icons/md";
import axios from "axios";
import { Tabs, Pagination } from "antd";
import Layout from "../../../components/Layout";
import { useSelector } from "react-redux";

const { TabPane } = Tabs;

const BookPage = () => {
  const { user } = useSelector((state) => state.user);
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState({});
  const pageSize = 5; // Số lượng sản phẩm mỗi trang

  // Gọi API lấy sản phẩm và danh mục
  const fetchData = async () => {
    try {
      const [bookRes, categoryRes] = await Promise.all([
        axios.get("http://localhost:8080/api/v1/admin/book", {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }),
        axios.get("http://localhost:8080/api/v1/admin/book-categories", {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }),
      ]);
      if (bookRes.data.success && categoryRes.data.success) {
        setBooks(bookRes.data.data);
        setCategories(categoryRes.data.data);
      }
    } catch (error) {
      console.error("Lỗi khi tải dữ liệu:", error);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Hàm chuẩn hóa văn bản (bỏ dấu tiếng Việt)
  const convertToUnsigned = (str) =>
    str
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  // Lọc sản phẩm theo danh mục và từ khóa tìm kiếm
  const filterBooks = (categoryId) =>
    books.filter(
      (book) =>
        (categoryId === "all" || book.category._id === categoryId) &&
        convertToUnsigned(book.name).includes(convertToUnsigned(searchTerm))
    );

  // Reset trang về 1 khi đổi tab
  const handleTabChange = (key) => {
    setCurrentPage((prev) => ({ ...prev, [key]: 1 }));
  };

  // Hiển thị bảng sản phẩm
  const renderBookTable = (books, tabKey) => {
    const current = currentPage[tabKey] || 1;
    const startIndex = (current - 1) * pageSize;
    const paginatedBooks = books.slice(startIndex, startIndex + pageSize);

    return (
      <div className="table-responsive">
        <table className="table table-hover table-bordered">
          <thead className="table-primary text-center">
            <tr>
              <th>STT</th>
              <th>Tên sách</th>
              <th>Tác giả</th>
              <th>Danh mục</th>
              <th>Giá (VNĐ)</th>
              <th>Số lượng</th>
              <th>Hình ảnh</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            {paginatedBooks.map((book, index) => (
              <tr key={book._id} className="align-middle text-center">
                <td>{startIndex + index + 1}</td>
                <td className="fw-semibold">{book.name}</td>
                <td>{book.author}</td>
                <td>{book.category.name}</td>
                <td>{book.price.toLocaleString("vi-VN")} ₫</td>
                <td className="fw-bold text-primary">{book.quantity || 0}</td>
                <td>
                  <img
                    src={book.image}
                    alt={book.name}
                    style={{
                      width: "100px",
                      height: "100px",
                      objectFit: "cover",
                      borderRadius: "10px",
                      boxShadow: "0 4px 8px rgba(0,0,0,0.2)",
                    }}
                  />
                </td>
                <td>
                  <div className="d-flex justify-content-center gap-3">
                    <Link to={`/admin/book/update/${book._id}`}>
                      <AiOutlineEdit className="fs-4 text-warning" />
                    </Link>
                    <Link to={`/admin/book/delete/${book._id}`}>
                      <MdOutlineDelete className="fs-4 text-danger" />
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
            {books.length === 0 && (
              <tr>
                <td colSpan="8" className="text-center text-danger">
                  Không có sách nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Phân trang */}
        {books.length > pageSize && (
          <div className="d-flex justify-content-center mt-4">
            <Pagination
              current={current}
              pageSize={pageSize}
              total={books.length}
              onChange={(page) =>
                setCurrentPage((prev) => ({ ...prev, [tabKey]: page }))
              }
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <Layout>
      <div
        className="p-3"
        style={{
          backgroundColor: "#f0f0f0",
          minHeight: "100vh",
          borderRadius: "10px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <h1 className="text-center mb-4">📚 QUẢN LÝ SÁCH</h1>
        <p className="text-center text-muted mb-4">
          {user?.role === 'employee' ? 'Nhân viên' : 'Admin'} - Quản lý thông tin sách và danh mục
        </p>

        {/* Tìm kiếm và thêm sản phẩm */}
        <div className="d-flex flex-column align-items-center mb-4">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              maxWidth: "600px",
              width: "100%",
              borderRadius: "30px",
              backgroundColor: "#fff",
              boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
              padding: "10px 20px",
            }}
          >
            <AiOutlineSearch style={{ fontSize: "20px", color: "#555" }} />
            <input
              type="text"
              placeholder="Tìm kiếm sách..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                border: "none",
                outline: "none",
                paddingLeft: "10px",
                flex: 1,
                fontSize: "16px",
                color: "#555",
                backgroundColor: "transparent",
              }}
            />
          </div>

          <div className="align-self-end mt-3">
            <Link
              to="/admin/book/create"
              className="fs-1 text-success d-flex align-items-center"
              style={{ textDecoration: "none" }}
            >
              <MdOutlineAddBox />
              <span className="ms-2 fs-5">Thêm sách</span>
            </Link>
          </div>
        </div>

        {/* Tabs theo danh mục */}
        <Tabs defaultActiveKey="all" type="card" onChange={handleTabChange}>
          <TabPane tab="📋 Tất cả" key="all">
            {renderBookTable(filterBooks("all"), "all")}
          </TabPane>
          {categories.map((category) => (
            <TabPane tab={category.name} key={category._id}>
              {renderBookTable(filterBooks(category._id), category._id)}
            </TabPane>
          ))}
        </Tabs>
      </div>
    </Layout>
  );
};

export default BookPage;
