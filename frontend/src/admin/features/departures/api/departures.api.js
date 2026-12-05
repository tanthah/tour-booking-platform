import axiosAdmin from '../../../shared/lib/api-client';

const adminDeparturesApi = {
  getDeparturesByTour(productId, params = {}) {
    return axiosAdmin.get(`/tours/${productId}/departures`, { params });
  },

  createDeparture(productId, payload) {
    return axiosAdmin.post(`/tours/${productId}/departures`, payload);
  },

  updateDeparture(departureId, payload) {
    return axiosAdmin.patch(`/departures/${departureId}`, payload);
  },

  changeDepartureStatus(departureId, status) {
    return axiosAdmin.patch(`/departures/${departureId}/status`, { status });
  },

  deleteDeparture(departureId) {
    return axiosAdmin.delete(`/departures/${departureId}`);
  },

  getChangeLogs(departureId) {
    return axiosAdmin.get(`/departures/${departureId}/change-logs`);
  },
};

export default adminDeparturesApi;
