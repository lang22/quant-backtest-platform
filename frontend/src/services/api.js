import axios from 'axios';

const api = axios.create({
  baseURL: '/api'
});

export const strategyApi = {
  create: (config) => api.post('/strategies/', config),
  list: () => api.get('/strategies/'),
  get: (name) => api.get(`/strategies/${name}`),
  delete: (name) => api.delete(`/strategies/${name}`)
};

export const backtestApi = {
  run: (config) => api.post('/backtest/run', config),
  getResult: (name) => api.get(`/backtest/results/${name}`)
};
