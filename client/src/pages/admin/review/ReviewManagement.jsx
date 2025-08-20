import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    Table,
    Card,
    Row,
    Col,
    Statistic,
    Progress,
    Button,
    Input,
    Select,
    Space,
    Modal,
    message,
    Tag,
    Avatar,
    Rate,
    DatePicker,
    Tooltip,
    Popconfirm
} from 'antd';
import {
    StarFilled,
    DeleteOutlined,
    SearchOutlined,
    FilterOutlined,
    ReloadOutlined,
    EyeOutlined,
    BarChartOutlined,
    UserOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
    getAllReviews,
    getReviewStats,
    deleteReview,
    clearError,
    clearSuccess
} from '../../../redux/features/reviewSlice';
import Layout from "../../../components/Layout";

const { Search } = Input;
const { Option } = Select;
const { RangePicker } = DatePicker;

const ReviewManagement = () => {
    const dispatch = useDispatch();
    const { user } = useSelector((state) => state.user);
    const { reviews, stats, pagination, loading, error, success } = useSelector((state) => state.review);

    const [filters, setFilters] = useState({
        bookId: '',
        userId: '',
        rating: '',
        sortBy: 'review_created_at',
        sortOrder: 'desc',
        searchTerm: '' // Thêm searchTerm vào filters
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [selectedReview, setSelectedReview] = useState(null);
    const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);
    const searchTimeoutRef = useRef(null);

    useEffect(() => {
        loadData();
    }, [currentPage, pageSize, filters]);

    useEffect(() => {
        if (error) {
            message.error(error);
            dispatch(clearError());
        }
        if (success) {
            message.success('Thao tác thành công!');
            dispatch(clearSuccess());
        }
    }, [error, success, dispatch]);

    const loadData = useCallback(() => {
        dispatch(getAllReviews({ 
            page: currentPage, 
            limit: pageSize, 
            filters 
        }));
        dispatch(getReviewStats());
    }, [dispatch, currentPage, pageSize, filters]);

    const handleFilterChange = useCallback((key, value) => {
        setFilters(prev => {
            const newFilters = { ...prev, [key]: value };
            
            // Reset searchTerm khi thay đổi rating filter, nhưng giữ nguyên khi thay đổi sort filter
            if (key === 'rating') {
                newFilters.searchTerm = '';
            }
            
            return newFilters;
        });
        setCurrentPage(1);
    }, []);

    const handleSearch = useCallback((value) => {
        // Clear timeout nếu có để tìm kiếm ngay lập tức
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }
        
        // Tìm kiếm theo tên sách ngay lập tức
        handleFilterChange('searchTerm', value);
    }, [handleFilterChange]);

    const handleSearchInputChange = useCallback((e) => {
        const value = e.target.value;
        
        // Clear timeout cũ nếu có
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }
        
        // Cập nhật searchTerm ngay lập tức để hiển thị
        setFilters(prev => ({ ...prev, searchTerm: value }));
        
        // Đặt timeout để gọi API sau 500ms
        searchTimeoutRef.current = setTimeout(() => {
            handleFilterChange('searchTerm', value);
        }, 500);
    }, [handleFilterChange]);

    const handleDeleteReview = (reviewId) => {
        dispatch(deleteReview(reviewId));
    };

    const handleViewDetail = (review) => {
        setSelectedReview(review);
        setIsDetailModalVisible(true);
    };

    const handleRefresh = useCallback(() => {
        // Clear timeout nếu có
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }
        
        setFilters({
            bookId: '',
            userId: '',
            rating: '',
            sortBy: 'review_created_at',
            sortOrder: 'desc',
            searchTerm: '' // Reset searchTerm
        });
        setCurrentPage(1);
        loadData();
    }, [loadData]);

    // Cleanup timeout khi component unmount
    useEffect(() => {
        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, []);

    const columns = [
        {
            title: 'Người đánh giá',
            dataIndex: 'user',
            key: 'user',
            render: (user) => (
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <Avatar icon={<UserOutlined />} style={{ marginRight: 8 }} />
                    <div>
                        <div style={{ fontWeight: 'bold' }}>{user?.name || 'N/A'}</div>
                        <div style={{ fontSize: '12px', color: '#666' }}>{user?.email || 'N/A'}</div>
                    </div>
                </div>
            ),
            width: 200
        },
        {
            title: 'Sách',
            dataIndex: 'book',
            key: 'book',
            render: (book) => (
                <div>
                    <div style={{ fontWeight: 'bold' }}>{book?.name || 'N/A'}</div>
                    <div style={{ fontSize: '12px', color: '#666' }}>{book?.author || 'N/A'}</div>
                </div>
            ),
            width: 200
        },
        {
            title: 'Đánh giá',
            dataIndex: 'review_rating',
            key: 'review_rating',
            render: (rating) => (
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <Rate disabled value={rating} style={{ fontSize: '14px' }} />
                    <span style={{ marginLeft: 8, fontWeight: 'bold' }}>{rating}/5</span>
                </div>
            ),
            width: 120
        },
        {
            title: 'Nội dung',
            dataIndex: 'review_comment',
            key: 'review_comment',
            render: (comment) => (
                <Tooltip title={comment}>
                    <div style={{ 
                        maxWidth: 300, 
                        overflow: 'hidden', 
                        textOverflow: 'ellipsis', 
                        whiteSpace: 'nowrap' 
                    }}>
                        {comment}
                    </div>
                </Tooltip>
            ),
            width: 300
        },
        {
            title: 'Ngày đánh giá',
            dataIndex: 'review_created_at',
            key: 'review_created_at',
            render: (date) => dayjs(date).format('DD/MM/YYYY HH:mm'),
            width: 150
        },
        {
            title: 'Thao tác',
            key: 'actions',
            render: (_, record) => (
                <Space>
                    <Tooltip title="Xem chi tiết">
                        <Button 
                            type="text" 
                            icon={<EyeOutlined />} 
                            onClick={() => handleViewDetail(record)}
                        />
                    </Tooltip>
                    <Popconfirm
                        title="Xác nhận xóa"
                        description="Bạn có chắc chắn muốn xóa đánh giá này?"
                        onConfirm={() => handleDeleteReview(record._id)}
                        okText="Xóa"
                        cancelText="Hủy"
                    >
                        <Tooltip title="Xóa đánh giá">
                            <Button 
                                type="text" 
                                danger 
                                icon={<DeleteOutlined />}
                            />
                        </Tooltip>
                    </Popconfirm>
                </Space>
            ),
            width: 100
        }
    ];

    const renderStats = () => {
        if (!stats) return null;

        return (
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                <Col xs={24} sm={12} md={6}>
                    <Card>
                        <Statistic
                            title="Tổng số đánh giá"
                            value={stats.totalReviews}
                            prefix={<BarChartOutlined />}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} md={6}>
                    <Card>
                        <Statistic
                            title="Đánh giá trung bình"
                            value={stats.averageRating}
                            precision={1}
                            prefix={<StarFilled style={{ color: '#faad14' }} />}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} md={6}>
                    <Card>
                        <Statistic
                            title="Đánh giá 5 sao"
                            value={stats.ratingDistribution?.[5] || 0}
                            prefix={<StarFilled style={{ color: '#faad14' }} />}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} md={6}>
                    <Card>
                        <Statistic
                            title="Đánh giá 1 sao"
                            value={stats.ratingDistribution?.[1] || 0}
                            prefix={<StarFilled style={{ color: '#faad14' }} />}
                        />
                    </Card>
                </Col>
            </Row>
        );
    };

    const renderRatingDistribution = () => {
        if (!stats?.ratingDistribution) return null;

        return (
            <Card title="Phân bố đánh giá" style={{ marginBottom: 24 }}>
                <Row gutter={[16, 16]}>
                    {[5, 4, 3, 2, 1].map((star) => {
                        const count = stats.ratingDistribution[star] || 0;
                        const total = stats.totalReviews;
                        const percentage = total > 0 ? (count / total) * 100 : 0;

                        return (
                            <Col xs={24} sm={12} md={8} lg={4} key={star}>
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ marginBottom: 8 }}>
                                        <Rate disabled value={star} style={{ fontSize: '12px' }} />
                                    </div>
                                    <Progress 
                                        type="circle" 
                                        percent={percentage} 
                                        size={60}
                                        format={() => count}
                                        strokeColor="#faad14"
                                    />
                                    <div style={{ marginTop: 8, fontSize: '12px' }}>
                                        {percentage.toFixed(1)}%
                                    </div>
                                </div>
                            </Col>
                        );
                    })}
                </Row>
            </Card>
        );
    };

    const renderTopBooks = () => {
        if (!stats?.topReviewedBooks) return null;

        return (
            <Card title="Top sách được đánh giá nhiều nhất" style={{ marginBottom: 24 }}>
                <Row gutter={[16, 16]}>
                    {stats.topReviewedBooks.slice(0, 6).map((book, index) => (
                        <Col xs={24} sm={12} md={8} key={index}>
                            <Card size="small">
                                <div style={{ display: 'flex', alignItems: 'center' }}>
                                    <div style={{ 
                                        width: 40, 
                                        height: 40, 
                                        backgroundColor: '#f0f0f0', 
                                        borderRadius: '50%',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        marginRight: 12,
                                        fontWeight: 'bold',
                                        color: '#666'
                                    }}>
                                        #{index + 1}
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: 'bold', fontSize: '14px' }}>
                                            {book.bookName}
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#666' }}>
                                            {book.author}
                                        </div>
                                        <div style={{ fontSize: '12px' }}>
                                            <Rate disabled value={Math.round(book.averageRating)} style={{ fontSize: '10px' }} />
                                            <span style={{ marginLeft: 4 }}>
                                                {book.averageRating} ({book.reviewCount} đánh giá)
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        </Col>
                    ))}
                </Row>
            </Card>
        );
    };

    return (
        <Layout>
        <div style={{ padding: '24px' }}>
            <div style={{ marginBottom: 24 }}>
                <h2>Quản lý đánh giá sản phẩm</h2>
                <p style={{ color: '#666', margin: 0 }}>
                    {user?.role === 'employee' ? 'Nhân viên' : 'Admin'} - Quản lý và theo dõi đánh giá của khách hàng
                </p>
            </div>

            {/* Thống kê */}
            {renderStats()}
            {renderRatingDistribution()}
            {renderTopBooks()}

            {/* Bộ lọc */}
            <Card style={{ marginBottom: 24 }}>
                <Row gutter={[16, 16]} align="middle">
                    <Col xs={24} sm={12} md={6}>
                        <Search
                            placeholder="Tìm kiếm theo tên sách..."
                            onSearch={handleSearch}
                            prefix={<SearchOutlined />}
                            value={filters.searchTerm}
                            onChange={handleSearchInputChange}
                            allowClear
                            onClear={() => {
                                // Clear timeout nếu có
                                if (searchTimeoutRef.current) {
                                    clearTimeout(searchTimeoutRef.current);
                                }
                                // Reset searchTerm ngay lập tức
                                handleFilterChange('searchTerm', '');
                            }}
                        />
                    </Col>
                    <Col xs={24} sm={12} md={4}>
                        <Select
                            placeholder="Đánh giá"
                            style={{ width: '100%' }}
                            value={filters.rating}
                            onChange={(value) => {
                                if (value !== undefined && value !== '') {
                                    // Reset searchTerm khi chọn rating filter
                                    setFilters(prev => ({
                                        ...prev,
                                        rating: value,
                                        searchTerm: ''
                                    }));
                                } else {
                                    // Giữ nguyên searchTerm khi clear rating filter
                                    setFilters(prev => ({
                                        ...prev,
                                        rating: ''
                                    }));
                                }
                                setCurrentPage(1);
                            }}
                            allowClear
                        >
                            <Option value={5}>5 sao</Option>
                            <Option value={4}>4 sao</Option>
                            <Option value={3}>3 sao</Option>
                            <Option value={2}>2 sao</Option>
                            <Option value={1}>1 sao</Option>
                        </Select>
                    </Col>
                    <Col xs={24} sm={12} md={4}>
                        <Select
                            placeholder="Sắp xếp"
                            style={{ width: '100%' }}
                            value={`${filters.sortBy}-${filters.sortOrder}`}
                            onChange={(value) => {
                                const [sortBy, sortOrder] = value.split('-');
                                // Cập nhật sort filter mà không reset searchTerm
                                setFilters(prev => ({
                                    ...prev,
                                    sortBy,
                                    sortOrder
                                }));
                                setCurrentPage(1);
                            }}
                        >
                            <Option value="review_created_at-desc">Mới nhất</Option>
                            <Option value="review_created_at-asc">Cũ nhất</Option>
                            <Option value="review_rating-desc">Đánh giá cao nhất</Option>
                            <Option value="review_rating-asc">Đánh giá thấp nhất</Option>
                        </Select>
                    </Col>
                    <Col xs={24} sm={12} md={4}>
                        <Button 
                            icon={<ReloadOutlined />} 
                            onClick={handleRefresh}
                            style={{ width: '100%' }}
                        >
                            Làm mới
                        </Button>
                    </Col>
                </Row>
            </Card>

            {/* Bảng đánh giá */}
            <Card>
                <Table
                    columns={columns}
                    dataSource={reviews}
                    rowKey="_id"
                    loading={loading}
                    pagination={{
                        current: currentPage,
                        pageSize: pageSize,
                        total: pagination.totalReviews,
                        showSizeChanger: true,
                        showQuickJumper: true,
                        showTotal: (total, range) => 
                            `${range[0]}-${range[1]} của ${total} đánh giá`,
                        onChange: (page, size) => {
                            setCurrentPage(page);
                            setPageSize(size);
                        }
                    }}
                    scroll={{ x: 1200 }}
                />
            </Card>

            {/* Modal chi tiết đánh giá */}
            <Modal
                title="Chi tiết đánh giá"
                open={isDetailModalVisible}
                onCancel={() => setIsDetailModalVisible(false)}
                footer={[
                    <Button key="close" onClick={() => setIsDetailModalVisible(false)}>
                        Đóng
                    </Button>
                ]}
                width={600}
            >
                {selectedReview && (
                    <div>
                        <Row gutter={[16, 16]}>
                            <Col span={24}>
                                <h4>Thông tin người đánh giá</h4>
                                <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16 }}>
                                    <Avatar icon={<UserOutlined />} size={64} style={{ marginRight: 16 }} />
                                    <div>
                                        <div style={{ fontWeight: 'bold', fontSize: '16px' }}>
                                            {selectedReview.user?.name || 'N/A'}
                                        </div>
                                        <div style={{ color: '#666' }}>
                                            {selectedReview.user?.email || 'N/A'}
                                        </div>
                                    </div>
                                </div>
                            </Col>
                            <Col span={24}>
                                <h4>Thông tin sách</h4>
                                <div style={{ marginBottom: 16 }}>
                                    <div style={{ fontWeight: 'bold' }}>
                                        {selectedReview.book?.name || 'N/A'}
                                    </div>
                                    <div style={{ color: '#666' }}>
                                        Tác giả: {selectedReview.book?.author || 'N/A'}
                                    </div>
                                </div>
                            </Col>
                            <Col span={24}>
                                <h4>Đánh giá</h4>
                                <div style={{ marginBottom: 16 }}>
                                    <Rate disabled value={selectedReview.review_rating} />
                                    <span style={{ marginLeft: 8, fontWeight: 'bold' }}>
                                        {selectedReview.review_rating}/5
                                    </span>
                                </div>
                                <div style={{ 
                                    padding: '12px', 
                                    backgroundColor: '#f5f5f5', 
                                    borderRadius: '6px',
                                    marginBottom: 16
                                }}>
                                    {selectedReview.review_comment}
                                </div>
                                <div style={{ color: '#666', fontSize: '12px' }}>
                                    Đánh giá lúc: {dayjs(selectedReview.review_created_at).format('DD/MM/YYYY HH:mm')}
                                </div>
                            </Col>
                        </Row>
                    </div>
                )}
            </Modal>
        </div>
        </Layout>
    );
};

export default ReviewManagement; 