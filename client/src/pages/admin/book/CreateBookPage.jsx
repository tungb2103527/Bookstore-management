import React, { useEffect, useState } from "react";
import Layout from "../../../components/Layout";
import { Form, Input, message, Button, Select, Upload } from "antd";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { hideLoading, showLoading } from "../../../redux/features/alertSlice";
import axios from "axios";
import TextArea from "antd/es/input/TextArea";
import { PlusOutlined } from "@ant-design/icons";
import UploadImage from "../../../components/UploadImage.jsx";

const CreateBookPage = () => {
    const [form] = Form.useForm();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [loading, setLoading] = useState(false);
    const [bookCategories, setBookCategories] = useState([]);
    const [selectedFile, setSelectedFile] = useState(null); // Lưu file tạm
    //getBookCategories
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
        }
    };

    useEffect(() => {
        getBookCategories();
    }, []);

    // Xử lý form submit
    const onFinishHandler = async (values) => {
        if (!selectedFile) {
            message.error("Vui lòng chọn ảnh!");
            return;
        }

        try {
            console.log("=== FRONTEND DEBUG ===");
            console.log("Selected file:", selectedFile);
            console.log("File type:", selectedFile.type);
            console.log("File size:", selectedFile.size);
            console.log("Form values:", values);

            // Tạo FormData để gửi dữ liệu và file
            const formData = new FormData();
            formData.append("name", values.name);
            formData.append("author", values.author);
            formData.append("publisher", values.publisher);
            formData.append("category", values.category);
            formData.append("price", values.price);
            formData.append("quantity", values.quantity);
            formData.append("description", values.description || "");
            formData.append("isbn", values.isbn || "");
            formData.append("image", selectedFile);

            // Debug: Kiểm tra FormData
            console.log("FormData entries:");
            for (let [key, value] of formData.entries()) {
                console.log(key, value);
            }

            // Gửi API tạo sản phẩm với FormData
            const res = await axios.post(
                "http://localhost:8080/api/v1/admin/book",
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                        Authorization: "Bearer " + localStorage.getItem("token"),
                    },
                }
            );

            if (res.data.success) {
                message.success("Thêm sản phẩm thành công");
                form.resetFields();
                setSelectedFile(null);
                navigate("/admin/book");
            } else {
                message.error(res.data.message);
            }
        } catch (error) {
            console.error("Lỗi khi gửi API:", error.response?.data || error.message);
            message.error("Có lỗi xảy ra, vui lòng thử lại");
        }
    };

    return (
        <Layout>
            <div className="p-4">
                <Form form={form} layout="vertical" onFinish={onFinishHandler}>
                    <h3 className="text-center mb-4">📚 Thêm sách mới</h3>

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
                                    {bookCategories.map((bookCategory) => (
                                        <Select.Option
                                            key={bookCategory._id}
                                            value={bookCategory._id}
                                        >
                                            {bookCategory.name}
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

                    <Form.Item label="Mô tả" name="description">
                        <TextArea rows={4} />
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
                            Thêm sách
                        </Button>
                    </div>
                </Form>
            </div>
        </Layout>
    );
};

export default CreateBookPage;
