import React, { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useSelector, useDispatch } from "react-redux";
import { hideLoading, showLoading } from "../redux/features/alertSlice";
import { setUser } from "../redux/features/userSlice";

export const CustomerRoute = ({ children }) => {
    const dispatch = useDispatch();
    const { user } = useSelector((state) => state.user);
    const location = useLocation();

    //get user
    const getUser = async () => {
        try {
            dispatch(showLoading());
            const res = await axios.post(
                "http://localhost:8080/api/v1/user/getUserData",
                { token: localStorage.getItem("token") },
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                }
            );
            dispatch(hideLoading());
            if (res.data.success) {
                dispatch(setUser(res.data.data));
            } else {
                localStorage.clear();
            }
        } catch (error) {
            dispatch(hideLoading());
            localStorage.clear();
            console.log(error);
        }
    };

    useEffect(() => {
        if (!user && localStorage.getItem("token")) {
            getUser();
        }
    }, [user]);

    // Nếu có token và user là customer, cho phép truy cập
    if (localStorage.getItem("token") && user && user.role === "customer") {
        return children;
    }

    // Nếu không có token, cho phép truy cập (guest)
    if (!localStorage.getItem("token")) {
        return children;
    }

    // Nếu có token nhưng user chưa load xong
    if (localStorage.getItem("token") && !user) {
        return null;
    }

    // Nếu có token nhưng không phải customer, chuyển về trang chủ
    if (localStorage.getItem("token") && user && user.role !== "customer") {
        // Chuyển hướng dựa trên vai trò người dùng
        if (user.role === "admin") {
            return <Navigate to="/admin/account" replace />;
        } else if (user.role === "employee") {
            return <Navigate to="/admin/book/" replace />;
        } else {
            return <Navigate to="/home" replace />;
        }
    }

    return children;
}; 