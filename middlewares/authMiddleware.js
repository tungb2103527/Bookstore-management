const JWT = require("jsonwebtoken");
const User = require("../models/userModel");

module.exports = async (req, res, next) => {
    try {
        const token = req.headers["authorization"].split(" ")[1];
        JWT.verify(token, process.env.JWT_SECRET, async (err, decode) => {
            if (err) {
                return res.status(401).send({
                    message: "Auth Failed",
                    success: false,
                });
            } else {
                // Lấy thông tin user từ database
                const user = await User.findById(decode.id);
                if (!user) {
                    return res.status(401).send({
                        message: "User not found",
                        success: false,
                    });
                }
                
                req.user = { 
                    id: decode.id,
                    role: user.role || 'customer',
                    email: user.email
                };
                req.body.userId = decode.id;
                next();
            }
        });
    } catch (error) {
        console.log(error);
        res.status(401).send({
            message: "Auth Failed",
            success: false,
        });
    }
};
