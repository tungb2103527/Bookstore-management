import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    Table,
    Card,
    Row,
    Col,
    Statistic,
    Button,
    Input,
    Select,
    Space,
    Modal,
    message,
    Tag,
    DatePicker,
    Tooltip,
    Popconfirm,
    Typography,
    Divider,
    Badge,
    Progress
} from 'antd';
import {
    PlusOutlined,
    EditOutlined,
    DeleteOutlined,
    SearchOutlined,
    ReloadOutlined,
    EyeOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    DollarOutlined,
    PercentageOutlined,
    CalendarOutlined,
    UserOutlined,
    ClockCircleOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
    getAllCoupons,
    deleteCoupon,
    toggleCouponStatus,
    getCouponStats,
    clearError,
    clearSuccess
} from '../../../redux/features/couponSlice';
import Layout from "../../../components/Layout";
import CreateCouponModal from './CreateCouponModal';
import EditCouponModal from './EditCouponModal';
import CouponDetailModal from './CouponDetailModal';

const { Search } = Input;
const { Option } = Select;
const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const CouponManagement = () => {
    const dispatch = useDispatch();
    const { user } = useSelector((state) => state.user);
    const { coupons, couponStats, pagination, loading, error, success } = useSelector((state) => {
        console.log('Redux state.coupon:', state.coupon);
        console.log('Redux state.coupon.coupons:', state.coupon?.coupons);
        console.log('Redux state.coupon.pagination:', state.coupon?.pagination);
        console.log('Redux state.coupon.couponStats:', state.coupon?.couponStats);
        return state.coupon;
    });

    const [filters, setFilters] = useState({
        search: '',
        status: '',
        sortBy: 'createdAt',
        sortOrder: 'desc'
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [selectedCoupon, setSelectedCoupon] = useState(null);
    const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
    const [isEditModalVisible, setIsEditModalVisible] = useState(false);
    const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);

    useEffect(() => {
        console.log('useEffect - Loading data with:', { currentPage, pageSize, filters });
        console.log('useEffect - Component mounted, calling loadData()');
        loadData();
    }, [currentPage, pageSize, filters]);

    // Xử lý lỗi từ Redux
    useEffect(() => {
        if (error) {
            console.error('Coupon error:', error);
            console.error('Coupon error type:', typeof error);
            console.error('Coupon error details:', error);
            message.error(error);
            dispatch(clearError());
        }
    }, [error, dispatch]);

    // Xử lý thành công từ Redux
    useEffect(() => {
        if (success) {
            console.log('Coupon success:', success);
            message.success('Thao tác thành công!');
            dispatch(clearSuccess());
            loadData();
        }
    }, [success, dispatch]);

    const loadData = () => {
        console.log('loadData - Dispatching getAllCoupons and getCouponStats');
        console.log('loadData - Parameters:', { currentPage, pageSize, filters });
        dispatch(getAllCoupons({ 
            page: currentPage, 
            limit: pageSize, 
            ...filters 
        }));
        dispatch(getCouponStats());
    };

    const handleFilterChange = (key, value) => {
        console.log('handleFilterChange - key:', key, 'value:', value);
        setFilters(prev => ({ ...prev, [key]: value }));
        setCurrentPage(1);
    };

    const handleSearch = (value) => {
        console.log('handleSearch - value:', value);
        handleFilterChange('search', value);
    };

    const handleDeleteCoupon = (couponId) => {
        console.log('handleDeleteCoupon - couponId:', couponId);
        dispatch(deleteCoupon(couponId));
    };

    const handleToggleStatus = (couponId) => {
        console.log('handleToggleStatus - couponId:', couponId);
        dispatch(toggleCouponStatus(couponId));
    };

    const handleViewDetail = (coupon) => {
        console.log('handleViewDetail - coupon:', coupon);
        setSelectedCoupon(coupon);
        setIsDetailModalVisible(true);
    };

    const handleEdit = (coupon) => {
        console.log('handleEdit - coupon:', coupon);
        setSelectedCoupon(coupon);
        setIsEditModalVisible(true);
    };

    const handleRefresh = () => {
        console.log('handleRefresh - Refreshing data');
        loadData();
    };

    const getStatusTag = (coupon) => {
        if (!coupon) return <Tag color="default">Không xác định</Tag>;
        
        const now = new Date();
        const isExpired = now > new Date(coupon.valid_until);
        const isNotStarted = now < new Date(coupon.valid_from);
        const isUsedUp = coupon.used_count >= coupon.usage_limit;

        if (!coupon.is_active) {
            return <Tag color="red">Vô hiệu hóa</Tag>;
        }
        if (isExpired) {
            return <Tag color="orange">Hết hạn</Tag>;
        }
        if (isNotStarted) {
            return <Tag color="blue">Chưa có hiệu lực</Tag>;
        }
        if (isUsedUp) {
            return <Tag color="red">Hết lượt sử dụng</Tag>;
        }
        return <Tag color="green">Hoạt động</Tag>;
    };

    const getDiscountDisplay = (coupon) => {
        if (!coupon || !coupon.discount_value) return 'Không xác định';
        
        if (coupon.discount_type === 'percentage') {
            return `${coupon.discount_value}%`;
        }
        return `${coupon.discount_value.toLocaleString('vi-VN')} VNĐ`;
    };

    const formatNumber = (number) => {
        if (number === undefined || number === null) return '0';
        return number.toLocaleString('vi-VN');
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'Không xác định';
        try {
            return dayjs(dateString).format('DD/MM/YYYY');
        } catch (error) {
            return 'Không xác định';
        }
    };

    const columns = [
        {
            title: 'Mã giảm giá',
            dataIndex: 'coupon_code',
            key: 'coupon_code',
            render: (code) => (
                <Text strong style={{ fontFamily: 'monospace', fontSize: '14px' }}>
                    {code}
                </Text>
            ),
        },
        {
            title: 'Tên',
            dataIndex: 'coupon_name',
            key: 'coupon_name',
            ellipsis: true,
        },
        {
            title: 'Giảm giá',
            key: 'discount',
            render: (_, record) => (
                <Space direction="vertical" size="small">
                    <Space>
                        {record.discount_type === 'percentage' ? (
                            <PercentageOutlined style={{ color: '#1890ff' }} />
                        ) : (
                            <DollarOutlined style={{ color: '#52c41a' }} />
                        )}
                        <Text strong>{getDiscountDisplay(record)}</Text>
                    </Space>
                    {record.maximum_discount_amount && (
                        <Text type="secondary" style={{ fontSize: '12px' }}>
                            Tối đa: {formatNumber(record.maximum_discount_amount)} VNĐ
                        </Text>
                    )}
                </Space>
            ),
        },
        {
            title: 'Điều kiện',
            key: 'conditions',
            render: (_, record) => (
                <Space direction="vertical" size="small">
                    {record.minimum_order_amount > 0 && (
                        <Text type="secondary" style={{ fontSize: '12px' }}>
                            Tối thiểu: {formatNumber(record.minimum_order_amount)} VNĐ
                        </Text>
                    )}
                    <Text type="secondary" style={{ fontSize: '12px' }}>
                        Sử dụng: {record.used_count || 0}/{record.usage_limit || 0}
                    </Text>
                </Space>
            ),
        },
        {
            title: 'Thời gian',
            key: 'time',
            render: (_, record) => (
                <Space direction="vertical" size="small">
                    <Text style={{ fontSize: '12px' }}>
                        <CalendarOutlined /> {formatDate(record.valid_from)}
                    </Text>
                    <Text style={{ fontSize: '12px' }}>
                        <CalendarOutlined /> {formatDate(record.valid_until)}
                    </Text>
                </Space>
            ),
        },
        {
            title: 'Trạng thái',
            key: 'status',
            render: (_, record) => getStatusTag(record),
        },
        {
            title: 'Thao tác',
            key: 'actions',
            render: (_, record) => (
                <Space size="small">
                    <Tooltip title="Xem chi tiết">
                        <Button
                            type="text"
                            icon={<EyeOutlined />}
                            onClick={() => handleViewDetail(record)}
                        />
                    </Tooltip>
                    <Tooltip title="Chỉnh sửa">
                        <Button
                            type="text"
                            icon={<EditOutlined />}
                            onClick={() => handleEdit(record)}
                        />
                    </Tooltip>
                    <Popconfirm
                        title={`Bạn có chắc chắn muốn ${record.is_active ? 'vô hiệu hóa' : 'kích hoạt'} mã giảm giá này?`}
                        onConfirm={() => handleToggleStatus(record._id)}
                        okText="Có"
                        cancelText="Không"
                    >
                        <Tooltip title={record.is_active ? 'Vô hiệu hóa' : 'Kích hoạt'}>
                            <Button
                                type="text"
                                icon={record.is_active ? <CloseCircleOutlined /> : <CheckCircleOutlined />}
                            />
                        </Tooltip>
                    </Popconfirm>
                    <Popconfirm
                        title="Bạn có chắc chắn muốn xóa mã giảm giá này?"
                        onConfirm={() => handleDeleteCoupon(record._id)}
                        okText="Có"
                        cancelText="Không"
                        disabled={record.used_count > 0}
                    >
                        <Tooltip title={record.used_count > 0 ? 'Không thể xóa mã đã sử dụng' : 'Xóa'}>
                            <Button
                                type="text"
                                danger
                                icon={<DeleteOutlined />}
                                disabled={record.used_count > 0}
                            />
                        </Tooltip>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    const renderStats = () => {
        console.log('renderStats - couponStats:', couponStats);
        console.log('renderStats - couponStats type:', typeof couponStats);
        console.log('renderStats - couponStats keys:', couponStats ? Object.keys(couponStats) : 'null');
        if (!couponStats) return null;

        return (
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                <Col xs={24} sm={12} md={6}>
                    <Card>
                        <Statistic
                            title="Tổng mã giảm giá"
                            value={couponStats.total_coupons || 0}
                            prefix={<DollarOutlined />}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} md={6}>
                    <Card>
                        <Statistic
                            title="Đang hoạt động"
                            value={couponStats.active_coupons || 0}
                            valueStyle={{ color: '#3f8600' }}
                            prefix={<CheckCircleOutlined />}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} md={6}>
                    <Card>
                        <Statistic
                            title="Đã vô hiệu hóa"
                            value={couponStats.inactive_coupons || 0}
                            valueStyle={{ color: '#cf1322' }}
                            prefix={<CloseCircleOutlined />}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} md={6}>
                    <Card>
                        <Statistic
                            title="Hết hạn"
                            value={couponStats.expired_coupons || 0}
                            valueStyle={{ color: '#fa8c16' }}
                            prefix={<ClockCircleOutlined />}
                        />
                    </Card>
                </Col>
            </Row>
        );
    };

    const renderTopUsedCoupons = () => {
        console.log('renderTopUsedCoupons - couponStats:', couponStats);
        console.log('renderTopUsedCoupons - couponStats.top_used_coupons:', couponStats?.top_used_coupons);
        console.log('renderTopUsedCoupons - Array.isArray(couponStats.top_used_coupons):', Array.isArray(couponStats?.top_used_coupons));
        if (!couponStats?.top_used_coupons || !Array.isArray(couponStats.top_used_coupons)) return null;

        return (
            <Card title="Top mã giảm giá được sử dụng nhiều nhất" style={{ marginBottom: 24 }}>
                {couponStats.top_used_coupons.map((coupon, index) => (
                    <div key={coupon._id || index} style={{ marginBottom: 16 }}>
                        <Space align="center" style={{ width: '100%', justifyContent: 'space-between' }}>
                            <Space>
                                <Badge count={index + 1} style={{ backgroundColor: '#1890ff' }} />
                                <Text strong>{coupon.coupon_code || 'Không xác định'}</Text>
                                <Text type="secondary">{coupon.coupon_name || 'Không có tên'}</Text>
                            </Space>
                            <Space>
                                <Text>{coupon.used_count || 0}/{coupon.usage_limit || 0}</Text>
                                <Progress
                                    percent={Math.round(((coupon.used_count || 0) / (coupon.usage_limit || 1)) * 100)}
                                    icon={<ClockCircleOutlined />}
                                    size="small"
                                    style={{ width: 100 }}
                                />
                            </Space>
                        </Space>
                    </div>
                ))}
            </Card>
        );
    };

    return (
        <Layout>
        <div style={{ padding: '24px' }}>
            <Title level={2} style={{ marginBottom: 24 }}>
                Quản lý mã giảm giá
            </Title>
            <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
                {user?.role === 'employee' ? 'Nhân viên' : 'Admin'} - Quản lý và tạo mã giảm giá cho khách hàng
            </Text>

            {renderStats()}
            {renderTopUsedCoupons()}

            <Card>
                <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                    <Col xs={24} md={8}>
                        <Search
                            placeholder="Tìm kiếm mã giảm giá..."
                            onSearch={handleSearch}
                            style={{ width: '100%' }}
                        />
                    </Col>
                    <Col xs={24} md={6}>
                        <Select
                            placeholder="Trạng thái"
                            style={{ width: '100%' }}
                            value={filters.status}
                            onChange={(value) => handleFilterChange('status', value)}
                            allowClear
                        >
                            <Option value="active">Đang hoạt động</Option>
                            <Option value="inactive">Vô hiệu hóa</Option>
                        </Select>
                    </Col>
                    <Col xs={24} md={6}>
                        <Select
                            placeholder="Sắp xếp theo"
                            style={{ width: '100%' }}
                            value={`${filters.sortBy}-${filters.sortOrder}`}
                            onChange={(value) => {
                                const [sortBy, sortOrder] = value.split('-');
                                handleFilterChange('sortBy', sortBy);
                                handleFilterChange('sortOrder', sortOrder);
                            }}
                        >
                            <Option value="createdAt-desc">Mới nhất</Option>
                            <Option value="createdAt-asc">Cũ nhất</Option>
                            <Option value="coupon_code-asc">Mã A-Z</Option>
                            <Option value="coupon_code-desc">Mã Z-A</Option>
                            <Option value="used_count-desc">Sử dụng nhiều nhất</Option>
                        </Select>
                    </Col>
                    <Col xs={24} md={4}>
                        <Space>
                            <Button
                                type="primary"
                                icon={<PlusOutlined />}
                                onClick={() => setIsCreateModalVisible(true)}
                            >
                                Tạo mã
                            </Button>
                            <Button
                                icon={<ReloadOutlined />}
                                onClick={handleRefresh}
                            />
                        </Space>
                    </Col>
                </Row>

                <Table
                    columns={columns}
                    dataSource={coupons || []}
                    rowKey="_id"
                    loading={loading}
                    pagination={{
                        current: currentPage,
                        pageSize: pageSize,
                        total: pagination?.total_items || 0,
                        showSizeChanger: true,
                        showQuickJumper: true,
                        showTotal: (total, range) =>
                            `${range[0]}-${range[1]} của ${total} mã giảm giá`,
                        onChange: (page, size) => {
                            setCurrentPage(page);
                            setPageSize(size);
                        },
                    }}
                />
            </Card>

            {/* Modals */}
            <CreateCouponModal
                visible={isCreateModalVisible}
                onCancel={() => setIsCreateModalVisible(false)}
                onSuccess={() => {
                    setIsCreateModalVisible(false);
                    loadData();
                }}
            />

            <EditCouponModal
                visible={isEditModalVisible}
                coupon={selectedCoupon}
                onCancel={() => {
                    setIsEditModalVisible(false);
                    setSelectedCoupon(null);
                }}
                onSuccess={() => {
                    setIsEditModalVisible(false);
                    setSelectedCoupon(null);
                    loadData();
                }}
            />

            <CouponDetailModal
                visible={isDetailModalVisible}
                coupon={selectedCoupon}
                onCancel={() => {
                    setIsDetailModalVisible(false);
                    setSelectedCoupon(null);
                }}
            />
        </div>
        </Layout>
    );
};

export default CouponManagement; 