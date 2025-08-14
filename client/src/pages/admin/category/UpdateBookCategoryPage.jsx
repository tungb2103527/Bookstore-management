import React, { useEffect, useState } from "react";
import Layout from "../../../components/Layout";
import { Form, Input, message } from "antd";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { hideLoading, showLoading } from "../../../redux/features/alertSlice";
import axios from "axios";

const UpdateBookCategoryPage = () => {
    const { id } = useParams();
    const [form] = Form.useForm();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [name, setName] = useState("");

    // Cập nhật danh mục sách
    const handleUpdateBookCategory = async () => {
        try {
            dispatch(showLoading());
            const res = await axios.put(
                `http://localhost:8080/api/v1/admin/book-categories/${id}`,
                { name }, // Gửi dữ liệu từ state
                {
                    headers: {
                        Authorization: "Bearer " + localStorage.getItem("token"),
                    },
                }
            );
            dispatch(hideLoading());
            if (res.data.success) {
                message.success("Cập nhật danh mục thành công!");
                navigate("/admin/book-category");
            } else {
                message.error(res.data.message);
            }
        } catch (error) {
            dispatch(hideLoading());
            message.error("Có lỗi xảy ra. Vui lòng thử lại!");
        }
    };

    // Lấy thông tin danh mục sách theo ID
    const getBookCategoryById = async () => {
        try {
            const res = await axios.get(
                `http://localhost:8080/api/v1/admin/book-categories/${id}`,
                {
                    headers: {
                        Authorization: "Bearer " + localStorage.getItem("token"),
                    },
                }
            );
            if (res.data.success) {
                setName(res.data.data.name); // Cập nhật state với tên danh mục
            }
        } catch (error) {
            message.error("Có lỗi xảy ra. Vui lòng thử lại!");
        }
    };

    useEffect(() => {
        getBookCategoryById();
    }, []);

    useEffect(() => {
        if (name) {
            form.setFieldsValue({
                name: name, // Đặt giá trị form
            });
        }
    }, [name, form]); // Gọi lại khi name thay đổi

    const handleNameChange = (e) => {
        setName(e.target.value); // Cập nhật state khi người dùng thay đổi input
    };

    return (
        <Layout>
            <div className="p-4">
                <Form
                    layout="vertical"
                    onFinish={handleUpdateBookCategory}
                    form={form}
                >
                    <h3 className="text-center">CẬP NHẬT DANH MỤC SÁCH</h3>
                    <Form.Item
                        label="Tên danh mục"
                        name="name"
                        rules={[
                            { required: true, message: "Vui lòng nhập tên loại sách" },
                        ]}
                    >
                        <Input value={name} onChange={handleNameChange} />
                    </Form.Item>
                    <button className="btn btn-primary">Cập nhật</button>
                </Form>
            </div>
        </Layout>
    );
};

export default UpdateBookCategoryPage;
