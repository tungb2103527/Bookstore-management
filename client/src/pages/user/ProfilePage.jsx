import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    Card,
    Form,
    Input,
    Button,
    Row,
    Col,
    Divider,
    message,
    Spin,
    Typography,
    Space,
    Avatar,
    Tabs
} from 'antd';
import {
    UserOutlined,
    LockOutlined,
    SaveOutlined,
    KeyOutlined,
    PhoneOutlined,
    HomeOutlined,
    MailOutlined
} from '@ant-design/icons';
import {
    getUserProfile,
    updateUserProfile,
    changePassword,
    clearError,
    clearSuccess
} from '../../redux/features/profileSlice';
import '../../styles/ProfilePage.css';

const { Title, Text } = Typography;
const { TabPane } = Tabs;

const ProfilePage = () => {
    const dispatch = useDispatch();
    const { userProfile, loading, error, success } = useSelector((state) => state.profile);
    const [profileForm] = Form.useForm();
    const [passwordForm] = Form.useForm();
    const [activeTab, setActiveTab] = useState('1');

    useEffect(() => {
        dispatch(getUserProfile());
    }, [dispatch]);

    useEffect(() => {
        if (userProfile) {
            profileForm.setFieldsValue({
                name: userProfile.name,
                email: userProfile.email,
                phone: userProfile.phone || '',
                address: userProfile.address || ''
            });
        }
    }, [userProfile, profileForm]);

    useEffect(() => {
        if (error) {
            message.error(error);
            dispatch(clearError());
        }
        if (success) {
            message.success('Thao tác thành công!');
            dispatch(clearSuccess());
            if (activeTab === '2') {
                passwordForm.resetFields();
            }
        }
    }, [error, success, dispatch, activeTab, passwordForm]);

    const handleUpdateProfile = (values) => {
        dispatch(updateUserProfile(values));
    };

    const handleChangePassword = (values) => {
        dispatch(changePassword(values));
    };

    const renderProfileTab = () => (
        <Card title="Thông tin cá nhân" style={{ marginBottom: 24 }}>
            <Form
                form={profileForm}
                layout="vertical"
                onFinish={handleUpdateProfile}
                disabled={loading}
            >
                <Row gutter={16}>
                    <Col xs={24} md={12}>
                        <Form.Item
                            label="Họ và tên"
                            name="name"
                            rules={[
                                { required: true, message: 'Vui lòng nhập họ và tên!' },
                                { min: 2, message: 'Họ và tên phải có ít nhất 2 ký tự!' }
                            ]}
                        >
                            <Input
                                prefix={<UserOutlined />}
                                placeholder="Nhập họ và tên"
                                size="large"
                            />
                        </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                        <Form.Item
                            label="Email"
                            name="email"
                        >
                            <Input
                                prefix={<MailOutlined />}
                                placeholder="Email"
                                size="large"
                                disabled
                            />
                        </Form.Item>
                    </Col>
                </Row>

                <Row gutter={16}>
                    <Col xs={24} md={12}>
                        <Form.Item
                            label="Số điện thoại"
                            name="phone"
                            rules={[
                                { pattern: /^[0-9]{10,11}$/, message: 'Số điện thoại không hợp lệ!' }
                            ]}
                        >
                            <Input
                                prefix={<PhoneOutlined />}
                                placeholder="Nhập số điện thoại"
                                size="large"
                            />
                        </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                        <Form.Item
                            label="Địa chỉ"
                            name="address"
                        >
                            <Input
                                prefix={<HomeOutlined />}
                                placeholder="Nhập địa chỉ"
                                size="large"
                            />
                        </Form.Item>
                    </Col>
                </Row>

                <Form.Item>
                    <Button
                        type="primary"
                        htmlType="submit"
                        icon={<SaveOutlined />}
                        size="large"
                        loading={loading}
                        block
                        className="profile-submit-btn"
                    >
                        Cập nhật thông tin
                    </Button>
                </Form.Item>
            </Form>
        </Card>
    );

    const renderPasswordTab = () => (
        <Card title="Đổi mật khẩu" style={{ marginBottom: 24 }}>
            <Form
                form={passwordForm}
                layout="vertical"
                onFinish={handleChangePassword}
                disabled={loading}
            >
                <Form.Item
                    label="Mật khẩu hiện tại"
                    name="currentPassword"
                    rules={[
                        { required: true, message: 'Vui lòng nhập mật khẩu hiện tại!' }
                    ]}
                >
                    <Input.Password
                        prefix={<LockOutlined />}
                        placeholder="Nhập mật khẩu hiện tại"
                        size="large"
                    />
                </Form.Item>

                <Form.Item
                    label="Mật khẩu mới"
                    name="newPassword"
                    rules={[
                        { required: true, message: 'Vui lòng nhập mật khẩu mới!' }
                    ]}
                >
                    <Input.Password
                        prefix={<KeyOutlined />}
                        placeholder="Nhập mật khẩu mới"
                        size="large"
                    />
                </Form.Item>

                <Form.Item
                    label="Xác nhận mật khẩu mới"
                    name="confirmPassword"
                    dependencies={['newPassword']}
                    rules={[
                        { required: true, message: 'Vui lòng xác nhận mật khẩu mới!' },
                        ({ getFieldValue }) => ({
                            validator(_, value) {
                                if (!value || getFieldValue('newPassword') === value) {
                                    return Promise.resolve();
                                }
                                return Promise.reject(new Error('Mật khẩu xác nhận không khớp!'));
                            },
                        }),
                    ]}
                >
                    <Input.Password
                        prefix={<KeyOutlined />}
                        placeholder="Xác nhận mật khẩu mới"
                        size="large"
                    />
                </Form.Item>

                <Form.Item>
                    <Button
                        type="primary"
                        htmlType="submit"
                        icon={<KeyOutlined />}
                        size="large"
                        loading={loading}
                        block
                        className="profile-submit-btn"
                    >
                        Đổi mật khẩu
                    </Button>
                </Form.Item>
            </Form>
        </Card>
    );

    const renderProfileInfo = () => (
        <Card title="Thông tin tài khoản" style={{ marginBottom: 24 }}>
            <Row gutter={24} align="middle">
                <Col xs={24} md={8}>
                    <div style={{ textAlign: 'center' }}>
                        <Avatar
                            size={120}
                            icon={<UserOutlined />}
                            style={{ backgroundColor: '#1890ff', marginBottom: 16 }}
                        />
                        <Title level={4} style={{ margin: 0 }}>
                            {userProfile?.name || 'Chưa cập nhật'}
                        </Title>
                        <Text type="secondary">{userProfile?.email}</Text>
                    </div>
                </Col>
                <Col xs={24} md={16}>
                    <Space direction="vertical" size="large" style={{ width: '100%' }}>
                        <div>
                            <Text strong>Số điện thoại:</Text>
                            <br />
                            <Text>{userProfile?.phone || 'Chưa cập nhật'}</Text>
                        </div>
                        <div>
                            <Text strong>Địa chỉ:</Text>
                            <br />
                            <Text>{userProfile?.address || 'Chưa cập nhật'}</Text>
                        </div>
                        <div>
                            <Text strong>Vai trò:</Text>
                            <br />
                            <Text type="success" style={{ textTransform: 'capitalize' }}>
                                {userProfile?.role || 'customer'}
                            </Text>
                        </div>
                        <div>
                            <Text strong>Ngày tham gia:</Text>
                            <br />
                            <Text>
                                {userProfile?.createdAt 
                                    ? new Date(userProfile.createdAt).toLocaleDateString('vi-VN')
                                    : 'Chưa có thông tin'
                                }
                            </Text>
                        </div>
                    </Space>
                </Col>
            </Row>
        </Card>
    );

    if (loading && !userProfile) {
        return (
            <div className="profile-loading">
                <Spin size="large" />
                <div className="profile-loading-text">
                    <Text>Đang tải thông tin...</Text>
                </div>
            </div>
        );
    }

    return (
        <div className="profile-page">
            <div className="profile-container">
                <Title level={2} style={{ marginBottom: 24 }}>
                    Quản lý thông tin cá nhân
                </Title>

                {renderProfileInfo()}

                <div className="profile-tabs">
                    <Tabs
                        activeKey={activeTab}
                        onChange={setActiveTab}
                        items={[
                            {
                                key: '1',
                                label: (
                                    <span>
                                        <UserOutlined />
                                        Thông tin cá nhân
                                    </span>
                                ),
                                children: renderProfileTab()
                            },
                            {
                                key: '2',
                                label: (
                                    <span>
                                        <LockOutlined />
                                        Đổi mật khẩu
                                    </span>
                                ),
                                children: renderPasswordTab()
                            }
                        ]}
                    />
                </div>
            </div>
        </div>
    );
};

export default ProfilePage; 