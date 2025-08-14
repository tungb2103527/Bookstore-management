import React from 'react';
import '../styles/AuthStyles.css'
import { Form, Input, message } from 'antd';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { showLoading, hideLoading } from '../redux/features/alertSlice';

const Register = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    
    //form handler
    const onFinishHandler = async (values) => {
        try {
            dispatch(showLoading());
            const res = await axios.post(
                "http://localhost:8080/api/v1/user/register",
                values
            );
            dispatch(hideLoading());
            if (res.data.success) {
                message.success("Đăng ký thành công!");
                navigate("/login");
            } else {
                message.error(res.data.message);
            }
        } catch (error) {
            dispatch(hideLoading());
            console.log(error);
            message.error("Có lỗi xảy ra!");
        }
    }
    
    return (
        <div className="auth-container">
            <div className="auth-card">
                <div className="auth-header">
                    <span className="auth-logo">📝</span>
                    <h1 className="auth-title">Đăng Ký</h1>
                    <p className="auth-subtitle">Tạo tài khoản mới để trải nghiệm BookStore</p>
                </div>
                
                <Form
                    layout="vertical"
                    onFinish={onFinishHandler}
                    className="auth-form"
                    size="large"
                >
                    <Form.Item 
                        label="Họ và tên" 
                        name="name"
                        rules={[
                            { required: true, message: 'Vui lòng nhập họ và tên!' },
                            { min: 2, message: 'Tên phải có ít nhất 2 ký tự!' }
                        ]}
                    >
                        <Input 
                            type="text" 
                            placeholder="Nhập họ và tên của bạn"
                            prefix={<span style={{ marginRight: 8 }}>👤</span>}
                        />
                    </Form.Item>
                    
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
                        label="Số điện thoại" 
                        name="phone"
                        rules={[
                            { required: true, message: 'Vui lòng nhập số điện thoại!' },
                            { 
                                pattern: /^[0-9]{10,11}$/, 
                                message: 'Số điện thoại phải có 10-11 chữ số!' 
                            }
                        ]}
                    >
                        <Input 
                            type="tel" 
                            placeholder="Nhập số điện thoại của bạn"
                            prefix={<span style={{ marginRight: 8 }}>📱</span>}
                        />
                    </Form.Item>
                    
                    <Form.Item 
                        label="Mật khẩu" 
                        name="password"
                        rules={[
                            { required: true, message: 'Vui lòng nhập mật khẩu!' },
                            { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự!' }
                        ]}
                    >
                        <Input.Password 
                            placeholder="Nhập mật khẩu của bạn"
                            prefix={<span style={{ marginRight: 8 }}>🔒</span>}
                        />
                    </Form.Item>
                    
                    <button className="auth-button" type="submit">
                        Đăng Ký
                    </button>
                    
                    <div className="auth-link">
                        <span>Đã có tài khoản? </span>
                        <Link to="/login">Đăng nhập ngay</Link>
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

export default Register