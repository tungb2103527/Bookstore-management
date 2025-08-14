import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    Input,
    Button,
    Space,
    message,
    Typography,
    Card,
    Tag,
    Divider,
    Alert
} from 'antd';
import {
    DollarOutlined,
    PercentageOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    GiftOutlined,
    InfoCircleOutlined
} from '@ant-design/icons';
import { validateCoupon, clearError, clearSuccess } from '../redux/features/couponSlice';

const { Text, Title } = Typography;

const CouponInput = ({ orderAmount, bookIds = [], onCouponApplied, onCouponRemoved }) => {
    const dispatch = useDispatch();
    const { validatedCoupon, loading, error, success } = useSelector((state) => state.coupon);
    
    const [couponCode, setCouponCode] = useState('');
    const [isApplied, setIsApplied] = useState(false);

    React.useEffect(() => {
        if (error) {
            message.error(error);
            dispatch(clearError());
        }
        if (success && validatedCoupon) {
            message.success('Áp dụng mã giảm giá thành công!');
            dispatch(clearSuccess());
            setIsApplied(true);
            if (onCouponApplied) {
                onCouponApplied(validatedCoupon);
            }
        }
    }, [error, success, validatedCoupon, dispatch, onCouponApplied]);

    const handleValidateCoupon = () => {
        if (!couponCode.trim()) {
            message.warning('Vui lòng nhập mã giảm giá!');
            return;
        }

        if (orderAmount <= 0) {
            message.warning('Vui lòng thêm sản phẩm vào giỏ hàng trước!');
            return;
        }

        dispatch(validateCoupon({
            couponCode: couponCode.trim(),
            orderAmount,
            bookIds
        }));
    };

    const handleRemoveCoupon = () => {
        setCouponCode('');
        setIsApplied(false);
        if (onCouponRemoved) {
            onCouponRemoved();
        }
    };

    const getDiscountDisplay = (coupon) => {
        if (coupon.discount_type === 'percentage') {
            return `${coupon.discount_value}%`;
        }
        return `${coupon.discount_value.toLocaleString('vi-VN')} VNĐ`;
    };

    const renderCouponInfo = () => {
        if (!validatedCoupon) return null;

        return (
            <Card 
                size="small" 
                style={{ 
                    marginTop: 8, 
                    border: '1px solid #d9d9d9',
                    backgroundColor: '#f6ffed'
                }}
            >
                <Space direction="vertical" size="small" style={{ width: '100%' }}>
                    <Space align="center">
                        <CheckCircleOutlined style={{ color: '#52c41a' }} />
                        <Text strong style={{ color: '#52c41a' }}>
                            Mã giảm giá hợp lệ!
                        </Text>
                    </Space>
                    
                    <Space direction="vertical" size="small" style={{ width: '100%' }}>
                        <Space>
                            <Text strong>{validatedCoupon.coupon.coupon_code}</Text>
                            <Text type="secondary">{validatedCoupon.coupon.coupon_name}</Text>
                        </Space>
                        
                        <Space>
                            {validatedCoupon.coupon.discount_type === 'percentage' ? (
                                <PercentageOutlined style={{ color: '#1890ff' }} />
                            ) : (
                                <DollarOutlined style={{ color: '#52c41a' }} />
                            )}
                            <Text strong>Giảm: {getDiscountDisplay(validatedCoupon.coupon)}</Text>
                        </Space>
                        
                        {validatedCoupon.coupon.maximum_discount_amount && (
                            <Text type="secondary" style={{ fontSize: '12px' }}>
                                Tối đa: {validatedCoupon.coupon.maximum_discount_amount.toLocaleString('vi-VN')} VNĐ
                            </Text>
                        )}

                        {validatedCoupon.coupon.minimum_order_amount && (
                            <Text type="secondary" style={{ fontSize: '12px' }}>
                                <InfoCircleOutlined /> Đơn hàng tối thiểu: {validatedCoupon.coupon.minimum_order_amount.toLocaleString('vi-VN')} VNĐ
                            </Text>
                        )}
                    </Space>
                    
                    <Divider style={{ margin: '8px 0' }} />
                    
                    <Space direction="vertical" size="small" style={{ width: '100%' }}>
                        <Space justify="space-between" style={{ width: '100%' }}>
                            <Text>Tổng tiền hàng:</Text>
                            <Text>{orderAmount.toLocaleString('vi-VN')} VNĐ</Text>
                        </Space>
                        <Space justify="space-between" style={{ width: '100%' }}>
                            <Text>Giảm giá:</Text>
                            <Text type="danger" strong>
                                -{validatedCoupon.discount_amount.toLocaleString('vi-VN')} VNĐ
                            </Text>
                        </Space>
                        <Space justify="space-between" style={{ width: '100%' }}>
                            <Text strong>Thành tiền:</Text>
                            <Text strong style={{ color: '#52c41a', fontSize: '16px' }}>
                                {validatedCoupon.final_amount.toLocaleString('vi-VN')} VNĐ
                            </Text>
                        </Space>
                    </Space>
                    
                    <Button 
                        type="text" 
                        danger 
                        size="small" 
                        icon={<CloseCircleOutlined />}
                        onClick={handleRemoveCoupon}
                        style={{ padding: 0 }}
                    >
                        Xóa mã giảm giá
                    </Button>
                </Space>
            </Card>
        );
    };

    const renderInfoAlert = () => {
        if (orderAmount <= 0) {
            return (
                <Alert
                    message="Thông tin"
                    description="Vui lòng thêm sản phẩm vào giỏ hàng trước khi sử dụng mã giảm giá"
                    type="info"
                    showIcon
                    style={{ marginBottom: 8 }}
                />
            );
        }
        return null;
    };

    return (
        <div>
            {renderInfoAlert()}
            
            <Space.Compact style={{ width: '100%' }}>
                <Input
                    placeholder="Nhập mã giảm giá"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    onPressEnter={handleValidateCoupon}
                    disabled={isApplied || orderAmount <= 0}
                    prefix={<GiftOutlined />}
                />
                <Button
                    type="primary"
                    onClick={handleValidateCoupon}
                    loading={loading}
                    disabled={isApplied || orderAmount <= 0}
                >
                    Áp dụng
                </Button>
            </Space.Compact>
            
            {renderCouponInfo()}
        </div>
    );
};

export default CouponInput; 