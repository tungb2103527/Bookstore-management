import { BrowserRouter, Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import { useSelector } from "react-redux";
import Spinner from "./components/Spinner";
import { ProtectedRoute } from "./components/ProtectedRoute";
import PublicRoute from "./components/PublicRoute";
import { CustomerRoute } from "./components/CustomerRoute";
import AccountPage from "./pages/admin/account/AccountPage";
import CreateAccountPage from "./pages/admin/account/CreateAccountPage";
import GuestHomePage from "../src/pages/guest/GuestHomePage";
import UpdateAccountPage from "./pages/admin/account/UpdateAccountPage";
import DeleteAccountPage from "./pages/admin/account/DeleteAccountPage";
import BookCategoryPage from "./pages/admin/category/BookCategoryPage";
import CreateBookCategoryPage from "./pages/admin/category/CreateBookCategoryPage";
import UpdateBookCategoryPage from "./pages/admin/category/UpdateBookCategoryPage";
import DeleteBookCategoryPage from "./pages/admin/category/DeleteBookCategoryPage";
import BookPage from "./pages/admin/book/BookPage";
import CreateBookPage from "./pages/admin/book/CreateBookPage";
import UpdateBookPage from "./pages/admin/book/UpdateBookPage";
import DeleteBookPage from "./pages/admin/book/DeleteBookPage";
import ProductPage from "./pages/customer/ProductPage";
import BookDetail from "./components/BookDetail";
import CartPage from "./pages/customer/CartPage";
import OrderPage from "./pages/user/OrderPage";
import PaymentPage from "./pages/user/PaymentPage";
import UserOrdersPage from "./pages/user/UserOrdersPage";
import ProfilePage from "./pages/user/ProfilePage";
import AdminOrdersPage from "./pages/admin/order/AdminOrdersPage";
import ReviewManagement from "./pages/admin/review/ReviewManagement";
import CouponManagement from "./pages/admin/coupon/CouponManagement";
import BannerManagementPage from "./pages/admin/banner/BannerManagementPage";
import PaymentCallbackPage from "./pages/user/PaymentCallbackPage";

function App() {

  const { loading } = useSelector(state => state.alerts)
  return (
    <>
      <BrowserRouter>
        {loading ? (
          <Spinner />
        ) : (
          <Routes>
            <Route
              path='/'
              element={
                <ProtectedRoute>
                  <HomePage />
                </ProtectedRoute>
              }
            />
            <Route
              path='/home'
              element={
                <CustomerRoute>
                  <GuestHomePage />
                </CustomerRoute>
              }
            />
            <Route
              path='/login'
              element={
                <PublicRoute>
                  <Login />
                </PublicRoute>
              }
            />
            <Route
              path='/register'
              element={
                <PublicRoute>
                  <Register />
                </PublicRoute>
              }
            />
            <Route
              path="/admin/account"
              element={
                <ProtectedRoute>
                  <AccountPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/account/create"
              element={
                <ProtectedRoute>
                  <CreateAccountPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/account/update/:id"
              element={
                <ProtectedRoute>
                  <UpdateAccountPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/account/delete/:id"
              element={
                <ProtectedRoute>
                  <DeleteAccountPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/book-category"
              element={
                <ProtectedRoute>
                  <BookCategoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/book-category/create"
              element={
                <ProtectedRoute>
                  <CreateBookCategoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/book-category/update/:id"
              element={
                <ProtectedRoute>
                  <UpdateBookCategoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/book-category/delete/:id"
              element={
                <ProtectedRoute>
                  <DeleteBookCategoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/book/"
              element={
                <ProtectedRoute>
                  <BookPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/book/create"
              element={
                <ProtectedRoute>
                  <CreateBookPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/book/update/:id"
              element={
                <ProtectedRoute>
                  <UpdateBookPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/book/delete/:id"
              element={
                <ProtectedRoute>
                  <DeleteBookPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/orders"
              element={
                <ProtectedRoute>
                  <AdminOrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reviews"
              element={
                <ProtectedRoute>
                  <ReviewManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/coupons"
              element={
                <ProtectedRoute>
                  <CouponManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/banners"
              element={
                <ProtectedRoute>
                  <BannerManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/products"
              element={
                <CustomerRoute>
                  <ProductPage />
                </CustomerRoute>
              }
            />
            <Route
              path="/book/:id"
              element={
                <CustomerRoute>
                  <BookDetail />
                </CustomerRoute>
              }
            />
            <Route
              path="/cart"
              element={
                <CustomerRoute>
                  <CartPage />
                </CustomerRoute>
              }
            />
            <Route
              path="/user/order"
              element={
                <CustomerRoute>
                  <OrderPage />
                </CustomerRoute>
              }
            />
            <Route
              path="/user/payment"
              element={
                <CustomerRoute>
                  <PaymentPage />
                </CustomerRoute>
              }
            />
            <Route
              path="/user/orders"
              element={
                <CustomerRoute>
                  <UserOrdersPage />
                </CustomerRoute>
              }
            />
            <Route
              path="/user/profile"
              element={
                <CustomerRoute>
                  <ProfilePage />
                </CustomerRoute>
              }
            />
            <Route
              path="/payment/callback"
              element={
                <CustomerRoute>
                  <PaymentCallbackPage />
                </CustomerRoute>
              }
            />
          </Routes>

        )}
      </BrowserRouter>
    </>
  );
}

export default App;
