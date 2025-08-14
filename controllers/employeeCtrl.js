const User = require("../models/userModel");
const Employee = require("../models/employeeModel");

const getAllUsersController = async (req, res) => {
    try {
        const users = await User.find({});
        res.status(200).send({
            success: true,
            message: "users data list",
            data: users,
        });
    } catch (error) {
        console.log(error);
        res.status(500).send({
            success: false,
            message: "error while fetching users",
            error,
        });
    }
};

module.exports = {
    getAllUsersController,
};