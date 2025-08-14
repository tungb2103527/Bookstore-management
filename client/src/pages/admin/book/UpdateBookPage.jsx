import React, { useEffect, useState } from "react";
import Layout from "../../../components/Layout";
import { Form, Input, message, Button, Select, Spin } from "antd";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { hideLoading, showLoading } from "../../../redux/features/alertSlice";
import axios from "axios";
import TextArea from "antd/es/input/TextArea";
import UploadImage from "../../../components/UploadImage.jsx";

const UpdateBookPage = () => {
    const [form] = Form.useForm();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { id } = useParams();
    const [loading, setLoading] = useState(false);
    const [bookCategories, setBookCategories] = useState([]);
    const [selectedFile, setSelectedFile] = useState(null);
    const [bookData, setBookData] = useState(null);
    const [initialLoading, setInitialLoading] = useState(true);

    // Lấy danh sách danh mục
    const getBookCategories = async () => {
        try {
            const res = await axios.get(
                "http://localhost:8080/api/v1/admin/book-categories",
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                }
            );
            if (res.data.success) {
                setBookCategories(res.data.data);
            }
        } catch (error) {
            console.log(error);
            message.error("Không thể tải danh mục sách");
        }
    };

    // Lấy thông tin sách cần cập nhật
    const getBookData = async () => {
        try {
            const res = await axios.get(
                `http://localhost:8080/api/v1/admin/book/${id}`,
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                }
            );
            if (res.data.success) {
                const book = res.data.data;
                setBookData(book);
                
                // Cập nhật form với dữ liệu hiện tại
                form.setFieldsValue({
                    name: book.name,
                    author: book.author,
                    publisher: book.publisher,
                    price: book.price,
                    quantity: book.quantity,
                    description: book.description,
                    isbn: book.isbn,
                    category: book.category._id,
                    image: book.image
                });
            } else {
                message.error("Không tìm thấy sách");
                navigate("/admin/book");
            }
        } catch (error) {
            console.error("Lỗi khi lấy thông tin sách:", error);
            message.error("Không thể tải thông tin sách");
            navigate("/admin/book");
        } finally {
            setInitialLoading(false);
        }
    };

    useEffect(() => {
        getBookCategories();
        getBookData();
    }, [id]);

    // Xử lý form submit
    const onFinishHandler = async (values) => {
        try {
            setLoading(true);
            dispatch(showLoading());

            let imageUrl = values.image;

            // Nếu có file mới được chọn, upload lên server
            if (selectedFile) {
                const formData = new FormData();
                formData.append("file", selectedFile);

                const uploadRes = await axios.post(
                    "http://localhost:8080/api/v1/upload",
                    formData,
                    {
                        headers: {
                            "Content-Type": "multipart/form-data",
                            Authorization: `Bearer ${localStorage.getItem("token")}`,
                        },
                    }
                );

                if (!uploadRes.data.success) {
                    message.error("Tải ảnh lên thất bại!");
                    return;
                }

                imageUrl = uploadRes.data.url;
            }

            // Gửi API cập nhật sản phẩm
            const res = await axios.put(
                `http://localhost:8080/api/v1/admin/book/${id}`,
                {
                    ...values,
                    image: imageUrl,
                },
                {
                    headers: {
                        Authorization: "Bearer " + localStorage.getItem("token"),
                    },
                }
            );

            if (res.data.success) {
                message.success("Cập nhật sản phẩm thành công");
                navigate("/admin/book");
            } else {
                message.error(res.data.message);
            }
        } catch (error) {
            console.error("Lỗi khi cập nhật sản phẩm:", error.response?.data || error.message);
            message.error("Có lỗi xảy ra, vui lòng thử lại");
        } finally {
            setLoading(false);
            dispatch(hideLoading());
        }
    };

    if (initialLoading) {
        return (
            <Layout>
                <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "60vh" }}>
                    <Spin size="large" />
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="p-4">
                <Form form={form} layout="vertical" onFinish={onFinishHandler}>
                    <h3 className="text-center mb-4">📝 Cập nhật thông tin sách</h3>

                    <div className="row">
                        <div className="col-md-6">
                            <Form.Item
                                label="Tên sách"
                                name="name"
                                rules={[{ required: true, message: "Vui lòng nhập tên sách" }]}
                            >
                                <Input placeholder="Nhập tên sách" />
                            </Form.Item>
                        </div>
                        <div className="col-md-6">
                            <Form.Item
                                label="Tác giả"
                                name="author"
                                rules={[{ required: true, message: "Vui lòng nhập tác giả" }]}
                            >
                                <Input placeholder="Nhập tên tác giả" />
                            </Form.Item>
                        </div>
                    </div>

                    <div className="row">
                        <div className="col-md-6">
                            <Form.Item
                                label="Nhà xuất bản"
                                name="publisher"
                                rules={[{ required: true, message: "Vui lòng nhập nhà xuất bản" }]}
                            >
                                <Input placeholder="Nhập tên nhà xuất bản" />
                            </Form.Item>
                        </div>
                        <div className="col-md-6">
                            <Form.Item
                                label="ISBN"
                                name="isbn"
                            >
                                <Input placeholder="Nhập mã ISBN (không bắt buộc)" />
                            </Form.Item>
                        </div>
                    </div>

                    <div className="row">
                        <div className="col-md-4">
                            <Form.Item
                                label="Danh mục"
                                name="category"
                                rules={[{ required: true, message: "Vui lòng chọn danh mục" }]}
                            >
                                <Select placeholder="Chọn danh mục">
                                    {bookCategories.map((category) => (
                                        <Select.Option
                                            key={category._id}
                                            value={category._id}
                                        >
                                            {category.name}
                                        </Select.Option>
                                    ))}
                                </Select>
                            </Form.Item>
                        </div>
                        <div className="col-md-4">
                            <Form.Item
                                label="Giá (VNĐ)"
                                name="price"
                                rules={[
                                    { required: true, message: "Vui lòng nhập giá sách" },
                                    { pattern: /^[0-9]+$/, message: "Giá phải là số nguyên dương" },
                                ]}
                            >
                                <Input placeholder="Nhập giá sách" />
                            </Form.Item>
                        </div>
                        <div className="col-md-4">
                            <Form.Item
                                label="Số lượng"
                                name="quantity"
                                rules={[
                                    { required: true, message: "Vui lòng nhập số lượng" },
                                    { pattern: /^[0-9]+$/, message: "Số lượng phải là số nguyên dương" },
                                    { min: 0, message: "Số lượng không được âm" }
                                ]}
                            >
                                <Input placeholder="Nhập số lượng" />
                            </Form.Item>
                        </div>
                    </div>

                    <Form.Item
                        label="Mô tả"
                        name="description"
                    >
                        <TextArea rows={4} placeholder="Nhập mô tả sách" />
                    </Form.Item>

                    <Form.Item
                        label="Hình ảnh"
                        name="image"
                        rules={[{ required: true, message: "Vui lòng tải ảnh lên" }]}
                    >
                        <UploadImage
                            onFileSelect={(file) => {
                                setSelectedFile(file);
                                form.setFieldsValue({ image: file.name });
                            }}
                            initImage={bookData?.image}
                        />
                    </Form.Item>

                    <div className="d-flex justify-content-center gap-3">
                        <Button
                            type="default"
                            onClick={() => navigate("/admin/book")}
                            size="large"
                        >
                            Hủy bỏ
                        </Button>
                        <Button
                            type="primary"
                            htmlType="submit"
                            loading={loading}
                            disabled={loading}
                            size="large"
                        >
                            Cập nhật sách
                        </Button>
                    </div>
                </Form>
            </div>
        </Layout>
    );
};

export default UpdateBookPage; 