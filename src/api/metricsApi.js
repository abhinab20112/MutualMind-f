import axiosInstance from './axiosInstance';

/**
 * Trigger metrics computation for a fund.
 * @param {string} schemeCode
 * @returns {Promise<Object>} The computed metrics
 */
export const computeMetrics = async (schemeCode) => {
  const response = await axiosInstance.post(`/metrics/compute/${schemeCode}`);
  return response.data.data;
};

/**
 * Fetch previously computed metrics for a fund.
 * @param {string} schemeCode
 * @returns {Promise<Object|null>} The stored metrics or null
 */
export const getMetrics = async (schemeCode) => {
  const response = await axiosInstance.get(`/metrics/${schemeCode}`);
  return response.data.data;
};
