import React, { useState, useEffect } from "react";
import { 
    Table, 
    Radio, 
    Button, 
    Input, 
    message, 
    Card, 
    Space, 
    Divider,
    Typography,
    Row,
    Col,
    Image,
    Modal,
    Form,
    Select,
    Dropdown,
    Alert
} from "antd";
import { EditOutlined, PlusOutlined, ArrowLeftOutlined, UserOutlined } from "@ant-design/icons";
import { useNavigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import CartIcon from "../../components/CartIcon";
import CouponInput from "../../components/CouponInput";
import { getPaymentMethodText } from "../../utils/statusUtils";

const { TextArea } = Input;
const { Title, Text } = Typography;
const { Option } = Select;

const OrderPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useSelector((state) => state.user);
    const [loading, setLoading] = useState(false);
    const [addressModalVisible, setAddressModalVisible] = useState(false);
    const [editAddressModalVisible, setEditAddressModalVisible] = useState(false);
    const [editingAddress, setEditingAddress] = useState(null);
    const [addressForm] = Form.useForm();
    const [editAddressForm] = Form.useForm();
    const [orderData, setOrderData] = useState({
        products: [],
        addresses: [],
        selectedAddress: null,
        shippingMethod: "standard",
        paymentMethod: "vnpay",
        note: "",
        totalProductPrice: 0,
        shippingFee: 20000,
        totalPayment: 0,
        coupon: null,
        discountAmount: 0
    });

    // Lấy dữ liệu từ cart hoặc từ location state
    useEffect(() => {
        const cartItems = location.state?.cartItems || [];
        const totalPrice = cartItems.reduce((sum, item) => {
            const price = item.price || 0;
            const quantity = item.quantity || 0;
            return sum + (price * quantity);
        }, 0);
        
        // Tính phí vận chuyển ban đầu (tiêu chuẩn)
        let initialShippingFee = 20000;
        if (totalPrice >= 200000) {
            initialShippingFee = 0;
        }
        
        setOrderData(prev => ({
            ...prev,
            products: cartItems,
            totalProductPrice: totalPrice,
            shippingMethod: "standard", // Mặc định là tiêu chuẩn
            shippingFee: initialShippingFee,
            totalPayment: totalPrice + initialShippingFee - prev.discountAmount
        }));

        // Lấy danh sách địa chỉ của user
        fetchUserAddresses();
    }, [location.state]);

    // Tính toán lại totalPayment khi có thay đổi về coupon hoặc discount
    useEffect(() => {
        // Tính phí vận chuyển dựa trên tổng tiền sau khi áp dụng coupon và phương thức vận chuyển
        let newShippingFee = 20000;
        const totalProductPrice = orderData.totalProductPrice || 0;
        const discountAmount = orderData.discountAmount || 0;
        const totalAfterDiscount = totalProductPrice - discountAmount;
        
        if (orderData.shippingMethod === "express") {
            newShippingFee = 50000; // Phí vận chuyển nhanh
        } else {
            // Phí vận chuyển tiêu chuẩn
            if (totalAfterDiscount >= 200000) {
                newShippingFee = 0; // Miễn phí vận chuyển
            }
        }

        // Tính tổng thanh toán cuối cùng
        const finalTotal = Math.max(0, totalProductPrice + newShippingFee - discountAmount);
        
        setOrderData(prev => ({
            ...prev,
            shippingFee: newShippingFee,
            totalPayment: finalTotal
        }));
    }, [orderData.totalProductPrice, orderData.discountAmount, orderData.shippingMethod]);

    // Kiểm tra tồn kho khi component mount
    useEffect(() => {
        if (orderData.products.length > 0) {
            checkInventoryOnMount();
        }
    }, [orderData.products]);

    const checkInventoryOnMount = async () => {
        try {
            const token = localStorage.getItem("token");
            if (!token) return;

            const bookIds = orderData.products.map(item => item._id);
            
            const response = await axios.post(
                "http://localhost:8080/api/v1/user/check-inventory",
                { bookIds },
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                const inventoryData = response.data.data;
                const insufficientItems = [];

                for (const product of orderData.products) {
                    const bookInventory = inventoryData.find(item => item._id === product._id);
                    const requestedQuantity = product.quantity || 0;
                    if (bookInventory && bookInventory.quantity < requestedQuantity) {
                        insufficientItems.push({
                            name: product.name || 'Không có tên',
                            requested: requestedQuantity,
                            available: bookInventory.quantity
                        });
                    }
                }

                if (insufficientItems.length > 0) {
                    const warningMessage = insufficientItems.map(item => 
                        `"${item.name}": yêu cầu ${item.requested} cuốn, chỉ còn ${item.available} cuốn trong kho`
                    ).join('\n');
                    
                    message.warning(`Cảnh báo: Một số sản phẩm không đủ số lượng trong kho:\n${warningMessage}`);
                }
            }
        } catch (error) {
            console.error("Lỗi khi kiểm tra tồn kho:", error);
        }
    };

    const fetchUserAddresses = async () => {
        try {
            const token = localStorage.getItem("token");
            if (!token) {
                message.error("Vui lòng đăng nhập để tiếp tục!");
                navigate('/login');
                return;
            }

            const response = await axios.get("http://localhost:8080/api/v1/user/addresses", {
                headers: { Authorization: `Bearer ${token}` }
            });
            
            if (response.data.success) {
                const addresses = response.data.data;
                setOrderData(prev => ({
                    ...prev,
                    addresses,
                    selectedAddress: addresses.length > 0 ? addresses[0]._id : null
                }));
            }
        } catch (error) {
            console.error("Lỗi khi lấy địa chỉ:", error);
            if (error.response?.status === 401) {
                message.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!");
                navigate('/login');
            } else {
                message.error("Không thể tải danh sách địa chỉ!");
            }
        }
    };

    // Cột cho bảng sản phẩm
    const productColumns = [
        {
            title: "Sản phẩm",
            key: "image",
            width: 100,
            render: (_, record) => (
                <Image
                    src={record.image || '/placeholder-image.png'}
                    alt={record.name || 'Sản phẩm'}
                    width={60}
                    height={80}
                    style={{ objectFit: "cover" }}
                    fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMIAAADDCAYAAADQvc6UAAABRWlDQ1BJQ0MgUHJvZmlsZQAAKJFjYGASSSwoyGFhYGDIzSspCnJ3UoiIjFJgf8LAwSDCIMogwMCcmFxc4BgQ4ANUwgCjUcG3awyMIPqyLsis7PPOq3QdDFcvjV3jOD1boQVTPQrgSkktTgbSf4A4LbmgqISBgTEFyFYuLykAsTuAbJEioKOA7DkgdjqEvQHEToKwj4DVhAQ5A9k3gGyB5IxEoBmML4BsnSQk8XQkNtReEOBxcfXxUQg1Mjc0dyHgXNJBSWpFCYh2zi+oLMpMzyhRcASGUqqCZ16yno6CkYGRAQMDKMwhqj/fAIcloxgHQqxAjIHBEugw5sUIsSQpBobtQPdLciLEVJYzMPBHMDBsayhILEqEO4DxG0txmrERhM29nYGBddr//5/DGRjYNRkY/l7////39v///y4Dmn+LgeHANwDrkl1AuO+pmgAAADhlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAAqACAAQAAAABAAAAwqADAAQAAAABAAAAwwAAAAD9b/HnAAAHlklEQVR4Ae3dP3Ik1RnG4W+FgYxN"
                />
            ),
        },
        {
            title: "Tên sản phẩm",
            dataIndex: "name",
            key: "name",
            render: (text) => <Text strong>{text || 'Không có tên'}</Text>,
        },
        {
            title: "Đơn giá",
            dataIndex: "price",
            key: "price",
            render: (price) => (
                <Text strong style={{ color: '#1890ff' }}>
                    {formatCurrency(price || 0)}
                </Text>
            ),
        },
        {
            title: "Số lượng",
            dataIndex: "quantity",
            key: "quantity",
            render: (quantity) => (
                <Text style={{ fontWeight: '500' }}>{quantity || 0}</Text>
            ),
        },
        {
            title: "Thành tiền",
            key: "subtotal",
            render: (_, record) => {
                const subtotal = (record.price || 0) * (record.quantity || 0);
                return (
                    <Text strong style={{ color: '#52c41a', fontSize: '14px' }}>
                        {formatCurrency(subtotal)}
                    </Text>
                );
            },
        },
    ];

    const handleAddressChange = (addressId) => {
        setOrderData(prev => ({
            ...prev,
            selectedAddress: addressId
        }));
    };

    const handleShippingMethodChange = (method) => {
        // Tính phí vận chuyển dựa trên phương thức và tổng tiền sau khi áp dụng coupon
        let newShippingFee = 20000;
        const totalProductPrice = orderData.totalProductPrice || 0;
        const discountAmount = orderData.discountAmount || 0;
        const totalAfterDiscount = totalProductPrice - discountAmount;
        
        if (method === "express") {
            newShippingFee = 50000; // Phí vận chuyển nhanh
        } else {
            // Phí vận chuyển tiêu chuẩn
            if (totalAfterDiscount >= 200000) {
                newShippingFee = 0; // Miễn phí vận chuyển
            }
        }
        
        setOrderData(prev => ({
            ...prev,
            shippingMethod: method,
            shippingFee: newShippingFee
        }));
    };

    const handlePaymentMethodChange = (method) => {
        setOrderData(prev => ({
            ...prev,
            paymentMethod: method
        }));
    };

    const handleNoteChange = (e) => {
        setOrderData(prev => ({ ...prev, note: e.target.value }));
    };

    const handleCouponApplied = (couponData) => {
        console.log("Coupon applied:", couponData);
        setOrderData(prev => ({
            ...prev,
            coupon: couponData.coupon,
            discountAmount: couponData.discount_amount
        }));
        
        // Hiển thị thông báo thành công
        message.success(`Áp dụng mã giảm giá ${couponData.coupon.coupon_code} thành công!`);
    };

    const handleCouponRemoved = () => {
        setOrderData(prev => ({
            ...prev,
            coupon: null,
            discountAmount: 0
        }));
        
        // Hiển thị thông báo
        message.info("Đã xóa mã giảm giá");
    };

    const handlePlaceOrder = async () => {
        if (!orderData.selectedAddress) {
            message.error("Vui lòng chọn địa chỉ giao hàng!");
            return;
        }

        if (orderData.products.length === 0) {
            message.error("Không có sản phẩm nào để đặt hàng!");
            return;
        }

        // Kiểm tra tồn kho trước khi đặt hàng
        try {
            const token = localStorage.getItem("token");
            const bookIds = orderData.products.map(item => item._id);
            
            const response = await axios.post(
                "http://localhost:8080/api/v1/user/check-inventory",
                { bookIds },
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                const inventoryData = response.data.data;
                const insufficientItems = [];

                for (const product of orderData.products) {
                    const bookInventory = inventoryData.find(item => item._id === product._id);
                    if (bookInventory && bookInventory.quantity < product.quantity) {
                        insufficientItems.push({
                            name: product.name,
                            requested: product.quantity,
                            available: bookInventory.quantity
                        });
                    }
                }

                if (insufficientItems.length > 0) {
                    const errorMessage = insufficientItems.map(item => 
                        `"${item.name}": yêu cầu ${item.requested} cuốn, chỉ còn ${item.available} cuốn trong kho`
                    ).join('\n');
                    
                    message.error(`Một số sản phẩm không đủ số lượng trong kho:\n${errorMessage}`);
                    return;
                }
            }
        } catch (error) {
            console.error("Lỗi khi kiểm tra tồn kho:", error);
            // Nếu không thể kiểm tra tồn kho, vẫn tiếp tục đặt hàng
            // Backend sẽ kiểm tra lại
        }

        // Kiểm tra coupon trước khi đặt hàng
        if (orderData.coupon && orderData.discountAmount > 0) {
            try {
                const token = localStorage.getItem("token");
                const response = await axios.post(
                    "http://localhost:8080/api/v1/coupons/validate",
                    {
                        coupon_code: orderData.coupon.coupon_code,
                        order_amount: orderData.totalProductPrice || 0,
                        book_ids: orderData.products.map(item => item._id)
                    },
                    {
                        headers: { Authorization: `Bearer ${token}` }
                    }
                );

                if (!response.data.success) {
                    message.error("Mã giảm giá không còn hợp lệ. Vui lòng kiểm tra lại!");
                    return;
                }
            } catch (error) {
                message.error("Không thể kiểm tra mã giảm giá. Vui lòng thử lại!");
                return;
            }
        }

        // Nếu là VNPay, hiện thông báo hỏi có thanh toán bây giờ không
        if (orderData.paymentMethod === "vnpay") {
            Modal.confirm({
                title: 'Xác nhận đặt hàng',
                content: (
                    <div>
                        <p>Bạn đã chọn thanh toán qua VNPay.</p>
                        <p>Bạn có muốn thanh toán ngay bây giờ không?</p>
                        <div style={{ 
                            backgroundColor: '#f6ffed', 
                            padding: '12px', 
                            borderRadius: '6px',
                            border: '1px solid #b7eb8f',
                            marginTop: '12px'
                        }}>
                            <p style={{ margin: 0, fontWeight: '500' }}>
                                Tổng thanh toán: <span style={{ color: '#1890ff', fontSize: '16px' }}>
                                    {formatCurrency(calculateTotalPayment())}
                                </span>
                            </p>
                        </div>
                        <div style={{ 
                            backgroundColor: '#e6f7ff', 
                            padding: '8px', 
                            borderRadius: '4px',
                            border: '1px solid #91d5ff',
                            marginTop: '8px'
                        }}>
                            <p style={{ margin: 0, fontSize: '12px', color: '#1890ff' }}>
                                💡 <strong>Lưu ý:</strong> Nếu chọn "Chỉ đặt hàng", bạn có thể thanh toán sau trong phần "Đơn hàng của tôi"
                            </p>
                        </div>
                    </div>
                ),
                okText: 'Thanh toán ngay',
                cancelText: 'Chỉ đặt hàng',
                onOk: () => {
                    // Thanh toán ngay
                    placeOrderAndRedirectToPayment();
                },
                onCancel: () => {
                    // Chỉ đặt hàng, không thanh toán
                    placeOrderOnly();
                }
            });
        } else {
            // Nếu không phải VNPay, đặt hàng bình thường
            placeOrderOnly();
        }
    };

    // Hàm đặt hàng và chuyển đến trang thanh toán
    const placeOrderAndRedirectToPayment = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            if (!token) {
                message.error("Vui lòng đăng nhập để đặt hàng!");
                navigate('/login');
                return;
            }

            const orderPayload = {
                address: orderData.selectedAddress,
                payment_method: orderData.paymentMethod,
                shipping_method: orderData.shippingMethod,
                note: orderData.note,
                products: orderData.products.map(item => ({
                    book: item._id,
                    quantity: item.quantity || 0,
                    price: item.price || 0
                })),
                total_price: orderData.totalProductPrice || 0,
                shipping_fee: orderData.shippingFee || 0,
                total_payment: orderData.totalPayment || 0,
                coupon_id: orderData.coupon?._id || null,
                discount_amount: orderData.discountAmount || 0
            };

            console.log("Gửi dữ liệu đơn hàng:", orderPayload);

            const response = await axios.post(
                "http://localhost:8080/api/v1/user/orders",
                orderPayload,
                {
                    headers: { 
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            console.log("Response từ server:", response.data);

            if (response.data.success) {
                message.success("Đặt hàng thành công! Vui lòng thanh toán để hoàn tất đơn hàng.");
                
                // Chuẩn bị dữ liệu đơn hàng để truyền đến trang thanh toán
                const orderDataForPayment = {
                    _id: response.data.data.order._id,
                    order_total_price: response.data.data.order.order_total_price,
                    order_shipping_fee: response.data.data.order.order_shipping_fee,
                    order_order_date: response.data.data.order.order_order_date,
                    order_status: {
                        order_status_name: "pending"
                    },
                    payment_method: orderData.paymentMethod,
                    products: orderData.products,
                    address: orderData.selectedAddress,
                    shipping_method: orderData.shippingMethod,
                    note: orderData.note,
                    order_discount_amount: orderData.discountAmount || 0
                };
                
                navigate("/user/payment", { 
                    state: { orderData: orderDataForPayment } 
                });
            } else {
                message.error(response.data.message || "Có lỗi xảy ra khi đặt hàng!");
            }
        } catch (error) {
            console.error("Lỗi khi đặt hàng:", error);
            if (error.response?.data?.message) {
                message.error(error.response.data.message);
            } else if (error.response?.status === 401) {
                message.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!");
                navigate('/login');
            } else {
                message.error("Có lỗi xảy ra khi đặt hàng!");
            }
        } finally {
            setLoading(false);
        }
    };

    // Hàm chỉ đặt hàng, không thanh toán
    const placeOrderOnly = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            if (!token) {
                message.error("Vui lòng đăng nhập để đặt hàng!");
                navigate('/login');
                return;
            }

            const orderPayload = {
                address: orderData.selectedAddress,
                payment_method: orderData.paymentMethod,
                shipping_method: orderData.shippingMethod,
                note: orderData.note,
                products: orderData.products.map(item => ({
                    book: item._id,
                    quantity: item.quantity || 0,
                    price: item.price || 0
                })),
                total_price: orderData.totalProductPrice || 0,
                shipping_fee: orderData.shippingFee || 0,
                total_payment: orderData.totalPayment || 0,
                coupon_id: orderData.coupon?._id || null,
                discount_amount: orderData.discountAmount || 0
            };

            console.log("Gửi dữ liệu đơn hàng:", orderPayload);

            const response = await axios.post(
                "http://localhost:8080/api/v1/user/orders",
                orderPayload,
                {
                    headers: { 
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            console.log("Response từ server:", response.data);

            if (response.data.success) {
                if (orderData.paymentMethod === "cod") {
                    // Nếu là COD, hiển thị thông báo thành công và chuyển về trang chủ
                    message.success("Đặt hàng thành công! Vui lòng chờ xác nhận từ admin.");
                    navigate("/home");
                } else if (orderData.paymentMethod === "vnpay") {
                    // Nếu là VNPay, chuyển đến trang đơn hàng của tôi
                    message.success("Đặt hàng thành công! Bạn có thể thanh toán sau trong phần 'Đơn hàng của tôi'.");
                    navigate("/user/orders");
                }
            } else {
                message.error(response.data.message || "Có lỗi xảy ra khi đặt hàng!");
            }
        } catch (error) {
            console.error("Lỗi khi đặt hàng:", error);
            if (error.response?.data?.message) {
                message.error(error.response.data.message);
            } else if (error.response?.status === 401) {
                message.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!");
                navigate('/login');
            } else {
                message.error("Có lỗi xảy ra khi đặt hàng!");
            }
        } finally {
            setLoading(false);
        }
    };

    const formatAddress = (address) => {
        return `${address.address_detail}, ${address.address_ward_name}, ${address.address_district_name}, ${address.address_province_name}`;
    };

    const handleAddAddress = () => {
        setAddressModalVisible(true);
    };

    const handleEditAddress = (address) => {
        setEditingAddress(address);
        editAddressForm.setFieldsValue({
            address_province_name: address.address_province_name,
            address_district_name: address.address_district_name,
            address_ward_name: address.address_ward_name,
            address_detail: address.address_detail,
        });
        setEditAddressModalVisible(true);
    };

    const handleAddressSubmit = async (values) => {
        try {
            const token = localStorage.getItem("token");
            if (!token) {
                message.error("Vui lòng đăng nhập để thêm địa chỉ!");
                navigate('/login');
                return;
            }

            console.log("Gửi dữ liệu địa chỉ:", values);

            const response = await axios.post(
                "http://localhost:8080/api/v1/user/addresses",
                values,
                {
                    headers: { 
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            console.log("Response từ server:", response.data);

            if (response.data.success) {
                message.success("Thêm địa chỉ thành công!");
                setAddressModalVisible(false);
                addressForm.resetFields();
                fetchUserAddresses(); // Refresh addresses
            } else {
                message.error(response.data.message || "Không thể thêm địa chỉ!");
            }
        } catch (error) {
            console.error("Lỗi khi thêm địa chỉ:", error);
            if (error.response?.data?.message) {
                message.error(error.response.data.message);
            } else if (error.response?.status === 401) {
                message.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!");
                navigate('/login');
            } else {
                message.error("Không thể thêm địa chỉ!");
            }
        }
    };

    const handleSetDefaultAddress = async (addressId) => {
        try {
            const token = localStorage.getItem("token");
            if (!token) {
                message.error("Vui lòng đăng nhập để thực hiện thao tác này!");
                navigate('/login');
                return;
            }

            const response = await axios.patch(
                `http://localhost:8080/api/v1/user/addresses/${addressId}/default`,
                {},
                {
                    headers: { 
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (response.data.success) {
                message.success("Đã đặt địa chỉ làm mặc định!");
                fetchUserAddresses(); // Refresh addresses
            } else {
                message.error(response.data.message || "Không thể đặt địa chỉ mặc định!");
            }
        } catch (error) {
            console.error("Lỗi khi đặt địa chỉ mặc định:", error);
            if (error.response?.data?.message) {
                message.error(error.response.data.message);
            } else if (error.response?.status === 401) {
                message.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!");
                navigate('/login');
            } else {
                message.error("Không thể đặt địa chỉ mặc định!");
            }
        }
    };

    const handleEditAddressSubmit = async (values) => {
        try {
            const token = localStorage.getItem("token");
            if (!token) {
                message.error("Vui lòng đăng nhập để cập nhật địa chỉ!");
                navigate('/login');
                return;
            }

            if (!editingAddress) {
                message.error("Không có địa chỉ để cập nhật!");
                return;
            }

            console.log("Gửi dữ liệu cập nhật địa chỉ:", values);

            const response = await axios.put(
                `http://localhost:8080/api/v1/user/addresses/${editingAddress._id}`,
                values,
                {
                    headers: { 
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            console.log("Response từ server:", response.data);

            if (response.data.success) {
                message.success("Cập nhật địa chỉ thành công!");
                setEditAddressModalVisible(false);
                setEditingAddress(null);
                editAddressForm.resetFields();
                fetchUserAddresses(); // Refresh addresses
            } else {
                message.error(response.data.message || "Không thể cập nhật địa chỉ!");
            }
        } catch (error) {
            console.error("Lỗi khi cập nhật địa chỉ:", error);
            if (error.response?.data?.message) {
                message.error(error.response.data.message);
            } else if (error.response?.status === 401) {
                message.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!");
                navigate('/login');
            } else {
                message.error("Không thể cập nhật địa chỉ!");
            }
        }
    };

    const handleLogout = () => {
        localStorage.clear();
        navigate('/login');
        message.success('Đã đăng xuất thành công!');
    };

    // Helper function để format tiền
    const formatCurrency = (amount) => {
        if (amount === undefined || amount === null || isNaN(amount)) {
            return "0 ₫";
        }
        return amount.toLocaleString("vi-VN") + " ₫";
    };

    // Helper function để tính tổng tiền thanh toán
    const calculateTotalPayment = () => {
        const totalProductPrice = orderData.totalProductPrice || 0;
        const shippingFee = orderData.shippingFee || 0;
        const discountAmount = orderData.discountAmount || 0;
        return totalProductPrice + shippingFee - discountAmount;
    };

    // Helper function để kiểm tra có được miễn phí vận chuyển không
    const isFreeShipping = () => {
        const totalProductPrice = orderData.totalProductPrice || 0;
        return orderData.shippingMethod === "standard" && totalProductPrice >= 200000;
    };

    const userMenuItems = [
        {
            key: 'profile',
            label: 'Thông tin cá nhân',
            onClick: () => navigate('/user/profile')
        },
        {
            key: 'orders',
            label: 'Đơn hàng của tôi',
            onClick: () => navigate('/user/orders')
        },
        {
            type: 'divider'
        },
        {
            key: 'logout',
            label: 'Đăng xuất',
            onClick: handleLogout
        }
    ];

    return (
        <>
            {/* Header */}
            <header className="bg-white shadow px-4 py-3 d-flex justify-content-between align-items-center position-sticky top-0 z-3">
                <h1 className="fs-3 fw-bold text-success">NHÀ SÁCH ONLINE</h1>
                <nav className="d-flex align-items-center gap-3 text-secondary fw-medium">
                    <a href="/home" className="text-decoration-none text-reset" style={{ cursor: "pointer" }}>Trang chủ</a>
                    <a href="/products" className="text-decoration-none text-reset" style={{ cursor: "pointer" }}>Sản phẩm</a>
                    <CartIcon />
                    {user ? (
                        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                            <div style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
                                <UserOutlined style={{ fontSize: 20, color: "inherit" }} />
                                <span>{user.name}</span>
                            </div>
                        </Dropdown>
                    ) : (
                        <Button type="default" onClick={() => navigate('/login')}>Đăng nhập</Button>
                    )}
                </nav>
            </header>

            {/* Main content */}
            <div className="container mt-4">
                {/* Breadcrumb */}
                <div className="mb-3">
                    <Button 
                        type="link" 
                        icon={<ArrowLeftOutlined />} 
                        onClick={() => navigate(-1)}
                        className="p-0"
                    >
                        Quay lại
                    </Button>
                </div>

                <Title level={2} className="text-center mb-4">ĐẶT HÀNG</Title>

                <Row gutter={[24, 24]}>
                    <Col xs={24} lg={16}>
                        {/* Thông tin sản phẩm */}
                        <Card title="Thông tin sản phẩm" className="mb-4">
                            <Table
                                columns={productColumns}
                                dataSource={orderData.products}
                                pagination={false}
                                rowKey="_id"
                                size="small"
                            />
                        </Card>

                        {/* Thông tin địa chỉ */}
                        <Card title="Thông tin địa chỉ" className="mb-4">
                            <Space direction="vertical" style={{ width: "100%" }}>
                                {orderData.addresses.map((address) => (
                                    <div key={address._id} className="border rounded p-3">
                                        <Radio
                                            checked={orderData.selectedAddress === address._id}
                                            onChange={() => handleAddressChange(address._id)}
                                        >
                                            <div className="d-flex justify-content-between align-items-center">
                                                <div>
                                                    <Text strong>
                                                        {address.user?.name || 'Không có tên'} - {address.user?.phone || 'Không có số điện thoại'}
                                                    </Text>
                                                    <br />
                                                    <Text>{formatAddress(address)}</Text>
                                                </div>
                                                <Space>
                                                    {address.isDefault ? (
                                                        <Button size="small" type="primary" ghost>
                                                            Mặc định
                                                        </Button>
                                                    ) : (
                                                        <Button 
                                                            size="small" 
                                                            type="default"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleSetDefaultAddress(address._id);
                                                            }}
                                                        >
                                                            Đặt mặc định
                                                        </Button>
                                                    )}
                                                    <Button 
                                                        size="small" 
                                                        icon={<EditOutlined />} 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleEditAddress(address);
                                                        }}
                                                    />
                                                </Space>
                                            </div>
                                        </Radio>
                                    </div>
                                ))}
                                <Button icon={<PlusOutlined />} type="dashed" block onClick={handleAddAddress}>
                                    Thêm địa chỉ
                                </Button>
                            </Space>
                        </Card>

                        {/* Phương thức vận chuyển */}
                        <Card title="Phương thức vận chuyển" className="mb-4">
                            <Radio.Group
                                value={orderData.shippingMethod}
                                onChange={(e) => handleShippingMethodChange(e.target.value)}
                            >
                                <Space direction="vertical">
                                    <Radio value="standard">
                                        Giao hàng tiêu chuẩn 
                                        {orderData.shippingMethod === "standard" && orderData.shippingFee === 0 && (
                                            <span className="text-success ml-2">(Miễn phí)</span>
                                        )}
                                        {orderData.shippingMethod === "standard" && orderData.shippingFee > 0 && (
                                            <span className="text-secondary ml-2">({formatCurrency(orderData.shippingFee)})</span>
                                        )}
                                    </Radio>
                                    <Radio value="express">
                                        Giao hàng nhanh 
                                        <span className="text-secondary ml-2">(50.000 ₫)</span>
                                    </Radio>
                                </Space>
                            </Radio.Group>
                        </Card>

                        {/* Phương thức thanh toán */}
                        <Card title="Phương thức thanh toán" className="mb-4">
                            <Radio.Group
                                value={orderData.paymentMethod}
                                onChange={(e) => handlePaymentMethodChange(e.target.value)}
                            >
                                <Space direction="vertical">
                                    <Radio value="cod">{getPaymentMethodText("cod")}</Radio>
                                    <Radio value="vnpay">{getPaymentMethodText("vnpay")}</Radio>
                                </Space>
                            </Radio.Group>
                        </Card>

                        {/* Ghi chú */}
                        <Card title="Ghi chú" className="mb-4">
                            <TextArea
                                rows={4}
                                placeholder="Lời nhắn cho shop..."
                                value={orderData.note}
                                onChange={handleNoteChange}
                            />
                        </Card>

                        {/* Mã giảm giá */}
                        <Card title="Mã giảm giá" className="mb-4">
                            <CouponInput
                                orderAmount={orderData.totalProductPrice}
                                bookIds={orderData.products.map(item => item._id)}
                                onCouponApplied={handleCouponApplied}
                                onCouponRemoved={handleCouponRemoved}
                            />
                            
                            {/* Hiển thị thông tin coupon đã áp dụng */}
                            {orderData.coupon && (
                                <div style={{ marginTop: 8 }}>
                                    <Alert
                                        message={`Mã giảm giá: ${orderData.coupon.coupon_code}`}
                                        description={`${orderData.coupon.coupon_name} - Giảm ${formatCurrency(orderData.discountAmount)}`}
                                        type="success"
                                        showIcon
                                        closable
                                        onClose={handleCouponRemoved}
                                    />
                                </div>
                            )}
                        </Card>
                    </Col>

                    <Col xs={24} lg={8}>
                        {/* Chi tiết thanh toán */}
                        <Card title="Chi tiết thanh toán" className="sticky-top">
                            <Space direction="vertical" style={{ width: "100%" }}>
                                {/* Tổng tiền hàng */}
                                <div className="d-flex justify-content-between">
                                    <Text>Tổng tiền hàng:</Text>
                                    <Text strong>{formatCurrency(orderData.totalProductPrice || 0)}</Text>
                                </div>
                                
                                {/* Phí vận chuyển */}
                                <div className="d-flex justify-content-between">
                                    <Text>Phí vận chuyển:</Text>
                                    <Text>
                                        {orderData.shippingFee === 0 ? (
                                            <span className="text-success">Miễn phí</span>
                                        ) : (
                                            formatCurrency(orderData.shippingFee || 0)
                                        )}
                                    </Text>
                                </div>
                                
                                {/* Giảm giá từ coupon */}
                                {orderData.discountAmount > 0 && (
                                    <>
                                        <div className="d-flex justify-content-between">
                                            <Text>Giảm giá:</Text>
                                            <Text type="danger">-{formatCurrency(orderData.discountAmount || 0)}</Text>
                                        </div>
                                        {orderData.coupon && (
                                            <div className="d-flex justify-content-between">
                                                <Text type="secondary" style={{ fontSize: '12px' }}>
                                                    Mã: {orderData.coupon.coupon_code}
                                                </Text>
                                            </div>
                                        )}
                                    </>
                                )}
                                
                                <Divider />
                                
                                {/* Tổng thanh toán */}
                                <div className="d-flex justify-content-between">
                                    <Text strong>Tổng thanh toán:</Text>
                                    <Text strong style={{ fontSize: "18px", color: "#1890ff" }}>
                                        {formatCurrency(calculateTotalPayment())}
                                    </Text>
                                </div>
                                
                                {/* Hiển thị thông tin tiết kiệm */}
                                {orderData.discountAmount > 0 && (
                                    <div style={{ 
                                        backgroundColor: '#f6ffed', 
                                        padding: '12px', 
                                        borderRadius: '6px',
                                        border: '1px solid #b7eb8f',
                                        textAlign: 'center'
                                    }}>
                                        <Text type="success" style={{ fontSize: '14px', fontWeight: '500' }}>
                                            🎉 Bạn đã tiết kiệm được {formatCurrency(orderData.discountAmount || 0)}
                                        </Text>
                                        {orderData.coupon && (
                                            <div style={{ marginTop: '4px' }}>
                                                <Text type="secondary" style={{ fontSize: '12px' }}>
                                                    từ mã giảm giá {orderData.coupon.coupon_code}
                                                </Text>
                                            </div>
                                        )}
                                    </div>
                                )}
                                
                                {/* Thông tin phí vận chuyển */}
                                {isFreeShipping() && (
                                    <div style={{ 
                                        backgroundColor: '#e6f7ff', 
                                        padding: '8px', 
                                        borderRadius: '4px',
                                        border: '1px solid #91d5ff',
                                        textAlign: 'center'
                                    }}>
                                        <Text type="info" style={{ fontSize: '12px' }}>
                                            🚚 Miễn phí vận chuyển cho đơn hàng từ 200.000 ₫
                                        </Text>
                                    </div>
                                )}
                                
                                <Button
                                    type="primary"
                                    size="large"
                                    block
                                    loading={loading}
                                    onClick={handlePlaceOrder}
                                    style={{ marginTop: '16px' }}
                                >
                                    Đặt hàng
                                </Button>
                            </Space>
                        </Card>
                    </Col>
                </Row>
            </div>

            {/* Modal thêm địa chỉ */}
            <Modal
                title="Thêm địa chỉ mới"
                open={addressModalVisible}
                onCancel={() => setAddressModalVisible(false)}
                footer={null}
            >
                                 <Form
                     form={addressForm}
                     layout="vertical"
                     onFinish={handleAddressSubmit}
                     onFinishFailed={(errorInfo) => {
                         console.log('Form validation failed:', errorInfo);
                         message.error('Vui lòng kiểm tra lại thông tin!');
                     }}
                 >
                    <Form.Item
                        name="address_province_name"
                        label="Tỉnh/Thành phố"
                        rules={[{ required: true, message: 'Vui lòng chọn tỉnh/thành phố!' }]}
                    >
                        <Select placeholder="Chọn tỉnh/thành phố">
                            <Option value="Hà Nội">Hà Nội</Option>
                            <Option value="Hồ Chí Minh">Hồ Chí Minh</Option>
                            <Option value="Đà Nẵng">Đà Nẵng</Option>
                            <Option value="Hải Phòng">Hải Phòng</Option>
                            <Option value="Cần Thơ">Cần Thơ</Option>
                        </Select>
                    </Form.Item>

                    <Form.Item
                        name="address_district_name"
                        label="Quận/Huyện"
                        rules={[{ required: true, message: 'Vui lòng chọn quận/huyện!' }]}
                    >
                        <Select placeholder="Chọn quận/huyện">
                            <Option value="Cầu Giấy">Cầu Giấy</Option>
                            <Option value="Đống Đa">Đống Đa</Option>
                            <Option value="Hai Bà Trưng">Hai Bà Trưng</Option>
                            <Option value="Quận 1">Quận 1</Option>
                            <Option value="Quận 2">Quận 2</Option>
                            <Option value="Quận Ninh Kiều">Quận Ninh Kiều</Option>
                            <Option value="Quận Bình Thủy">Quận Bình Thủy</Option>
                            <Option value="Quận Cái Răng">Quận Cái Răng</Option>
                            <Option value="Quận Ninh Kiều">Quận Ninh Kiều</Option>
                            <Option value="Quận Thốt Nốt">Quận Thốt Nốt</Option>
                            <Option value="Quận Vĩnh Thới">Quận Vĩnh Thới</Option>
                            <Option value="Quận Thới Lai">Quận Thới Lai</Option>
                        </Select>
                    </Form.Item>

                    <Form.Item
                        name="address_ward_name"
                        label="Phường/Xã"
                        rules={[{ required: true, message: 'Vui lòng chọn phường/xã!' }]}
                    >
                        <Select placeholder="Chọn phường/xã">
                            <Option value="Dịch Vọng">Dịch Vọng</Option>
                            <Option value="Láng Hạ">Láng Hạ</Option>
                            <Option value="Bến Nghé">Bến Nghé</Option>
                            <Option value="Thảo Điền">Thảo Điền</Option>
                            <Option value="Hưng Lợi">Hưng Lợi</Option>
                            <Option value="Thới Lai">Thới Lai</Option>
                        </Select>
                    </Form.Item>

                    <Form.Item
                        name="address_detail"
                        label="Địa chỉ chi tiết"
                        rules={[{ required: true, message: 'Vui lòng nhập địa chỉ chi tiết!' }]}
                    >
                        <TextArea rows={3} placeholder="Nhập địa chỉ chi tiết..." />
                    </Form.Item>

                    <Form.Item>
                        <Space>
                            <Button type="primary" htmlType="submit">
                                Thêm địa chỉ
                            </Button>
                            <Button onClick={() => setAddressModalVisible(false)}>
                                Hủy
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Modal>

            {/* Modal chỉnh sửa địa chỉ */}
            <Modal
                title="Chỉnh sửa địa chỉ"
                open={editAddressModalVisible}
                onCancel={() => {
                    setEditAddressModalVisible(false);
                    setEditingAddress(null);
                    editAddressForm.resetFields();
                }}
                footer={null}
            >
                <Form
                    form={editAddressForm}
                    layout="vertical"
                    onFinish={handleEditAddressSubmit}
                    onFinishFailed={(errorInfo) => {
                        console.log('Form validation failed:', errorInfo);
                        message.error('Vui lòng kiểm tra lại thông tin!');
                    }}
                >
                    <Form.Item
                        name="address_province_name"
                        label="Tỉnh/Thành phố"
                        rules={[{ required: true, message: 'Vui lòng chọn tỉnh/thành phố!' }]}
                    >
                        <Select placeholder="Chọn tỉnh/thành phố">
                            <Option value="Hà Nội">Hà Nội</Option>
                            <Option value="Hồ Chí Minh">Hồ Chí Minh</Option>
                            <Option value="Đà Nẵng">Đà Nẵng</Option>
                            <Option value="Hải Phòng">Hải Phòng</Option>
                            <Option value="Cần Thơ">Cần Thơ</Option>
                        </Select>
                    </Form.Item>

                    <Form.Item
                        name="address_district_name"
                        label="Quận/Huyện"
                        rules={[{ required: true, message: 'Vui lòng chọn quận/huyện!' }]}
                    >
                        <Select placeholder="Chọn quận/huyện">
                            <Option value="Cầu Giấy">Cầu Giấy</Option>
                            <Option value="Đống Đa">Đống Đa</Option>
                            <Option value="Hai Bà Trưng">Hai Bà Trưng</Option>
                            <Option value="Quận 1">Quận 1</Option>
                            <Option value="Quận 2">Quận 2</Option>
                            <Option value="Quận Ninh Kiều">Quận Ninh Kiều</Option>
                            <Option value="Quận Bình Thủy">Quận Bình Thủy</Option>
                            <Option value="Quận Cái Răng">Quận Cái Răng</Option>
                            <Option value="Quận Ninh Kiều">Quận Ninh Kiều</Option>
                            <Option value="Quận Thốt Nốt">Quận Thốt Nốt</Option>
                            <Option value="Quận Vĩnh Thới">Quận Vĩnh Thới</Option>
                            <Option value="Quận Thới Lai">Quận Thới Lai</Option>
                        </Select>
                    </Form.Item>

                    <Form.Item
                        name="address_ward_name"
                        label="Phường/Xã"
                        rules={[{ required: true, message: 'Vui lòng chọn phường/xã!' }]}
                    >
                        <Select placeholder="Chọn phường/xã">
                            <Option value="Dịch Vọng">Dịch Vọng</Option>
                            <Option value="Láng Hạ">Láng Hạ</Option>
                            <Option value="Bến Nghé">Bến Nghé</Option>
                            <Option value="Thảo Điền">Thảo Điền</Option>
                            <Option value="Hưng Lợi">Hưng Lợi</Option>
                            <Option value="Thới Lai">Thới Lai</Option>
                        </Select>
                    </Form.Item>

                    <Form.Item
                        name="address_detail"
                        label="Địa chỉ chi tiết"
                        rules={[{ required: true, message: 'Vui lòng nhập địa chỉ chi tiết!' }]}
                    >
                        <TextArea rows={3} placeholder="Nhập địa chỉ chi tiết..." />
                    </Form.Item>

                    <Form.Item>
                        <Space>
                            <Button type="primary" htmlType="submit">
                                Cập nhật địa chỉ
                            </Button>
                            <Button onClick={() => {
                                setEditAddressModalVisible(false);
                                setEditingAddress(null);
                                editAddressForm.resetFields();
                            }}>
                                Hủy
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Modal>
        </>
    );
};

export default OrderPage; 