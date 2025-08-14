import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// Async thunks cho Admin
export const createCoupon = createAsyncThunk(
    'coupon/createCoupon',
    async (couponData, { rejectWithValue }) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.post('http://localhost:8080/api/v1/coupons', couponData, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            return response.data;
        } catch (error) {
            // Xử lý lỗi validation chi tiết hơn
            if (error.response?.data?.errors) {
                const validationErrors = error.response.data.errors;
                const errorMessages = Object.keys(validationErrors).map(field => {
                    return `${field}: ${validationErrors[field].message}`;
                }).join(', ');
                return rejectWithValue(`Lỗi validation: ${errorMessages}`);
            }
            return rejectWithValue(error.response?.data?.message || 'Có lỗi xảy ra khi tạo coupon');
        }
    }
);

export const getAllCoupons = createAsyncThunk(
    'coupon/getAllCoupons',
    async ({ page = 1, limit = 10, search = '', status = '', sortBy = 'createdAt', sortOrder = 'desc' }, { rejectWithValue }) => {
        try {
            const token = localStorage.getItem('token');
            console.log('getAllCoupons - Token:', token ? 'Có token' : 'Không có token');
            const params = new URLSearchParams({
                page,
                limit,
                ...(search && { search }),
                ...(status && { status }),
                sortBy,
                sortOrder
            });
            const url = `http://localhost:8080/api/v1/coupons/admin/all?${params}`;
            console.log('getAllCoupons - URL:', url);
            const response = await axios.get(url, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            console.log('getAllCoupons - Response:', response.data);
            return response.data;
        } catch (error) {
            console.error('getAllCoupons - Error:', error);
            return rejectWithValue(error.response?.data?.message || 'Có lỗi xảy ra');
        }
    }
);

export const getCouponById = createAsyncThunk(
    'coupon/getCouponById',
    async (couponId, { rejectWithValue }) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(`http://localhost:8080/api/v1/coupons/admin/${couponId}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            return response.data;
        } catch (error) {
            return rejectWithValue(error.response?.data?.message || 'Có lỗi xảy ra');
        }
    }
);

export const updateCoupon = createAsyncThunk(
    'coupon/updateCoupon',
    async ({ couponId, couponData }, { rejectWithValue }) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.put(`http://localhost:8080/api/v1/coupons/admin/${couponId}`, couponData, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            return response.data;
        } catch (error) {
            // Xử lý lỗi validation chi tiết hơn
            if (error.response?.data?.errors) {
                const validationErrors = error.response.data.errors;
                const errorMessages = Object.keys(validationErrors).map(field => {
                    return `${field}: ${validationErrors[field].message}`;
                }).join(', ');
                return rejectWithValue(`Lỗi validation: ${errorMessages}`);
            }
            return rejectWithValue(error.response?.data?.message || 'Có lỗi xảy ra khi cập nhật coupon');
        }
    }
);

export const deleteCoupon = createAsyncThunk(
    'coupon/deleteCoupon',
    async (couponId, { rejectWithValue }) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.delete(`http://localhost:8080/api/v1/coupons/admin/${couponId}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            return { couponId, ...response.data };
        } catch (error) {
            return rejectWithValue(error.response?.data?.message || 'Có lỗi xảy ra');
        }
    }
);

export const toggleCouponStatus = createAsyncThunk(
    'coupon/toggleCouponStatus',
    async (couponId, { rejectWithValue }) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.patch(`http://localhost:8080/api/v1/coupons/admin/${couponId}/toggle`, {}, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            return response.data;
        } catch (error) {
            return rejectWithValue(error.response?.data?.message || 'Có lỗi xảy ra');
        }
    }
);

export const getCouponStats = createAsyncThunk(
    'coupon/getCouponStats',
    async (_, { rejectWithValue }) => {
        try {
            const token = localStorage.getItem('token');
            console.log('getCouponStats - Token:', token ? 'Có token' : 'Không có token');
            const response = await axios.get('http://localhost:8080/api/v1/coupons/admin/stats', {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            console.log('getCouponStats - Response:', response.data);
            return response.data;
        } catch (error) {
            console.error('getCouponStats - Error:', error);
            return rejectWithValue(error.response?.data?.message || 'Có lỗi xảy ra');
        }
    }
);

// Async thunk cho Customer
export const validateCoupon = createAsyncThunk(
    'coupon/validateCoupon',
    async ({ couponCode, orderAmount, bookIds = [] }, { rejectWithValue }) => {
        try {
            const token = localStorage.getItem('token');
            
            // Thử route có authentication trước
            try {
                const response = await axios.post('http://localhost:8080/api/v1/coupons/validate', {
                    coupon_code: couponCode,
                    order_amount: orderAmount,
                    book_ids: bookIds
                }, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });
                return response.data;
            } catch (error) {
                // Nếu lỗi 401 (unauthorized), thử route public
                if (error.response?.status === 401) {
                    const publicResponse = await axios.post('http://localhost:8080/api/v1/coupons/validate-public', {
                        coupon_code: couponCode,
                        order_amount: orderAmount,
                        book_ids: bookIds
                    });
                    return publicResponse.data;
                }
                // Nếu lỗi khác, throw error
                throw error;
            }
        } catch (error) {
            console.error('Lỗi khi validate coupon:', error);
            if (error.response?.status === 404) {
                return rejectWithValue('Mã giảm giá không tồn tại hoặc đã bị vô hiệu hóa');
            } else if (error.response?.status === 400) {
                return rejectWithValue(error.response.data.message || 'Coupon không hợp lệ');
            } else if (error.response?.status === 500) {
                return rejectWithValue('Lỗi server, vui lòng thử lại sau');
            } else {
                return rejectWithValue('Không thể kết nối đến server, vui lòng kiểm tra kết nối mạng');
            }
        }
    }
);

const initialState = {
    coupons: [],
    currentCoupon: null,
    couponStats: null,
    validatedCoupon: null,
    pagination: {
        currentPage: 1,
        totalPages: 0,
        totalCoupons: 0,
        hasNext: false,
        hasPrev: false
    },
    loading: false,
    error: null,
    success: false
};

const couponSlice = createSlice({
    name: 'coupon',
    initialState,
    reducers: {
        clearError: (state) => {
            state.error = null;
        },
        clearSuccess: (state) => {
            state.success = false;
        },
        clearValidatedCoupon: (state) => {
            state.validatedCoupon = null;
        },
        clearCurrentCoupon: (state) => {
            state.currentCoupon = null;
        }
    },
    extraReducers: (builder) => {
        builder
            // Create Coupon
            .addCase(createCoupon.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(createCoupon.fulfilled, (state, action) => {
                state.loading = false;
                state.success = true;
                if (action.payload?.data) {
                    state.coupons.unshift(action.payload.data);
                }
            })
            .addCase(createCoupon.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // Get All Coupons
            .addCase(getAllCoupons.pending, (state) => {
                console.log('getAllCoupons.pending');
                state.loading = true;
                state.error = null;
            })
            .addCase(getAllCoupons.fulfilled, (state, action) => {
                console.log('getAllCoupons.fulfilled - action.payload:', action.payload);
                console.log('getAllCoupons.fulfilled - action.payload.data:', action.payload?.data);
                console.log('getAllCoupons.fulfilled - action.payload.pagination:', action.payload?.pagination);
                state.loading = false;
                if (action.payload && action.payload.data) {
                    state.coupons = action.payload.data || [];
                    state.pagination = action.payload.pagination || {
                        currentPage: 1,
                        totalPages: 0,
                        totalCoupons: 0,
                        hasNext: false,
                        hasPrev: false
                    };
                }
                console.log('getAllCoupons.fulfilled - Final state.coupons:', state.coupons);
                console.log('getAllCoupons.fulfilled - Final state.pagination:', state.pagination);
            })
            .addCase(getAllCoupons.rejected, (state, action) => {
                console.log('getAllCoupons.rejected - action.payload:', action.payload);
                console.log('getAllCoupons.rejected - action.error:', action.error);
                state.loading = false;
                state.error = action.payload;
                state.coupons = [];
            })
            // Get Coupon By Id
            .addCase(getCouponById.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getCouponById.fulfilled, (state, action) => {
                state.loading = false;
                state.currentCoupon = action.payload.data;
            })
            .addCase(getCouponById.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // Update Coupon
            .addCase(updateCoupon.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(updateCoupon.fulfilled, (state, action) => {
                state.loading = false;
                state.success = true;
                if (action.payload?.data) {
                    state.currentCoupon = action.payload.data;
                    // Cập nhật trong danh sách
                    const index = state.coupons.findIndex(coupon => coupon._id === action.payload.data._id);
                    if (index !== -1) {
                        state.coupons[index] = action.payload.data;
                    }
                }
            })
            .addCase(updateCoupon.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // Delete Coupon
            .addCase(deleteCoupon.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(deleteCoupon.fulfilled, (state, action) => {
                state.loading = false;
                state.success = true;
                state.coupons = state.coupons.filter(coupon => coupon._id !== action.payload.couponId);
            })
            .addCase(deleteCoupon.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // Toggle Coupon Status
            .addCase(toggleCouponStatus.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(toggleCouponStatus.fulfilled, (state, action) => {
                state.loading = false;
                state.success = true;
                if (action.payload?.data) {
                    // Cập nhật trong danh sách
                    const index = state.coupons.findIndex(coupon => coupon._id === action.payload.data._id);
                    if (index !== -1) {
                        state.coupons[index] = action.payload.data;
                    }
                }
            })
            .addCase(toggleCouponStatus.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // Get Coupon Stats
            .addCase(getCouponStats.pending, (state) => {
                console.log('getCouponStats.pending');
                state.loading = true;
                state.error = null;
            })
            .addCase(getCouponStats.fulfilled, (state, action) => {
                console.log('getCouponStats.fulfilled - action.payload:', action.payload);
                console.log('getCouponStats.fulfilled - action.payload.data:', action.payload?.data);
                state.loading = false;
                state.couponStats = action.payload.data;
                console.log('getCouponStats.fulfilled - Final state.couponStats:', state.couponStats);
            })
            .addCase(getCouponStats.rejected, (state, action) => {
                console.log('getCouponStats.rejected - action.payload:', action.payload);
                console.log('getCouponStats.rejected - action.error:', action.error);
                state.loading = false;
                state.error = action.payload;
            })
            // Validate Coupon
            .addCase(validateCoupon.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(validateCoupon.fulfilled, (state, action) => {
                state.loading = false;
                state.success = true;
                state.validatedCoupon = action.payload.data;
            })
            .addCase(validateCoupon.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
                state.validatedCoupon = null;
            });
    }
});

export const { clearError, clearSuccess, clearValidatedCoupon, clearCurrentCoupon } = couponSlice.actions;
export default couponSlice.reducer; 