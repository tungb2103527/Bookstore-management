import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    Modal,
    Form,
    Input,
    Select,
    InputNumber,
    DatePicker,
    Button,
    Row,
    Col,
    Space,
    message,
    Typography,
    Divider
} from 'antd';
import {
    DollarOutlined,
    PercentageOutlined,
    CalendarOutlined,
    BookOutlined,
    TagOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { createCoupon, clearError, clearSuccess } from '../../../redux/features/couponSlice';

const { TextArea } = Input;
const { Option } = Select;
const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const CreateCouponModal = ({ visible, onCancel, onSuccess }) => {
    const dispatch = useDispatch();
    const { loading, error, success } = useSelector((state) => state.coupon);
    const [form] = Form.useForm();

    useEffect(() => {
        if (visible) {
            try {
                // Set giá trị mặc định cho form
                const defaultValues = {
                    discount_type: 'percentage',
                    discount_value: 10,
                    maximum_discount_amount: 100000,
                    minimum_order_amount: 0,
                    usage_limit: 100,
                    applicable_books: [], // Mặc định áp dụng cho tất cả sách
                    applicable_categories: [] // Mặc định áp dụng cho tất cả danh mục
                };
                
                // Đảm bảo validRange chứa dayjs objects hợp lệ
                try {
                    const startDate = dayjs();
                    const endDate = dayjs().add(1, 'month');
                    
                    // Kiểm tra xem có phải là dayjs objects hợp lệ không
                    if (startDate && endDate && startDate.isValid && endDate.isValid && 
                        startDate.isValid() && endDate.isValid()) {
                        defaultValues.validRange = [startDate, endDate];
                    } else {
                        // Fallback nếu không thể tạo dayjs objects
                        defaultValues.validRange = [dayjs(), dayjs().add(1, 'month')];
                    }
                } catch (dateError) {
                    console.error('Lỗi khi tạo ngày mặc định:', dateError);
                    // Fallback cuối cùng
                    defaultValues.validRange = [dayjs(), dayjs().add(1, 'month')];
                }
                
                form.setFieldsValue(defaultValues);
            } catch (error) {
                console.error('Lỗi khi khởi tạo form:', error);
                message.error('Không thể khởi tạo form!');
            }
        }
    }, [visible, form]);

    useEffect(() => {
        if (error) {
            message.error(error);
            dispatch(clearError());
        }
        if (success) {
            message.success('Tạo mã giảm giá thành công!');
            dispatch(clearSuccess());
            form.resetFields();
            onSuccess();
        }
    }, [error, success, dispatch, form, onSuccess]);

    const handleSubmit = (values) => {
        try {
            console.log('Form values before submission:', values);
            
            // Validation bổ sung
            if (values.discount_type === 'percentage' && values.discount_value > 100) {
                message.error('Giảm giá theo phần trăm không được vượt quá 100%!');
                return;
            }

            if (values.discount_type === 'percentage' && values.maximum_discount_amount && 
                values.maximum_discount_amount <= 0) {
                message.error('Giảm tối đa phải lớn hơn 0!');
                return;
            }

            // Kiểm tra validRange trước khi xử lý
            if (!values.validRange || !Array.isArray(values.validRange) || values.validRange.length !== 2) {
                message.error('Vui lòng chọn thời gian hiệu lực hợp lệ!');
                return;
            }

            const [startDate, endDate] = values.validRange;
            
            // Chuyển đổi sang dayjs objects một cách an toàn
            let start, end;
            
            try {
                // Kiểm tra xem có phải là dayjs object không
                if (startDate && typeof startDate.isValid === 'function' && startDate.isValid()) {
                    start = startDate;
                } else {
                    start = dayjs(startDate);
                }
                
                if (endDate && typeof endDate.isValid === 'function' && endDate.isValid()) {
                    end = endDate;
                } else {
                    end = dayjs(endDate);
                }
            } catch (error) {
                console.error('Lỗi khi chuyển đổi ngày:', error);
                message.error('Thời gian hiệu lực không hợp lệ!');
                return;
            }
            
            // Kiểm tra xem có phải là dayjs object hợp lệ không
            if (!start || !end || !start.isValid || !end.isValid || !start.isValid() || !end.isValid()) {
                message.error('Thời gian hiệu lực không hợp lệ!');
                return;
            }

            // Kiểm tra ngày kết thúc phải sau ngày bắt đầu
            if (start.isSameOrAfter && typeof start.isSameOrAfter === 'function') {
                if (start.isSameOrAfter(end)) {
                    message.error('Ngày kết thúc phải sau ngày bắt đầu!');
                    return;
                }
            } else {
                // Fallback nếu isSameOrAfter không có
                if (start.isAfter && typeof start.isAfter === 'function') {
                    if (start.isAfter(end) || start.isSame(end)) {
                        message.error('Ngày kết thúc phải sau ngày bắt đầu!');
                        return;
                    }
                }
            }

            // Kiểm tra ngày bắt đầu không được trong quá khứ
            if (start.isBefore && typeof start.isBefore === 'function') {
                if (start.isBefore(dayjs(), 'day')) {
                    message.error('Ngày bắt đầu không được trong quá khứ!');
                    return;
                }
            }

            // Chuyển đổi dữ liệu để gửi lên backend
            const couponData = {
                ...values,
                valid_from: start.toISOString(),
                valid_until: end.toISOString()
            };

            // Xóa validRange khỏi dữ liệu gửi lên backend
            delete couponData.validRange;

            // Xử lý applicable_books và applicable_categories
            if (couponData.applicable_books) {
                // Nếu có chọn "all" hoặc không chọn gì, để trống array (áp dụng cho tất cả)
                if (couponData.applicable_books.includes('all') || couponData.applicable_books.length === 0) {
                    couponData.applicable_books = [];
                }
                // Nếu không có "all" và có chọn sách cụ thể, giữ nguyên array
            }

            if (couponData.applicable_categories) {
                // Nếu có chọn "all" hoặc không chọn gì, để trống array (áp dụng cho tất cả)
                if (couponData.applicable_categories.includes('all') || couponData.applicable_categories.length === 0) {
                    couponData.applicable_categories = [];
                }
                // Nếu không có "all" và có chọn danh mục cụ thể, giữ nguyên array
            }

            console.log('Formatted coupon data:', couponData);

            dispatch(createCoupon(couponData));
            handleCancel();
        } catch (error) {
            console.error('Error in handleSubmit:', error);
            message.error('Có lỗi xảy ra khi tạo coupon!');
        }
    };

    const handleCancel = () => {
        form.resetFields();
        onCancel();
    };

    const generateCouponCode = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < 8; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        form.setFieldsValue({ coupon_code: result });
    };

    // Custom validation cho discount_value
    const validateDiscountValue = (_, value) => {
        if (!value || value <= 0) {
            return Promise.reject('Giá trị giảm phải lớn hơn 0!');
        }
        
        const discountType = form.getFieldValue('discount_type');
        if (discountType === 'percentage' && value > 100) {
            return Promise.reject('Giảm giá theo phần trăm không được vượt quá 100%!');
        }
        
        return Promise.resolve();
    };

    // Custom validation cho maximum_discount_amount
    const validateMaximumDiscount = (_, value) => {
        if (value !== undefined && value !== null && value !== '') {
            if (value <= 0) {
                return Promise.reject('Giảm tối đa phải lớn hơn 0!');
            }
        }
        return Promise.resolve();
    };

    // Custom validation cho validRange
    const validateValidRange = (_, value) => {
        try {
            // Kiểm tra value có tồn tại và là array không
            if (!value || !Array.isArray(value) || value.length !== 2) {
                return Promise.reject('Vui lòng chọn thời gian hiệu lực!');
            }
            
            const [startDate, endDate] = value;
            
            // Kiểm tra startDate và endDate có tồn tại không
            if (!startDate || !endDate) {
                return Promise.reject('Vui lòng chọn đầy đủ thời gian bắt đầu và kết thúc!');
            }
            
            // Chuyển đổi sang dayjs objects một cách an toàn
            let start, end;
            
            try {
                // Kiểm tra xem có phải là dayjs object không
                if (startDate && typeof startDate.isValid === 'function' && startDate.isValid()) {
                    start = startDate;
                } else {
                    start = dayjs(startDate);
                }
                
                if (endDate && typeof endDate.isValid === 'function' && endDate.isValid()) {
                    end = endDate;
                } else {
                    end = dayjs(endDate);
                }
            } catch (error) {
                console.error('Lỗi khi chuyển đổi ngày:', error);
                return Promise.reject('Thời gian hiệu lực không hợp lệ!');
            }
            
            // Kiểm tra tính hợp lệ của ngày
            if (!start || !end || !start.isValid || !end.isValid || !start.isValid() || !end.isValid()) {
                return Promise.reject('Thời gian hiệu lực không hợp lệ!');
            }
            
            // Kiểm tra ngày kết thúc phải sau ngày bắt đầu
            if (start.isSameOrAfter && typeof start.isSameOrAfter === 'function') {
                if (start.isSameOrAfter(end)) {
                    return Promise.reject('Ngày kết thúc phải sau ngày bắt đầu!');
                }
            } else {
                // Fallback nếu isSameOrAfter không có
                if (start.isAfter && typeof start.isAfter === 'function') {
                    if (start.isAfter(end) || start.isSame(end)) {
                        return Promise.reject('Ngày kết thúc phải sau ngày bắt đầu!');
                    }
                }
            }
            
            // Kiểm tra ngày bắt đầu không được trong quá khứ
            if (start.isBefore && typeof start.isBefore === 'function') {
                if (start.isBefore(dayjs(), 'day')) {
                    return Promise.reject('Ngày bắt đầu không được trong quá khứ!');
                }
            }
            
            return Promise.resolve();
        } catch (error) {
            console.error('Lỗi trong validateValidRange:', error);
            return Promise.reject('Có lỗi xảy ra khi kiểm tra thời gian hiệu lực!');
        }
    };

    return (
        <Modal
            title={
                <Space>
                    <DollarOutlined style={{ color: '#1890ff' }} />
                    <Title level={4} style={{ margin: 0 }}>Tạo mã giảm giá mới</Title>
                </Space>
            }
            open={visible}
            onCancel={handleCancel}
            footer={null}
            width={800}
            destroyOnClose
        >
            <Form
                form={form}
                layout="vertical"
                onFinish={handleSubmit}
                initialValues={{
                    discount_type: 'percentage',
                    minimum_order_amount: 0,
                    usage_limit: 1,
                    is_active: true
                }}
            >
                <Row gutter={16}>
                    <Col xs={24} md={12}>
                        <Form.Item
                            label="Mã giảm giá"
                            name="coupon_code"
                            rules={[
                                { required: true, message: 'Vui lòng nhập mã giảm giá!' },
                                { min: 3, message: 'Mã giảm giá phải có ít nhất 3 ký tự!' },
                                { max: 20, message: 'Mã giảm giá không được quá 20 ký tự!' },
                                { pattern: /^[A-Z0-9]+$/, message: 'Mã giảm giá chỉ được chứa chữ hoa và số!' }
                            ]}
                        >
                            <Input
                                placeholder="Nhập mã giảm giá"
                                addonAfter={
                                    <Button type="text" size="small" onClick={generateCouponCode}>
                                        Tạo mã
                                    </Button>
                                }
                            />
                        </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                        <Form.Item
                            label="Tên mã giảm giá"
                            name="coupon_name"
                            rules={[
                                { required: true, message: 'Vui lòng nhập tên mã giảm giá!' },
                                { min: 2, message: 'Tên phải có ít nhất 2 ký tự!' },
                                { max: 100, message: 'Tên không được quá 100 ký tự!' }
                            ]}
                        >
                            <Input placeholder="Nhập tên mã giảm giá" />
                        </Form.Item>
                    </Col>
                </Row>

                <Form.Item
                    label="Mô tả"
                    name="coupon_description"
                    rules={[
                        { max: 500, message: 'Mô tả không được quá 500 ký tự!' }
                    ]}
                >
                    <TextArea
                        rows={3}
                        placeholder="Mô tả về mã giảm giá (tùy chọn)"
                    />
                </Form.Item>

                <Divider>Thông tin giảm giá</Divider>

                <Row gutter={16}>
                    <Col xs={24} md={8}>
                        <Form.Item
                            label="Loại giảm giá"
                            name="discount_type"
                            rules={[{ required: true, message: 'Vui lòng chọn loại giảm giá!' }]}
                        >
                            <Select>
                                <Option value="percentage">
                                    <Space>
                                        <PercentageOutlined />
                                        Phần trăm (%)
                                    </Space>
                                </Option>
                                <Option value="fixed_amount">
                                    <Space>
                                        <DollarOutlined />
                                        Số tiền cố định
                                    </Space>
                                </Option>
                            </Select>
                        </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                        <Form.Item
                            label="Giá trị giảm"
                            name="discount_value"
                            rules={[
                                { required: true, message: 'Vui lòng nhập giá trị giảm!' },
                                { validator: validateDiscountValue }
                            ]}
                        >
                            <InputNumber
                                style={{ width: '100%' }}
                                placeholder="Nhập giá trị"
                                min={0}
                                formatter={(value) => {
                                    const discountType = form.getFieldValue('discount_type');
                                    return discountType === 'percentage' ? `${value}%` : `${value}`;
                                }}
                                parser={(value) => value.replace(/[^\d]/g, '')}
                            />
                        </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                        <Form.Item
                            label="Giảm tối đa"
                            name="maximum_discount_amount"
                            tooltip="Giới hạn số tiền giảm tối đa (chỉ áp dụng cho giảm theo phần trăm)"
                            rules={[
                                { validator: validateMaximumDiscount }
                            ]}
                        >
                            <InputNumber
                                style={{ width: '100%' }}
                                placeholder="Không giới hạn"
                                min={0}
                                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                parser={(value) => value.replace(/\$\s?|(,*)/g, '')}
                            />
                        </Form.Item>
                    </Col>
                </Row>

                <Divider>Điều kiện sử dụng</Divider>

                <Row gutter={16}>
                    <Col xs={24} md={8}>
                        <Form.Item
                            label="Đơn hàng tối thiểu"
                            name="minimum_order_amount"
                            rules={[
                                { required: true, message: 'Vui lòng nhập đơn hàng tối thiểu!' },
                                { type: 'number', min: 0, message: 'Đơn hàng tối thiểu không được âm!' }
                            ]}
                        >
                            <InputNumber
                                style={{ width: '100%' }}
                                placeholder="0"
                                min={0}
                                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                parser={(value) => value.replace(/\$\s?|(,*)/g, '')}
                            />
                        </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                        <Form.Item
                            label="Số lần sử dụng"
                            name="usage_limit"
                            rules={[
                                { required: true, message: 'Vui lòng nhập số lần sử dụng!' },
                                { type: 'number', min: 1, message: 'Số lần sử dụng phải lớn hơn 0!' }
                            ]}
                        >
                            <InputNumber
                                style={{ width: '100%' }}
                                placeholder="1"
                                min={1}
                            />
                        </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                        <Form.Item
                            label="Thời gian hiệu lực"
                            name="validRange"
                            rules={[
                                { required: true, message: 'Vui lòng chọn thời gian hiệu lực!' },
                                { validator: validateValidRange }
                            ]}
                        >
                            <RangePicker
                                style={{ width: '100%' }}
                                showTime={false}
                                format="DD/MM/YYYY"
                                placeholder={['Từ ngày', 'Đến ngày']}
                                disabledDate={(current) => current && current < dayjs().startOf('day')}
                            />
                        </Form.Item>
                    </Col>
                </Row>

                <Divider>Áp dụng cho sản phẩm (tùy chọn)</Divider>

                <Row gutter={16}>
                    <Col xs={24} md={12}>
                        <Form.Item
                            label="Sách áp dụng"
                            name="applicable_books"
                            tooltip="Để trống để áp dụng cho tất cả sách"
                        >
                            <Select
                                mode="multiple"
                                placeholder="Chọn sách áp dụng"
                                showSearch
                                optionFilterProp="children"
                                allowClear
                                maxTagCount={3}
                                maxTagTextLength={20}
                                onChange={(value) => {
                                    // Nếu chọn "all", xóa các lựa chọn khác
                                    if (value && value.includes('all')) {
                                        form.setFieldsValue({ applicable_books: ['all'] });
                                    }
                                    // Nếu chọn item khác và đã có "all", xóa "all"
                                    else if (value && value.length > 0 && !value.includes('all')) {
                                        const filteredValue = value.filter(v => v !== 'all');
                                        form.setFieldsValue({ applicable_books: filteredValue });
                                    }
                                }}
                            >
                                {/* Sẽ load danh sách sách từ API */}
                                <Option value="all">Tất cả sách</Option>
                            </Select>
                        </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                        <Form.Item
                            label="Danh mục áp dụng"
                            name="applicable_categories"
                            tooltip="Để trống để áp dụng cho tất cả danh mục"
                        >
                            <Select
                                mode="multiple"
                                placeholder="Chọn danh mục áp dụng"
                                showSearch
                                optionFilterProp="children"
                                allowClear
                                maxTagCount={3}
                                maxTagTextLength={20}
                                onChange={(value) => {
                                    // Nếu chọn "all", xóa các lựa chọn khác
                                    if (value && value.includes('all')) {
                                        form.setFieldsValue({ applicable_categories: ['all'] });
                                    }
                                    // Nếu chọn item khác và đã có "all", xóa "all"
                                    else if (value && value.length > 0 && !value.includes('all')) {
                                        const filteredValue = value.filter(v => v !== 'all');
                                        form.setFieldsValue({ applicable_categories: filteredValue });
                                    }
                                }}
                            >
                                {/* Sẽ load danh sách danh mục từ API */}
                                <Option value="all">Tất cả danh mục</Option>
                            </Select>
                        </Form.Item>
                    </Col>
                </Row>

                <Divider />

                <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
                    <Space>
                        <Button onClick={handleCancel}>
                            Hủy
                        </Button>
                        <Button type="primary" htmlType="submit" loading={loading}>
                            Tạo mã giảm giá
                        </Button>
                    </Space>
                </Form.Item>
            </Form>
        </Modal>
    );
};

export default CreateCouponModal; 