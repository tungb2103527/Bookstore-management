import React from 'react';
import {
    Modal,
    Descriptions,
    Tag,
    Typography,
    Space,
    Divider,
    Row,
    Col,
    Card,
    Progress
} from 'antd';
import {
    DollarOutlined,
    PercentageOutlined,
    CalendarOutlined,
    UserOutlined,
    BookOutlined,
    TagOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const CouponDetailModal = ({ visible, coupon, onCancel }) => {
    if (!coupon) return null;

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

    const getDiscountDisplay = () => {
        if (!coupon.discount_value) return 'Không xác định';
        
        if (coupon.discount_type === 'percentage') {
            return `${coupon.discount_value}%`;
        }
        return `${coupon.discount_value.toLocaleString('vi-VN')} VNĐ`;
    };

    const getUsageProgress = () => {
        if (!coupon.usage_limit || coupon.usage_limit <= 0) return 0;
        return Math.round((coupon.used_count / coupon.usage_limit) * 100);
    };

    const getTimeRemaining = (coupon) => {
        if (!coupon) return 'Không xác định';
        
        const now = new Date();
        const startDate = new Date(coupon.valid_from);
        const endDate = new Date(coupon.valid_until);
        
        if (now < startDate) {
            const diff = startDate - now;
            const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
            return `Còn ${days} ngày để bắt đầu`;
        } else if (now > endDate) {
            return 'Đã hết hạn';
        } else {
            const diff = endDate - now;
            const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
            return `Còn ${days} ngày để sử dụng`;
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'Không xác định';
        try {
            return dayjs(dateString).format('DD/MM/YYYY HH:mm');
        } catch (error) {
            return 'Không xác định';
        }
    };

    const formatNumber = (number) => {
        if (number === undefined || number === null) return '0';
        return number.toLocaleString('vi-VN');
    };

    return (
        <Modal
            title={
                <Space>
                    <DollarOutlined style={{ color: '#1890ff' }} />
                    <Title level={4} style={{ margin: 0 }}>Chi tiết mã giảm giá</Title>
                </Space>
            }
            open={visible}
            onCancel={onCancel}
            footer={null}
            width={800}
        >
            <div style={{ padding: '16px 0' }}>
                {/* Header Info */}
                <Card style={{ marginBottom: 16 }}>
                    <Row gutter={16} align="middle">
                        <Col xs={24} md={12}>
                            <Space direction="vertical" size="small">
                                <Text strong style={{ fontSize: '18px', fontFamily: 'monospace' }}>
                                    {coupon.coupon_code || 'Không xác định'}
                                </Text>
                                <Text type="secondary">{coupon.coupon_name || 'Không có tên'}</Text>
                                {coupon.coupon_description && (
                                    <Text type="secondary">{coupon.coupon_description}</Text>
                                )}
                            </Space>
                        </Col>
                        <Col xs={24} md={12} style={{ textAlign: 'right' }}>
                            <Space direction="vertical" size="small">
                                {getStatusTag(coupon)}
                                <Text type="secondary">{getTimeRemaining(coupon)}</Text>
                            </Space>
                        </Col>
                    </Row>
                </Card>

                {/* Discount Information */}
                <Card title="Thông tin giảm giá" style={{ marginBottom: 16 }}>
                    <Row gutter={16}>
                        <Col xs={24} md={8}>
                            <Space direction="vertical" size="small">
                                <Text type="secondary">Loại giảm giá</Text>
                                <Space>
                                    {coupon.discount_type === 'percentage' ? (
                                        <PercentageOutlined style={{ color: '#1890ff' }} />
                                    ) : (
                                        <DollarOutlined style={{ color: '#52c41a' }} />
                                    )}
                                    <Text strong>{getDiscountDisplay()}</Text>
                                </Space>
                            </Space>
                        </Col>
                        <Col xs={24} md={8}>
                            <Space direction="vertical" size="small">
                                <Text type="secondary">Giảm tối đa</Text>
                                <Text strong>
                                    {coupon.maximum_discount_amount 
                                        ? `${formatNumber(coupon.maximum_discount_amount)} VNĐ`
                                        : 'Không giới hạn'
                                    }
                                </Text>
                            </Space>
                        </Col>
                        <Col xs={24} md={8}>
                            <Space direction="vertical" size="small">
                                <Text type="secondary">Đơn hàng tối thiểu</Text>
                                <Text strong>
                                    {coupon.minimum_order_amount > 0 
                                        ? `${formatNumber(coupon.minimum_order_amount)} VNĐ`
                                        : 'Không yêu cầu'
                                    }
                                </Text>
                            </Space>
                        </Col>
                    </Row>
                </Card>

                {/* Usage Information */}
                <Card title="Thông tin sử dụng" style={{ marginBottom: 16 }}>
                    <Row gutter={16}>
                        <Col xs={24} md={12}>
                            <Space direction="vertical" size="small" style={{ width: '100%' }}>
                                <Text type="secondary">Số lần sử dụng</Text>
                                <Space align="center">
                                    <UserOutlined />
                                    <Text strong>{coupon.used_count || 0}/{coupon.usage_limit || 0}</Text>
                                </Space>
                                <Progress 
                                    percent={getUsageProgress()} 
                                    size="small"
                                    status={getUsageProgress() >= 100 ? 'exception' : 'active'}
                                />
                            </Space>
                        </Col>
                        <Col xs={24} md={12}>
                            <Space direction="vertical" size="small">
                                <Text type="secondary">Thời gian hiệu lực</Text>
                                <Space direction="vertical" size="small">
                                    <Text>
                                        <CalendarOutlined /> Từ: {formatDate(coupon.valid_from)}
                                    </Text>
                                    <Text>
                                        <CalendarOutlined /> Đến: {formatDate(coupon.valid_until)}
                                    </Text>
                                </Space>
                            </Space>
                        </Col>
                    </Row>
                </Card>

                {/* Applicable Products */}
                {(coupon.applicable_books?.length > 0 || coupon.applicable_categories?.length > 0) && (
                    <Card title="Sản phẩm áp dụng" style={{ marginBottom: 16 }}>
                        <Row gutter={16}>
                            {coupon.applicable_books?.length > 0 && (
                                <Col xs={24} md={12}>
                                    <Space direction="vertical" size="small">
                                        <Text type="secondary">
                                            <BookOutlined /> Sách áp dụng ({coupon.applicable_books.length})
                                        </Text>
                                        <div>
                                            {coupon.applicable_books.map((book, index) => (
                                                <Tag key={index} style={{ marginBottom: 4 }}>
                                                    {book.name || book.title || `Sách ${index + 1}`}
                                                </Tag>
                                            ))}
                                        </div>
                                    </Space>
                                </Col>
                            )}
                            {coupon.applicable_categories?.length > 0 && (
                                <Col xs={24} md={12}>
                                    <Space direction="vertical" size="small">
                                        <Text type="secondary">
                                            <TagOutlined /> Danh mục áp dụng ({coupon.applicable_categories.length})
                                        </Text>
                                        <div>
                                            {coupon.applicable_categories.map((category, index) => (
                                                <Tag key={index} color="blue" style={{ marginBottom: 4 }}>
                                                    {category.category_name || category.name || `Danh mục ${index + 1}`}
                                                </Tag>
                                            ))}
                                        </div>
                                    </Space>
                                </Col>
                            )}
                        </Row>
                    </Card>
                )}

                {/* Created Information */}
                <Card title="Thông tin tạo">
                    <Descriptions column={1} size="small">
                        <Descriptions.Item label="Người tạo">
                            {coupon.created_by?.name || coupon.created_by?.username || 'Không xác định'}
                        </Descriptions.Item>
                        <Descriptions.Item label="Email">
                            {coupon.created_by?.email || 'Không xác định'}
                        </Descriptions.Item>
                        <Descriptions.Item label="Ngày tạo">
                            {formatDate(coupon.createdAt)}
                        </Descriptions.Item>
                        <Descriptions.Item label="Cập nhật lần cuối">
                            {formatDate(coupon.updatedAt)}
                        </Descriptions.Item>
                    </Descriptions>
                </Card>
            </div>
        </Modal>
    );
};

export default CouponDetailModal; 