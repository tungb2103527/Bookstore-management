const express = require("express");
const cors = require("cors");
const colors = require("colors");
const morgan = require("morgan");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const uploadRoutes = require("./routes/upload");

//dotenv config
dotenv.config();

//mongodb connection
connectDB();

//rest object
const app = express();
//Allow All Origins with Default of cor(*)
app.use(cors());

//middlewares
app.use(express.json());
app.use(morgan("dev"));

//utils
// require("./utils/scheduler");

//routes
app.use("/api/v1/admin", require("./routes/adminRoutes"));
app.use("/api/v1/employee", require("./routes/employeeRoutes"));
app.use("/api/v1/user", require("./routes/userRoutes"));
app.use("/api/v1/cart", require("./routes/cartRoutes"));
app.use("/api/v1/vnpay", require("./routes/paymentRoutes"));
app.use("/api/v1/reviews", require("./routes/reviewRoutes"));
app.use("/api/v1/coupons", require("./routes/couponRoutes"));
app.use("/api/v1/banners", require("./routes/bannerRoutes"));

// Test route để kiểm tra server
app.get("/api/v1/test", (req, res) => {
    res.json({ message: "Server is running!", timestamp: new Date().toISOString() });
});

app.use("/uploads", express.static("uploads")); // Cho phép truy cập ảnh từ trình duyệt
app.use("/api/v1", uploadRoutes); // Sử dụng route upload

//port
const port = process.env.PORT || 8080;

//listen port
app.listen(port, () => {
    console.log(
        `Server is running in ${process.env.NODE_MODE} Mode on port ${port}`
            .bgCyan.white
    );
    console.log(`Server URL: http://localhost:${port}`.bgGreen.white);
    console.log(`Test URL: http://localhost:${port}/api/v1/test`.bgYellow.white);
    console.log(`Coupon test URL: http://localhost:${port}/api/v1/coupons/test`.bgYellow.white);
});
