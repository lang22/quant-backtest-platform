import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    console.log('API Request:', config.method?.toUpperCase(), config.url);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// 响应拦截器 - 统一错误处理
api.interceptors.response.use(
  (response) => response,
  (error) => {
    let errorMessage = '请求失败';
    
    if (error.code === 'ERR_NETWORK') {
      errorMessage = '无法连接到服务器，请检查网络连接';
    } else if (error.code === 'ECONNABORTED') {
      errorMessage = '请求超时，请稍后重试';
    } else if (error.response) {
      const status = error.response.status;
      const data = error.response.data;
      
      switch (status) {
        case 400:
          errorMessage = data.detail || '请求参数错误';
          if (data.errors) {
            const validationErrors = Object.entries(data.errors)
              .map(([field, msg]) => `${field}: ${msg}`)
              .join('\n');
            errorMessage = `参数验证失败:\n${validationErrors}`;
          }
          break;
        case 404:
          errorMessage = data.detail || '资源不存在';
          break;
        case 422:
          errorMessage = data.detail || '请求格式错误';
          break;
        case 500:
          errorMessage = data.detail || '服务器内部错误';
          break;
        default:
          errorMessage = data.detail || `服务器错误 (${status})`;
      }
    } else if (error.request) {
      errorMessage = '无法连接到服务器';
    }
    
    console.error('API Error:', errorMessage);
    
    // 创建一个新的错误对象，包含格式化后的消息
    const customError = new Error(errorMessage);
    customError.originalError = error;
    customError.status = error.response?.status;
    
    return Promise.reject(customError);
  }
);

// 策略 API
export const strategyApi = {
  create: async (data) => {
    try {
      return await api.post('/strategies/', data);
    } catch (error) {
      throw error; // 直接抛出已格式化的错误
    }
  },
  
  list: async (params) => {
    try {
      return await api.get('/strategies/', { params });
    } catch (error) {
      throw error;
    }
  },
  
  get: async (id) => {
    try {
      return await api.get(`/strategies/${id}`);
    } catch (error) {
      throw error;
    }
  },
  
  update: async (id, data) => {
    try {
      return await api.put(`/strategies/${id}`, data);
    } catch (error) {
      throw error;
    }
  },
  
  delete: async (id) => {
    try {
      return await api.delete(`/strategies/${id}`);
    } catch (error) {
      throw error;
    }
  },
  
  runBacktest: async (strategyId, config) => {
    try {
      return await api.post(`/strategies/${strategyId}/backtest`, config);
    } catch (error) {
      // 确保错误被正确包装
      if (error.message && typeof error.message === 'string') {
        throw error;
      }
      // 如果错误是对象但没有message，尝试提取信息
      const errorMsg = error.userMessage || error.message || JSON.stringify(error) || '回测执行失败';
      throw new Error(errorMsg);
    }
  },
  
  getBacktests: async (strategyId) => {
    try {
      return await api.get(`/strategies/${strategyId}/backtests`);
    } catch (error) {
      throw error;
    }
  }
};

// 回测 API
export const backtestApi = {
  list: async () => {
    try {
      return await api.get('/backtests/');
    } catch (error) {
      throw error;
    }
  },
  
  get: async (id) => {
    try {
      return await api.get(`/backtests/${id}`);
    } catch (error) {
      throw error;
    }
  },
  
  delete: async (id) => {
    try {
      return await api.delete(`/backtests/${id}`);
    } catch (error) {
      throw error;
    }
  },
  
  getChartData: async (id) => {
    try {
      return await api.get(`/backtests/${id}/chart-data`);
    } catch (error) {
      throw error;
    }
  }
};

export default api;
