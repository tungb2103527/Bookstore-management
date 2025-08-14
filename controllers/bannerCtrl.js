const Banner = require("../models/bannerModel");

// 📌 Tạo banner mới
const createBanner = async (req, res) => {
    try {
        // Kiểm tra quyền admin
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: "Không có quyền truy cập",
            });
        }

        const { title, description, link_url, order, start_date, end_date } = req.body;
        
        // Lấy URL hình ảnh từ file đã upload
        let image_url = "";
        if (req.file) {
            image_url = req.file.path;
        } else {
            return res.status(400).json({
                success: false,
                message: "Vui lòng tải lên hình ảnh banner!",
            });
        }

        const newBanner = new Banner({
            title,
            description,
            image_url,
            link_url,
            order: order || 0,
            start_date: start_date || new Date(),
            end_date,
        });

        const savedBanner = await newBanner.save();

        res.status(201).json({
            success: true,
            message: "Tạo banner thành công!",
            data: savedBanner,
        });
    } catch (error) {
        console.error("Lỗi tạo banner:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server khi tạo banner",
            error: error.message,
        });
    }
};

// 📌 Lấy tất cả banners (có phân trang và tìm kiếm)
const getAllBanners = async (req, res) => {
    try {
        // Kiểm tra quyền admin
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: "Không có quyền truy cập",
            });
        }

        const { page = 1, limit = 10, search = "", sortBy = "order", sortOrder = "asc" } = req.query;

        const query = {};
        if (search) {
            query.$or = [
                { title: { $regex: search, $options: "i" } },
                { description: { $regex: search, $options: "i" } },
            ];
        }

        const sortOptions = {};
        sortOptions[sortBy] = sortOrder === "desc" ? -1 : 1;

        const skip = (page - 1) * limit;

        const banners = await Banner.find(query)
            .sort(sortOptions)
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Banner.countDocuments(query);

        res.status(200).json({
            success: true,
            data: banners,
            pagination: {
                current: parseInt(page),
                pageSize: parseInt(limit),
                total,
                pages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error("Lỗi lấy danh sách banners:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server khi lấy danh sách banners",
            error: error.message,
        });
    }
};

// 📌 Lấy banner theo ID
const getBannerById = async (req, res) => {
    try {
        // Kiểm tra quyền admin
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: "Không có quyền truy cập",
            });
        }

        const { id } = req.params;

        const banner = await Banner.findById(id);

        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy banner",
            });
        }

        res.status(200).json({
            success: true,
            data: banner,
        });
    } catch (error) {
        console.error("Lỗi lấy banner theo ID:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server khi lấy banner",
            error: error.message,
        });
    }
};

// 📌 Cập nhật banner
const updateBanner = async (req, res) => {
    try {
        // Kiểm tra quyền admin
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: "Không có quyền truy cập",
            });
        }

        const { id } = req.params;
        const updateData = { ...req.body };
        
        // Nếu có file mới được upload, cập nhật image_url
        if (req.file) {
            updateData.image_url = req.file.path;
        }

        const banner = await Banner.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy banner để cập nhật",
            });
        }

        res.status(200).json({
            success: true,
            message: "Cập nhật banner thành công!",
            data: banner,
        });
    } catch (error) {
        console.error("Lỗi cập nhật banner:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server khi cập nhật banner",
            error: error.message,
        });
    }
};

// 📌 Xóa banner
const deleteBanner = async (req, res) => {
    try {
        // Kiểm tra quyền admin
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: "Không có quyền truy cập",
            });
        }

        const { id } = req.params;

        const banner = await Banner.findByIdAndDelete(id);

        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy banner để xóa",
            });
        }

        res.status(200).json({
            success: true,
            message: "Xóa banner thành công!",
        });
    } catch (error) {
        console.error("Lỗi xóa banner:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server khi xóa banner",
            error: error.message,
        });
    }
};

// 📌 Toggle trạng thái active/inactive của banner
const toggleBannerStatus = async (req, res) => {
    try {
        // Kiểm tra quyền admin
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: "Không có quyền truy cập",
            });
        }

        const { id } = req.params;

        const banner = await Banner.findById(id);

        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy banner",
            });
        }

        banner.is_active = !banner.is_active;
        await banner.save();

        res.status(200).json({
            success: true,
            message: `Banner đã được ${banner.is_active ? "kích hoạt" : "vô hiệu hóa"} thành công!`,
            data: banner,
        });
    } catch (error) {
        console.error("Lỗi toggle trạng thái banner:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server khi thay đổi trạng thái banner",
            error: error.message,
        });
    }
};

// 📌 Lấy banners active cho frontend
const getActiveBanners = async (req, res) => {
    try {
        const currentDate = new Date();

        const banners = await Banner.find({
            is_active: true,
            $or: [
                { end_date: { $exists: false } },
                { end_date: { $gte: currentDate } },
            ],
            start_date: { $lte: currentDate },
        })
            .sort({ order: 1, banner_created_at: -1 })
            .limit(10);

        res.status(200).json({
            success: true,
            data: banners,
        });
    } catch (error) {
        console.error("Lỗi lấy banners active:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server khi lấy banners",
            error: error.message,
        });
    }
};

// 📌 Lấy thống kê banner
const getBannerStats = async (req, res) => {
    try {
        // Kiểm tra quyền admin
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: "Không có quyền truy cập",
            });
        }

        const totalBanners = await Banner.countDocuments();
        const activeBanners = await Banner.countDocuments({ is_active: true });
        const inactiveBanners = await Banner.countDocuments({ is_active: false });

        const currentDate = new Date();
        const expiredBanners = await Banner.countDocuments({
            end_date: { $lt: currentDate },
        });

        res.status(200).json({
            success: true,
            data: {
                total: totalBanners,
                active: activeBanners,
                inactive: inactiveBanners,
                expired: expiredBanners,
            },
        });
    } catch (error) {
        console.error("Lỗi lấy thống kê banner:", error);
        res.status(500).json({
            success: false,
            message: "Lỗi server khi lấy thống kê banner",
            error: error.message,
        });
    }
};

module.exports = {
    createBanner,
    getAllBanners,
    getBannerById,
    updateBanner,
    deleteBanner,
    toggleBannerStatus,
    getActiveBanners,
    getBannerStats,
};
