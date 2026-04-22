import { useState } from 'react';
import { Typography, Button, Box } from '@mui/material';
import StrategyForm from '../components/StrategyForm';
import BacktestResult from '../components/BacktestResult';
import { backtestApi } from '../services/api';

export default function BacktestPage() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleRunBacktest = async (config) => {
    setLoading(true);
    setError(null);
    try {
      const response = await backtestApi.run(config);
      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || '回测失败: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Typography variant="h4" gutterBottom>回测平台</Typography>
      
      <Box sx={{ mb: 3 }}>
        <Button 
          variant="outlined" 
          onClick={() => setResult(null)}
          disabled={loading}
          sx={{ mr: 2 }}
        >
          新建回测
        </Button>
      </Box>

      {error && (
        <Typography color="error" sx={{ mb: 2 }}>
          {error}
        </Typography>
      )}

      <StrategyForm onSubmit={handleRunBacktest} loading={loading} />
      
      {result && <BacktestResult result={result} />}
    </div>
  );
}
