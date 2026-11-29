import apiClient from '../../../services/apiClient.js';

export const adminService = {
    async get(path, params = {}) {
        const response = await apiClient.get(`/admin/${path}`, { params });
        return response.data?.result;
    },
    async setTesterRole(accountId, enabled) {
        const method = enabled ? 'put' : 'delete';
        const response = await apiClient[method](`/admin/users/${accountId}/tester`);
        return response.data?.result;
    },
    async listFeedback(params = {}) {
        const response = await apiClient.get('/admin/feedbacks', { params });
        return response.data?.result;
    },
    async getFeedback(id) {
        const response = await apiClient.get(`/admin/feedbacks/${id}`);
        return response.data?.result;
    },
    async updateFeedbackStatus(id, status) {
        const response = await apiClient.patch(`/admin/feedbacks/${id}/status`, { status });
        return response.data?.result;
    },
};
