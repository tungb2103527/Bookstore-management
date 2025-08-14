import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ShoppingCartOutlined } from "@ant-design/icons";
import { Badge } from "antd";
import axios from "axios";

const CartIcon = () => {
    const [cartCount, setCartCount] = useState(0);
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.user);

    useEffect(() => {
        if (user) {
            fetchCartCount();
        }
    }, [user]);

    // Refresh cart count when navigating to cart page
    useEffect(() => {
        const handleStorageChange = () => {
            if (user) {
                fetchCartCount();
            }
        };

        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, [user]);

    const fetchCartCount = async () => {
        try {
            const token = localStorage.getItem("token");
            if (!token) return;

            const response = await axios.post(
                "http://localhost:8080/api/v1/cart/get-cart",
                { userId: user._id },
                {
                    headers: { Authorization: `Bearer ${token}` }
                }
            );

            if (response.data.success) {
                const itemCount = response.data.data.items.length;
                setCartCount(itemCount);
            }
        } catch (error) {
            console.error("Lỗi khi lấy số lượng giỏ hàng:", error);
        }
    };

    const handleCartClick = () => {
        if (!user) {
            navigate('/login');
        } else {
            navigate('/cart');
        }
    };

    return (
        <Badge count={cartCount} size="small">
            <ShoppingCartOutlined 
                style={{ 
                    fontSize: 20, 
                    cursor: "pointer",
                    color: cartCount > 0 ? "#1890ff" : "#666"
                }} 
                onClick={handleCartClick}
            />
        </Badge>
    );
};

export default CartIcon; 