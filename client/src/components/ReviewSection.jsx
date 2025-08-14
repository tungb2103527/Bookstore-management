import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
    Rate, 
    Button, 
    Input, 
    Card, 
    Avatar, 
    Space, 
    Divider, 
    Progress, 
    Row, 
    Col,
    Modal,
    message,
    Pagination,
    Empty,
    Spin
} from 'antd';
import { 
    StarFilled, 
    StarOutlined, 
    EditOutlined, 
    DeleteOutlined,
    UserOutlined 
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
    createReview,
    getReviewsByBook,
    getUserReviewForBook,
    updateReview,
    deleteReview,
    clearError,
    clearSuccess,
    clearUserReview
} from '../redux/features/reviewSlice';
import '../styles/ReviewSection.css';

const { TextArea } = Input;

const ReviewSection = ({ bookId }) => {
    const dispatch = useDispatch();
    const { user } = useSelector((state) => state.user);
    const { 
        reviews, 
        userReview, 
        stats, 
        pagination, 
        loading, 
        error, 
        success 
    } = useSelector((state) => state.review);

    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingReview, setEditingReview] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        if (bookId) {
            dispatch(getReviewsByBook({ bookId, page: currentPage }));
            if (user) {
                dispatch(getUserReviewForBook(bookId));
            }
        }
    }, [dispatch, bookId, user, currentPage]);

    useEffect(() => {
        if (error) {
            message.error(error);
            dispatch(clearError());
        }
        if (success) {
            message.success('Thao tác thành công!');
            dispatch(clearSuccess());
            setIsModalVisible(false);
            setEditingReview(null);
            setRating(5);
            setComment('');
        }
    }, [error, success, dispatch]);

    const handleSubmitReview = () => {
        if (!comment.trim()) {
            message.error('Vui lòng nhập nội dung đánh giá');
            return;
        }

        if (editingReview) {
            dispatch(updateReview({
                reviewId: editingReview._id,
                rating,
                comment
            }));
        } else {
            dispatch(createReview({
                bookId,
                rating,
                comment
            }));
        }
    };

    const handleEditReview = (review) => {
        setEditingReview(review);
        setRating(review.review_rating);
        setComment(review.review_comment);
        setIsModalVisible(true);
    };

    const handleDeleteReview = (reviewId) => {
        Modal.confirm({
            title: 'Xác nhận xóa',
            content: 'Bạn có chắc chắn muốn xóa đánh giá này?',
            okText: 'Xóa',
            cancelText: 'Hủy',
            onOk: () => {
                dispatch(deleteReview(reviewId));
            }
        });
    };

    const handlePageChange = (page) => {
        setCurrentPage(page);
    };

    const renderRatingDistribution = () => {
        if (!stats?.ratingDistribution) return null;

        const total = stats.totalReviews;
        return (
            <div className="rating-distribution">
                {[5, 4, 3, 2, 1].map((star) => {
                    const count = stats.ratingDistribution[star] || 0;
                    const percentage = total > 0 ? (count / total) * 100 : 0;
                    
                    return (
                        <div key={star} className="rating-bar">
                            <span className="star-label">{star} <StarFilled /></span>
                            <Progress 
                                percent={percentage} 
                                size="small" 
                                showInfo={false}
                                strokeColor="#faad14"
                            />
                            <span className="count-label">{count}</span>
                        </div>
                    );
                })}
            </div>
        );
    };

    const renderReviewForm = () => {
        if (!user) {
            return (
                <Card className="review-form-card">
                    <div style={{ textAlign: 'center', padding: '20px' }}>
                        <p>Vui lòng <a href="/login">đăng nhập</a> để đánh giá sản phẩm</p>
                    </div>
                </Card>
            );
        }

        if (userReview) {
            return (
                <Card className="user-review-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <h4>Đánh giá của bạn</h4>
                            <Rate disabled value={userReview.review_rating} />
                            <p>{userReview.review_comment}</p>
                            <small>{dayjs(userReview.review_created_at).format('DD/MM/YYYY HH:mm')}</small>
                        </div>
                        <Space>
                            <Button 
                                type="primary" 
                                icon={<EditOutlined />}
                                onClick={() => handleEditReview(userReview)}
                            >
                                Sửa
                            </Button>
                            <Button 
                                danger 
                                icon={<DeleteOutlined />}
                                onClick={() => handleDeleteReview(userReview._id)}
                            >
                                Xóa
                            </Button>
                        </Space>
                    </div>
                </Card>
            );
        }

        return (
            <Card className="review-form-card">
                <h4>Viết đánh giá</h4>
                <div style={{ marginBottom: 16 }}>
                    <span style={{ marginRight: 8 }}>Đánh giá:</span>
                    <Rate value={rating} onChange={setRating} />
                </div>
                <TextArea
                    rows={4}
                    placeholder="Chia sẻ cảm nhận của bạn về sản phẩm..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    style={{ marginBottom: 16 }}
                />
                <Button 
                    type="primary" 
                    onClick={() => setIsModalVisible(true)}
                    disabled={!comment.trim()}
                >
                    Gửi đánh giá
                </Button>
            </Card>
        );
    };

    const renderReviews = () => {
        if (loading) {
            return (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                    <Spin size="large" />
                </div>
            );
        }

        if (!reviews || reviews.length === 0) {
            return (
                <Empty 
                    description="Chưa có đánh giá nào" 
                    style={{ margin: '40px 0' }}
                />
            );
        }

        return (
            <div className="reviews-list">
                {reviews.map((review) => (
                    <Card key={review._id} style={{ marginBottom: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
                                    <Avatar icon={<UserOutlined />} style={{ marginRight: 8 }} />
                                    <span style={{ fontWeight: 'bold' }}>
                                        {review.user?.name || 'Người dùng'}
                                    </span>
                                    <Rate 
                                        disabled 
                                        value={review.review_rating} 
                                        style={{ marginLeft: 16 }}
                                    />
                                </div>
                                <p style={{ marginBottom: 8 }}>{review.review_comment}</p>
                                <small style={{ color: '#666' }}>
                                    {dayjs(review.review_created_at).format('DD/MM/YYYY HH:mm')}
                                </small>
                            </div>
                            {user && review.user?._id === user.id && (
                                <Space>
                                    <Button 
                                        size="small" 
                                        icon={<EditOutlined />}
                                        onClick={() => handleEditReview(review)}
                                    >
                                        Sửa
                                    </Button>
                                    <Button 
                                        size="small" 
                                        danger 
                                        icon={<DeleteOutlined />}
                                        onClick={() => handleDeleteReview(review._id)}
                                    >
                                        Xóa
                                    </Button>
                                </Space>
                            )}
                        </div>
                    </Card>
                ))}
                
                {pagination.totalPages > 1 && (
                    <div style={{ textAlign: 'center', marginTop: 20 }}>
                        <Pagination
                            current={currentPage}
                            total={pagination.totalReviews}
                            pageSize={10}
                            onChange={handlePageChange}
                            showSizeChanger={false}
                        />
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="review-section">
            <h3>Đánh giá sản phẩm</h3>
            
            {/* Thống kê đánh giá */}
            {stats && (
                <Row gutter={24} style={{ marginBottom: 24 }}>
                    <Col span={8}>
                        <Card>
                            <div style={{ textAlign: 'center' }}>
                                <h2 style={{ color: '#faad14', margin: 0 }}>
                                    {stats.averageRating}
                                </h2>
                                <Rate disabled value={Math.round(stats.averageRating)} />
                                <p style={{ margin: '8px 0 0 0' }}>
                                    {stats.totalReviews} đánh giá
                                </p>
                            </div>
                        </Card>
                    </Col>
                    <Col span={16}>
                        <Card>
                            <h4>Phân bố đánh giá</h4>
                            {renderRatingDistribution()}
                        </Card>
                    </Col>
                </Row>
            )}

            {/* Form đánh giá */}
            {renderReviewForm()}

            <Divider />

            {/* Danh sách đánh giá */}
            {renderReviews()}

            {/* Modal đánh giá */}
            <Modal
                title={editingReview ? "Sửa đánh giá" : "Viết đánh giá"}
                open={isModalVisible}
                onOk={handleSubmitReview}
                onCancel={() => {
                    setIsModalVisible(false);
                    setEditingReview(null);
                    setRating(5);
                    setComment('');
                }}
                confirmLoading={loading}
                okText={editingReview ? "Cập nhật" : "Gửi"}
                cancelText="Hủy"
            >
                <div style={{ marginBottom: 16 }}>
                    <span style={{ marginRight: 8 }}>Đánh giá:</span>
                    <Rate value={rating} onChange={setRating} />
                </div>
                <TextArea
                    rows={4}
                    placeholder="Chia sẻ cảm nhận của bạn về sản phẩm..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                />
            </Modal>
        </div>
    );
};

export default ReviewSection; 