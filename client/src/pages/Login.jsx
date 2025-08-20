import React from 'react';
import '../styles/AuthStyles.css'
import { Form, Input, message } from 'antd';
import { useDispatch, useSelector } from 'react-redux'
import { showLoading, hideLoading } from '../redux/features/alertSlice';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { setUser } from '../redux/features/userSlice';

const Login = () => {

    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { user } = useSelector((state) => state.user);
    
    //form handler
    const onFinishHandler = async (values) => {
        try {
            dispatch(showLoading());
            const res = await axios.post(
                "http://localhost:8080/api/v1/user/login",
                values
            );
            dispatch(hideLoading());
            
            if (res.data.success) {
                localStorage.setItem("token", res.data.token);
                message.success("Đăng nhập thành công!");
                
                // Chuyển hướng dựa trên vai trò người dùng
                if (res.data.user.role === "admin") {
                    navigate("/admin/account");
                } else if (res.data.user.role === "employee") {
                    navigate("/admin/book/");
                } else {
                    navigate("/home");
                }
            } else {
                message.error(res.data.message);
            }
        } catch (error) {
            dispatch(hideLoading());
            console.log(error);
            
            // Xử lý các loại lỗi khác nhau
            if (error.response) {
                // Lỗi từ server (400, 500, etc.)
                if (error.response.data && error.response.data.message) {
                    message.error(error.response.data.message);
                } else {
                    message.error("Lỗi đăng nhập từ server!");
                }
            } else if (error.request) {
                // Lỗi kết nối
                message.error("Không thể kết nối đến server!");
            } else {
                // Lỗi khác
                message.error("Lỗi đăng nhập không xác định!");
            }
        }
    };
    
    return (
        <div className="auth-container">
            <div className="auth-card">
                <div className="auth-header">
                    <span className="auth-logo">🔐</span>
                    <h1 className="auth-title">Đăng Nhập</h1>
                    <p className="auth-subtitle">Chào mừng bạn quay trở lại BookStore</p>
                </div>
                
                <Form
                    layout="vertical"
                    onFinish={onFinishHandler}
                    className="auth-form"
                    size="large"
                >
                    <Form.Item 
                        label="Email" 
                        name="email"
                        rules={[
                            { required: true, message: 'Vui lòng nhập email!' },
                            { type: 'email', message: 'Email không hợp lệ!' }
                        ]}
                    >
                        <Input 
                            type="email" 
                            placeholder="Nhập email của bạn"
                            prefix={<span style={{ marginRight: 8 }}>📧</span>}
                        />
                    </Form.Item>
                    
                    <Form.Item 
                        label="Mật khẩu" 
                        name="password"
                        rules={[
                            { required: true, message: 'Vui lòng nhập mật khẩu!' },
                            { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự!' }
                        ]}
                        // help="Mật khẩu phải có ít nhất 6 ký tự"
                    >
                        <Input.Password 
                            placeholder="Nhập mật khẩu của bạn"
                            prefix={<span style={{ marginRight: 8 }}>🔒</span>}
                        />
                    </Form.Item>
                    
                    <button className="auth-button" type="submit">
                        Đăng Nhập
                    </button>
                    
                    <div className="auth-link">
                        <span>Chưa có tài khoản? </span>
                        <Link to="/register">Đăng ký ngay</Link>
                    </div>
                    
                    <div className="auth-divider">
                        <span>hoặc</span>
                    </div>
                    
                    <div className="auth-link">
                        <Link to="/home">Tiếp tục với tư cách khách</Link>
                    </div>
                </Form>
            </div>
        </div>
    )
}

export default Login