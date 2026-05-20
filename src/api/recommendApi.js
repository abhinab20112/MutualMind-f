import axiosInstance from './axiosInstance';

/**
 * Get fund recommendations based on user preferences.
 * @param {{ amount: number, riskAppetite: string, horizon: string, numberOfFunds: number }} params
 * @returns {Promise<Object>} RecommendationResultDto
 */
export const getRecommendations = async ({ amount, riskAppetite, horizon, numberOfFunds }) => {
  const response = await axiosInstance.post('/recommend', {
    amount,
    riskAppetite,
    horizon,
    numberOfFunds,
  });
  return response.data.data;
};
