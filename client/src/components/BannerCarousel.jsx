import React, { useState, useEffect } from 'react';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import axios from 'axios';
import { message } from 'antd';
import '../styles/HomePageStyles.css';

const BannerCarousel = () => {
    const [banners, setBanners] = useState([]);
    const [currentSlide, setCurrentSlide] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchBanners();
    }, []);

    useEffect(() => {
        if (banners.length > 1) {
            const interval = setInterval(() => {
                setCurrentSlide((prev) => (prev + 1) % banners.length);
            }, 5000); // Change slide every 5 seconds

            return () => clearInterval(interval);
        }
    }, [banners.length]);

    const fetchBanners = async () => {
        try {
            const response = await axios.get('http://localhost:8080/api/v1/banners/banner/active');
            console.log("banners: ",response);
            if (response.data.success) {
                setBanners(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching banners:', error);
            // Fallback to default banners if API fails
            setBanners([
                {
                    _id: '1',
                    title: 'Chào mừng đến với Nhà sách Online',
                    description: 'Khám phá hàng ngàn tựa sách hấp dẫn và tiện lợi ngay hôm nay',
                    image_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80'
                },
                {
                    _id: '2',
                    title: 'Sách mới nhất 2025',
                    description: 'Cập nhật những cuốn sách hay nhất và mới nhất trong năm',
                    image_url: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2028&q=80'
                },
                {
                    _id: '3',
                    title: 'Giảm giá đặc biệt',
                    description: 'Ưu đãi lên đến 50% cho các tựa sách bán chạy nhất',
                    image_url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1974&q=80'
                }
            ]);
        } finally {
            setLoading(false);
        }
    };

    const nextSlide = () => {
        setCurrentSlide((prev) => (prev + 1) % banners.length);
    };

    const prevSlide = () => {
        setCurrentSlide((prev) => (prev - 1 + banners.length) % banners.length);
    };

    const goToSlide = (index) => {
        setCurrentSlide(index);
    };

    if (loading) {
        return (
            <div className="banner-carousel">
                <div className="loading-spinner">
                    <div className="spinner"></div>
                </div>
            </div>
        );
    }

    if (banners.length === 0) {
        return (
            <div className="banner-carousel">
                <div className="empty-state">
                    <h4>Không có banner nào</h4>
                    <p>Hiện tại chưa có banner nào được hiển thị</p>
                </div>
            </div>
        );
    }

    return (
        <div className="banner-carousel">
            {banners.map((banner, index) => (
                <div
                    key={banner._id}
                    className={`banner-slide ${index === currentSlide ? 'active' : ''}`}
                    style={{
                        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.3)), url(${banner.image_url})`
                    }}
                >
                    <div className="banner-content">
                        <h2>{banner.title}</h2>
                        <p>{banner.description}</p>
                    </div>
                </div>
            ))}

            {banners.length > 1 && (
                <>
                    <button className="banner-nav prev" onClick={prevSlide}>
                        <LeftOutlined />
                    </button>
                    <button className="banner-nav next" onClick={nextSlide}>
                        <RightOutlined />
                    </button>

                    <div className="banner-dots">
                        {banners.map((_, index) => (
                            <div
                                key={index}
                                className={`banner-dot ${index === currentSlide ? 'active' : ''}`}
                                onClick={() => goToSlide(index)}
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
};

export default BannerCarousel;
