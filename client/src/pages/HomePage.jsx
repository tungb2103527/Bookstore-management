import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useSelector } from "react-redux";
import Layout from '../components/Layout';
import GuestLayout from '../components/GuestLayout';

const HomePage = () => {
    const { user } = useSelector((state) => state.user);
    const navigate = useNavigate();
    
    // Nếu user là customer, redirect đến trang /home
    useEffect(() => {
        if (user?.role === "customer") {
            navigate('/home');
        }
    }, [user, navigate]);
    
    // Xác định Layout dựa trên vai trò người dùng
    const CurrentLayout = user?.role === "customer" ? GuestLayout : Layout;
    //login user data
    // const getUserData = async () => {
    //     try {
    //         const res = await axios.post(
    //             `http://localhost:8080/api/v1/user/getUserData`,
    //             {
    //                 headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    //             }
    //         );
    //     } catch (error) {
    //         console.log(error)
    //     }
    // }

    // useEffect(() => {
    //     getUserData()
    // }, [])
    return (
        <CurrentLayout>
            <h1>Home Page</h1>
        </CurrentLayout>
    )
}

export default HomePage