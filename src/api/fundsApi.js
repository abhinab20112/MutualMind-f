import axiosInstance from './axiosInstance';

/**
 * Search mutual funds by name/keyword.
 * @param {string} query - The search term
 * @returns {Promise<Array<{schemeCode: string, schemeName: string}>>}
 */
export const searchFunds = async (query) => {
  const response = await axiosInstance.get('/funds/search', {
    params: { q: query },
  });
  return response.data.data; // unwrap ApiResponse<T>.data
};

/**
 * Load (fetch + persist) a fund by scheme code.
 * @param {string} schemeCode
 * @returns {Promise<Object>} The persisted Fund entity
 */
export const loadFund = async (schemeCode) => {
  const response = await axiosInstance.post(`/funds/load/${schemeCode}`);
  return response.data.data;
};

/**
 * Compare 2-5 funds by their scheme codes.
 * @param {string[]} codes - Array of scheme codes
 * @returns {Promise<Array<CompareResultDto>>}
 */
export const compareFunds = async (codes) => {
  const response = await axiosInstance.get('/funds/compare', {
    params: { codes: codes.join(',') },
  });
  return response.data.data;
};

/**
 * Fetch NAV history for a fund over the last N months.
 * @param {string} schemeCode
 * @param {number} months - Default 36
 * @returns {Promise<Array<{date: string, nav: string}>>}
 */
export const getNavHistory = async (schemeCode, months = 36) => {
  const response = await axiosInstance.get(`/funds/${schemeCode}/nav`, {
    params: { months },
  });
  return response.data.data;
};

/**
 * Fetch full fund detail: metadata + metrics + NAV history.
 * @param {string} schemeCode
 * @returns {Promise<Object>} FundDetailDto
 */
export const getFundDetail = async (schemeCode) => {
  const response = await axiosInstance.get(`/funds/${schemeCode}`);
  return response.data.data;
};
