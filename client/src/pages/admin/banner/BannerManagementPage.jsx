import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import {
    Table,
    Button,
    Modal,
    Form,
    Input,
    Switch,
    message,
    Popconfirm,
    Space,
    Card,
    Row,
    Col,
    Statistic,
    DatePicker,
    InputNumber,
    Upload,
    Image,
    Tag,
    Tooltip,
    Badge
} from "antd";
import {
    PlusOutlined,
    EditOutlined,
    DeleteOutlined,
    EyeOutlined,
    UploadOutlined,
    PictureOutlined,
    CalendarOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined
} from "@ant-design/icons";
import axios from "axios";
import Layout from "../../../components/Layout";
import moment from "moment";
import UploadImage from "../../../components/UploadImage.jsx";

const { TextArea } = Input;
const { RangePicker } = DatePicker;

const BannerManagementPage = () => {
    const { user } = useSelector((state) => state.user);
    const [banners, setBanners] = useState([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingBanner, setEditingBanner] = useState(null);
    const [form] = Form.useForm();
    const [selectedFile, setSelectedFile] = useState(null);
    const [stats, setStats] = useState({
        total: 0,
        active: 0,
        inactive: 0,
        expired: 0
    });
    const [pagination, setPagination] = useState({
        current: 1,
        pageSize: 10,
        total: 0
 });

    useEffect(() => {
        fetchBanners();
        fetchStats();
    }, [pagination.current, pagination.pageSize]);

    const fetchBanners = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(
                `http://localhost:8080/api/v1/banners/admin/banner?page=${pagination.current}&limit=${pagination.pageSize}`,
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                setBanners(response.data.data);
                setPagination(prev => ({
                    ...prev,
                    total: response.data.pagination.total
                }));
            }
        } catch (error) {
            message.error("Không thể tải danh sách banner");
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(
                "http://localhost:8080/api/v1/banners/admin/banner-stats",
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                setStats(response.data.data);
            }
        } catch (error) {
            console.error("Error fetching stats:", error);
        }
    };

    const handleCreate = () => {
        setEditingBanner(null);
        setSelectedFile(null);
        form.resetFields();
        setModalVisible(true);
    };

    const handleEdit = (record) => {
        setEditingBanner(record);
        setSelectedFile(null);
        form.setFieldsValue({
            title: record.title,
            description: record.description,
            link_url: record.link_url,
            order: record.order,
            is_active: record.is_active,
            start_date: record.start_date ? moment(record.start_date) : null,
            end_date: record.end_date ? moment(record.end_date) : null
        });
        setModalVisible(false);
        setModalVisible(true);
    };

    const handleDelete = async (id) => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.delete(
                `http://localhost:8080/api/v1/banners/admin/banner/${id}`,
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                message.success("Xóa banner thành công!");
                fetchBanners();
                fetchStats();
            }
        } catch (error) {
            message.error("Không thể xóa banner");
        }
    };

    const handleToggleStatus = async (id) => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.patch(
                `http://localhost:8080/api/v1/banners/admin/banner/${id}/toggle`,
                {},
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                message.success(response.data.message);
                fetchBanners();
                fetchStats();
            }
        } catch (error) {
            message.error("Không thể thay đổi trạng thái banner");
        }
    };

    const handleSubmit = async (values) => {
        // Kiểm tra file khi tạo mới
        if (!editingBanner && !selectedFile) {
            message.error("Vui lòng tải lên hình ảnh banner!");
            return;
        }

        // Khi edit, nếu không có file mới và không có hình ảnh cũ thì báo lỗi
        if (editingBanner && !selectedFile && !editingBanner.image_url) {
            message.error("Vui lòng tải lên hình ảnh banner!");
            return;
        }

        try {
            const token = localStorage.getItem("token");
            const bannerData = new FormData();
            
            bannerData.append("title", values.title);
            bannerData.append("description", values.description || "");
            bannerData.append("link_url", values.link_url || "");
            bannerData.append("order", values.order);
            bannerData.append("is_active", values.is_active);
            bannerData.append("start_date", values.start_date ? values.start_date.toDate() : new Date());
            if (values.end_date) {
                bannerData.append("end_date", values.end_date.toDate());
            }
            
            // Chỉ append file khi có file mới hoặc đang tạo mới
            if (selectedFile) {
                bannerData.append("image", selectedFile);
            }

            let response;
            if (editingBanner) {
                response = await axios.put(
                    `http://localhost:8080/api/v1/banners/admin/banner/${editingBanner._id}`,
                    bannerData,
                    {
                        headers: { 
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "multipart/form-data"
                        }
                    }
                );
            } else {
                response = await axios.post(
                    "http://localhost:8080/api/v1/banners/admin/banner",
                    bannerData,
                    {
                        headers: { 
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "multipart/form-data"
                        }
                    }
                );
            }

            if (response.data.success) {
                message.success(response.data.message);
                setModalVisible(false);
                setSelectedFile(null);
                fetchBanners();
                fetchStats();
            }
        } catch (error) {
            console.error("Lỗi khi gửi API:", error.response?.data || error.message);
            message.error("Không thể lưu banner");
        }
    };

    const columns = [
        {
            title: "Hình ảnh",
            dataIndex: "image_url",
            key: "image_url",
            width: 100,
            render: (imageUrl) => (
                <Image
                    width={80}
                    height={60}
                    src={imageUrl}
                    fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMIAAADDCAYAAADQvc6UAAABRWlDQ1BJQ0MgUHJvZmlsZQAAKJFjYGASSSwoyGFhYGDIzSspCnJ3UoiIjFJgf8LAwSDCIMogwMCcmFxc4BgQ4ANUwgCjUcG3awyMIPqyLsis7PPOq3QdDFcvjV3jOD1boQVTPQrgSkktTgbSf4A4LbmgqISBgTEFyFYuLykAsTuAbJEioKOA7DkgdjqEvQHEToKwj4DVhAQ5A9k3gGyB5IxEoBmML4BsnSQk8XQkNtReEOBxcfXxUQg1Mjc0dyHgXNJBSWpFCYh2zi+oLMpMzyhRcASGUqqCZ16yno6CkYGRAQMDKMwhqj/fAIcloxgHQqxAjIHBEugw5sUIsSQpBobtQPdLciLEVJYzMPBHMDBsayhILEqEO4DxG0txmrERhM29nYGBddr//5/DGRjYNRkY/l7////39v///y4Dmn+LgeHANwDrkl1AuO+pmgAAADhlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAAqACAAQAAAABAAAAwqADAAQAAAABAAAAwwAAAAD9b/HnAAAHlklEQVR4Ae3dP3Ik1RnG4W+FgYxN"
                    style={{ objectFit: "cover", borderRadius: "8px" }}
                />
            )
        },
        {
            title: "Tiêu đề",
            dataIndex: "title",
            key: "title",
            render: (title) => (
                <Tooltip title={title}>
                    <span style={{ maxWidth: 200, display: "inline-block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {title}
                    </span>
                </Tooltip>
            )
        },
        {
            title: "Mô tả",
            dataIndex: "description",
            key: "description",
            render: (description) => (
                <Tooltip title={description}>
                    <span style={{ maxWidth: 200, display: "inline-block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {description || "Không có mô tả"}
                    </span>
                </Tooltip>
            )
        },
        {
            title: "Thứ tự",
            dataIndex: "order",
            key: "order",
            width: 80,
            sorter: (a, b) => a.order - b.order
        },
        {
            title: "Trạng thái",
            dataIndex: "is_active",
            key: "is_active",
            width: 100,
            render: (isActive, record) => {
                const now = new Date();
                const startDate = new Date(record.start_date);
                const endDate = record.end_date ? new Date(record.end_date) : null;
                
                let status = "active";
                let color = "green";
                let text = "Hoạt động";
                
                if (!isActive) {
                    status = "inactive";
                    color = "red";
                    text = "Vô hiệu";
                } else if (now < startDate) {
                    status = "pending";
                    color = "orange";
                    text = "Chờ hiển thị";
                } else if (endDate && now > endDate) {
                    status = "expired";
                    color = "gray";
                    text = "Hết hạn";
                }

                return (
                    <Badge
                        status={status}
                        text={
                            <Tag color={color} style={{ margin: 0 }}>
                                {text}
                            </Tag>
                        }
                    />
                );
            }
        },
        {
            title: "Ngày bắt đầu",
            dataIndex: "start_date",
            key: "start_date",
            width: 120,
            render: (date) => moment(date).format("DD/MM/YYYY")
        },
        {
            title: "Ngày kết thúc",
            dataIndex: "end_date",
            key: "end_date",
            width: 120,
            render: (date) => date ? moment(date).format("DD/MM/YYYY") : "Không giới hạn"
        },
        {
            title: "Thao tác",
            key: "actions",
            width: 150,
            render: (_, record) => (
                <Space>
                    <Tooltip title="Xem chi tiết">
                        <Button
                            type="text"
                            icon={<EyeOutlined />}
                            onClick={() => handleEdit(record)}
                        />
                    </Tooltip>
                    <Tooltip title="Chỉnh sửa">
                        <Button
                            type="text"
                            icon={<EditOutlined />}
                            onClick={() => handleEdit(record)}
                        />
                    </Tooltip>
                    <Tooltip title={record.is_active ? "Vô hiệu hóa" : "Kích hoạt"}>
                        <Button
                            type="text"
                            icon={record.is_active ? <CloseCircleOutlined /> : <CheckCircleOutlined />}
                            onClick={() => handleToggleStatus(record._id)}
                        />
                    </Tooltip>
                    <Popconfirm
                        title="Bạn có chắc chắn muốn xóa banner này?"
                        onConfirm={() => handleDelete(record._id)}
                        okText="Có"
                        cancelText="Không"
                    >
                        <Tooltip title="Xóa">
                            <Button
                                type="text"
                                danger
                                icon={<DeleteOutlined />}
                            />
                        </Tooltip>
                    </Popconfirm>
                </Space>
            )
        }
    ];

    return (
        <Layout>
        <div style={{ padding: "24px" }}>
            {/* Stats Cards */}
            <Row gutter={16} style={{ marginBottom: 24 }}>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="Tổng số banner"
                            value={stats.total}
                            prefix={<PictureOutlined />}
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="Đang hoạt động"
                            value={stats.active}
                            valueStyle={{ color: "#3f8600" }}
                            prefix={<CheckCircleOutlined />}
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="Đã vô hiệu"
                            value={stats.inactive}
                            valueStyle={{ color: "#cf1322" }}
                            prefix={<CloseCircleOutlined />}
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="Đã hết hạn"
                            value={stats.expired}
                            valueStyle={{ color: "#8c8c8c" }}
                            prefix={<CalendarOutlined />}
                        />
                    </Card>
                </Col>
            </Row>

            {/* Table */}
            <Card
                title={
                    <div>
                        <div>Quản lý Banner</div>
                        <div style={{ fontSize: '14px', color: '#666', fontWeight: 'normal' }}>
                            {user?.role === 'employee' ? 'Nhân viên' : 'Admin'} - Quản lý banner quảng cáo
                        </div>
                    </div>
                }
                extra={
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={handleCreate}
                    >
                        Thêm Banner
                    </Button>
                }
            >
                <Table
                    columns={columns}
                    dataSource={banners}
                    rowKey="_id"
                    loading={loading}
                    pagination={{
                        ...pagination,
                        showSizeChanger: true,
                        showQuickJumper: true,
                        showTotal: (total, range) =>
                            `${range[0]}-${range[1]} của ${total} banner`
                    }}
                    onChange={(pagination) => setPagination(pagination)}
                />
            </Card>

            {/* Modal */}
            <Modal
                title={editingBanner ? "Chỉnh sửa Banner" : "Thêm Banner mới"}
                open={modalVisible}
                onCancel={() => {
                    setModalVisible(false);
                    setSelectedFile(null);
                }}
                footer={null}
                width={600}
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSubmit}
                    initialValues={{
                        order: 0,
                        is_active: true
                    }}
                >
                    <Form.Item
                        name="title"
                        label="Tiêu đề"
                        rules={[{ required: true, message: "Vui lòng nhập tiêu đề!" }]}
                    >
                        <Input placeholder="Nhập tiêu đề banner" />
                    </Form.Item>

                    <Form.Item
                        name="description"
                        label="Mô tả"
                    >
                        <TextArea
                            rows={3}
                            placeholder="Nhập mô tả banner (tùy chọn)"
                        />
                    </Form.Item>

                    <Form.Item
                        name="image"
                        label="Hình ảnh"
                        rules={[
                            {
                                validator: (_, value) => {
                                    if (!editingBanner && !selectedFile) {
                                        return Promise.reject(new Error('Vui lòng tải lên hình ảnh!'));
                                    }
                                    return Promise.resolve();
                                }
                            }
                        ]}
                    >
                        <UploadImage
                            onFileSelect={(file) => {
                                setSelectedFile(file);
                                if (file) {
                                    form.setFieldsValue({ image: file.name });
                                } else {
                                    form.setFieldsValue({ image: undefined });
                                }
                            }}
                            initImage={editingBanner ? editingBanner.image_url : null}
                        />
                    </Form.Item>

                    <Form.Item
                        name="link_url"
                        label="URL liên kết"
                    >
                        <Input placeholder="Nhập URL liên kết (tùy chọn)" />
                    </Form.Item>

                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item
                                name="order"
                                label="Thứ tự hiển thị"
                                rules={[{ required: true, message: "Vui lòng nhập thứ tự!" }]}
                            >
                                <InputNumber
                                    min={0}
                                    style={{ width: "100%" }}
                                    placeholder="Thứ tự"
                                />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="is_active"
                                label="Trạng thái"
                                valuePropName="checked"
                            >
                                <Switch
                                    checkedChildren="Hoạt động"
                                    unCheckedChildren="Vô hiệu"
                                />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item
                                name="start_date"
                                label="Ngày bắt đầu"
                            >
                                <DatePicker
                                    style={{ width: "100%" }}
                                    placeholder="Chọn ngày bắt đầu"
                                    showTime
                                />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="end_date"
                                label="Ngày kết thúc"
                            >
                                <DatePicker
                                    style={{ width: "100%" }}
                                    placeholder="Chọn ngày kết thúc"
                                    showTime
                                />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
                        <Space>
                            <Button onClick={() => {
                                setModalVisible(false);
                                setSelectedFile(null);
                            }}>
                                Hủy
                            </Button>
                            <Button type="primary" htmlType="submit">
                                {editingBanner ? "Cập nhật" : "Thêm mới"}
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
        </Layout>
    );
};

export default BannerManagementPage;
