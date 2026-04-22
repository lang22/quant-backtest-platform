import { useState } from 'react';
import { 
  TextField, 
  Button, 
  Box, 
  Typography,
  Paper,
  Grid,
  IconButton,
  Divider
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';

export default function StrategyForm({ onSubmit, loading }) {
  const [config, setConfig] = useState({
    name: '双均线策略',
    description: 'MA5上穿MA20买入，下穿卖出',
    universe: ['000001.SZ'],
    start_date: '2023-01-01',
    end_date: '2023-12-31',
    initial_capital: 100000,
    indicators: [
      { name: 'ma5', type: 'sma', period: 5 },
      { name: 'ma20', type: 'sma', period: 20 }
    ],
    signals: [
      { condition: 'close > ma5 && ma5 > ma20', action: 'buy', weight: 1.0 },
      { condition: 'close < ma5 || ma5 < ma20', action: 'sell', weight: 1.0 }
    ]
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(config);
  };

  const addIndicator = () => {
    setConfig({
      ...config,
      indicators: [...config.indicators, { name: '', type: 'sma', period: 5 }]
    });
  };

  const removeIndicator = (idx) => {
    const newIndicators = config.indicators.filter((_, i) => i !== idx);
    setConfig({ ...config, indicators: newIndicators });
  };

  const updateIndicator = (index, field, value) => {
    const newIndicators = [...config.indicators];
    newIndicators[index][field] = value;
    setConfig({ ...config, indicators: newIndicators });
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>策略配置</Typography>
      <Box component="form" onSubmit={handleSubmit}>
        <TextField
          label="策略名称"
          value={config.name}
          onChange={(e) => setConfig({...config, name: e.target.value})}
          fullWidth
          margin="normal"
          required
        />
        
        <TextField
          label="描述"
          value={config.description}
          onChange={(e) => setConfig({...config, description: e.target.value})}
          fullWidth
          margin="normal"
        />
        
        <TextField
          label="股票池 (逗号分隔)"
          value={config.universe.join(',')}
          onChange={(e) => setConfig({
            ...config, 
            universe: e.target.value.split(',').map(s => s.trim())
          })}
          fullWidth
          margin="normal"
          helperText="例如: 000001.SZ,000002.SZ"
        />
        
        <Grid container spacing={2}>
          <Grid item xs={6}>
            <TextField
              label="开始日期"
              type="date"
              value={config.start_date}
              onChange={(e) => setConfig({...config, start_date: e.target.value})}
              fullWidth
              margin="normal"
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              label="结束日期"
              type="date"
              value={config.end_date}
              onChange={(e) => setConfig({...config, end_date: e.target.value})}
              fullWidth
              margin="normal"
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
        </Grid>

        <TextField
          label="初始资金"
          type="number"
          value={config.initial_capital}
          onChange={(e) => setConfig({...config, initial_capital: parseFloat(e.target.value)})}
          fullWidth
          margin="normal"
        />

        <Divider sx={{ my: 2 }} />
        
        <Typography variant="subtitle1" gutterBottom>技术指标</Typography>
        {config.indicators.map((ind, idx) => (
          <Grid container spacing={1} key={idx} sx={{ mb: 1 }} alignItems="center">
            <Grid item xs={4}>
              <TextField
                label="名称"
                value={ind.name}
                onChange={(e) => updateIndicator(idx, 'name', e.target.value)}
                size="small"
                fullWidth
              />
            </Grid>
            <Grid item xs={3}>
              <TextField
                label="类型"
                value={ind.type}
                onChange={(e) => updateIndicator(idx, 'type', e.target.value)}
                size="small"
                fullWidth
                select
                SelectProps={{ native: true }}
              >
                <option value="sma">SMA</option>
                <option value="ema">EMA</option>
              </TextField>
            </Grid>
            <Grid item xs={3}>
              <TextField
                label="周期"
                type="number"
                value={ind.period}
                onChange={(e) => updateIndicator(idx, 'period', parseInt(e.target.value))}
                size="small"
                fullWidth
              />
            </Grid>
            <Grid item xs={2}>
              <IconButton onClick={() => removeIndicator(idx)} size="small" color="error">
                <DeleteIcon />
              </IconButton>
            </Grid>
          </Grid>
        ))}
        <Button startIcon={<AddIcon />} onClick={addIndicator} size="small" sx={{ mb: 2 }}>
          添加指标
        </Button>

        <Button 
          type="submit" 
          variant="contained" 
          fullWidth 
          size="large"
          disabled={loading}
          sx={{ mt: 2 }}
        >
          {loading ? '运行中...' : '运行回测'}
        </Button>
      </Box>
    </Paper>
  );
}
