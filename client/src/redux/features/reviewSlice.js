import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// Async thunks
export const createReview = createAsyncThunk(
    'review/createReview',
    async ({ bookId, rating, comment }, { rejectWithValue }) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.post('/api/v1/reviews', {
                bookId,
                rating,
                comment
            }, {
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

export const getReviewsByBook = createAsyncThunk(
    'review/getReviewsByBook',
    async ({ bookId, page = 1, limit = 10 }, { rejectWithValue }) => {
        try {
            const response = await axios.get(`/api/v1/reviews/book/${bookId}?page=${page}&limit=${limit}`);
            return response.data;
        } catch (error) {
            return rejectWithValue(error.response?.data?.message || 'Có lỗi xảy ra');
        }
    }
);

export const getUserReviewForBook = createAsyncThunk(
    'review/getUserReviewForBook',
    async (bookId, { rejectWithValue }) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(`/api/v1/reviews/user/book/${bookId}`, {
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

export const updateReview = createAsyncThunk(
    'review/updateReview',
    async ({ reviewId, rating, comment }, { rejectWithValue }) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.put(`/api/v1/reviews/${reviewId}`, {
                rating,
                comment
            }, {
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

export const deleteReview = createAsyncThunk(
    'review/deleteReview',
    async (reviewId, { rejectWithValue }) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.delete(`/api/v1/reviews/${reviewId}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            return { reviewId, ...response.data };
        } catch (error) {
            return rejectWithValue(error.response?.data?.message || 'Có lỗi xảy ra');
        }
    }
);

export const getAllReviews = createAsyncThunk(
    'review/getAllReviews',
    async ({ page = 1, limit = 20, filters = {} }, { rejectWithValue }) => {
        try {
            const token = localStorage.getItem('token');
            const params = new URLSearchParams({
                page,
                limit,
                ...filters
            });
            
            // Đảm bảo searchTerm được truyền đúng cách
            if (filters.searchTerm) {
                params.set('searchTerm', filters.searchTerm);
            }
            
            const response = await axios.get(`/api/v1/reviews/admin/all?${params}`, {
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

export const getReviewStats = createAsyncThunk(
    'review/getReviewStats',
    async (_, { rejectWithValue }) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get('/api/v1/reviews/admin/stats', {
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

const initialState = {
    reviews: [],
    userReview: null,
    stats: null,
    pagination: {
        currentPage: 1,
        totalPages: 0,
        totalReviews: 0,
        hasNext: false,
        hasPrev: false
    },
    loading: false,
    error: null,
    success: false
};

const reviewSlice = createSlice({
    name: 'review',
    initialState,
    reducers: {
        clearError: (state) => {
            state.error = null;
        },
        clearSuccess: (state) => {
            state.success = false;
        },
        clearUserReview: (state) => {
            state.userReview = null;
        }
    },
    extraReducers: (builder) => {
        builder
            // Create Review
            .addCase(createReview.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(createReview.fulfilled, (state, action) => {
                state.loading = false;
                state.success = true;
                state.userReview = action.payload.data;
                // Thêm review mới vào danh sách
                state.reviews.unshift(action.payload.data);
            })
            .addCase(createReview.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // Get Reviews By Book
            .addCase(getReviewsByBook.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getReviewsByBook.fulfilled, (state, action) => {
                state.loading = false;
                state.reviews = action.payload.data.reviews;
                state.pagination = action.payload.data.pagination;
                state.stats = action.payload.data.stats;
            })
            .addCase(getReviewsByBook.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // Get User Review For Book
            .addCase(getUserReviewForBook.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getUserReviewForBook.fulfilled, (state, action) => {
                state.loading = false;
                state.userReview = action.payload.data;
            })
            .addCase(getUserReviewForBook.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // Update Review
            .addCase(updateReview.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(updateReview.fulfilled, (state, action) => {
                state.loading = false;
                state.success = true;
                state.userReview = action.payload.data;
                // Cập nhật review trong danh sách
                const index = state.reviews.findIndex(review => review._id === action.payload.data._id);
                if (index !== -1) {
                    state.reviews[index] = action.payload.data;
                }
            })
            .addCase(updateReview.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // Delete Review
            .addCase(deleteReview.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(deleteReview.fulfilled, (state, action) => {
                state.loading = false;
                state.success = true;
                state.userReview = null;
                // Xóa review khỏi danh sách
                state.reviews = state.reviews.filter(review => review._id !== action.payload.reviewId);
            })
            .addCase(deleteReview.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            // Get All Reviews (Admin)
            .addCase(getAllReviews.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getAllReviews.fulfilled, (state, action) => {
                state.loading = false;
                if (action.payload && action.payload.data) {
                    state.reviews = action.payload.data.reviews || [];
                    state.pagination = action.payload.data.pagination || {
                        currentPage: 1,
                        totalPages: 0,
                        totalReviews: 0,
                        hasNext: false,
                        hasPrev: false
                    };
                } else {
                    state.reviews = [];
                    state.pagination = {
                        currentPage: 1,
                        totalPages: 0,
                        totalReviews: 0,
                        hasNext: false,
                        hasPrev: false
                    };
                }
            })
            .addCase(getAllReviews.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || 'Có lỗi xảy ra khi tải danh sách đánh giá';
                state.reviews = [];
                state.pagination = {
                    currentPage: 1,
                    totalPages: 0,
                    totalReviews: 0,
                    hasNext: false,
                    hasPrev: false
                };
            })
            // Get Review Stats (Admin)
            .addCase(getReviewStats.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(getReviewStats.fulfilled, (state, action) => {
                state.loading = false;
                state.stats = action.payload?.data || null;
            })
            .addCase(getReviewStats.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || 'Có lỗi xảy ra khi tải thống kê đánh giá';
                state.stats = null;
            });
    }
});

export const { clearError, clearSuccess, clearUserReview } = reviewSlice.actions;
export default reviewSlice.reducer; 