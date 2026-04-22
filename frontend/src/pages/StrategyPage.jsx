import { useState, useEffect } from 'react';
import { Grid, Typography, Alert, Snackbar } from '@mui/material';
import StrategyForm from '../components/StrategyForm';
import { strategyApi, backtestApi } from '../services/api';

export default function StrategyPage() {
  const [strategies, setStrategies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadStrategies();
  }, []);

  const loadStrategies = async () => {
    try {
      const response = await strategyApi.list();
      setStrategies(response.data);
    } catch (error) {
      console.error('Failed to load strategies:', error);
    }
  };

  const handleRunBacktest = async (config) => {
    setLoading(true);
    try {
      // 先保存策略
      await strategyApi.create(config);
      // 运行回测
      const result = await backtestApi.run(config);
      setMessage({ type: 'success', text: `回测完成！总收益率: ${(result.data.total_return * 100).toFixed(2)}%` });
      loadStrategies();
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.detail || '回测失败' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Typography variant="h4" gutterBottom>策略管理</Typography>
      
      <Snackbar 
        open={!!message} 
        autoHideDuration={6000} 
        onClose={() => setMessage(null)}
      >
        <Alert severity={message?.type} onClose={() => setMessage(null)}>
          {message?.text}
        </Alert>
      </Snackbar>
      
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <StrategyForm onSubmit={handleRunBacktest} loading={loading} />
        </Grid>
        <Grid item xs={12} md={6}>
          <Typography variant="h6" gutterBottom>已保存策略</Typography>
          {strategies.length === 0 ? (
            <Typography color="text.secondary">暂无策略</Typography>
          ) : (
            strategies.map((s) => (
              <Typography key={s.name}>{s.name}</Typography>
            ))
          )}
        </Grid>
      </Grid>
    </div>
  );
}
