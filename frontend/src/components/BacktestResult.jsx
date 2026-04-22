import { Paper, Typography, Grid, Box, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import EquityChart from './EquityChart';

export default function BacktestResult({ result }) {
  if (!result) return null;

  const metrics = [
    { label: '总收益率', value: `${(result.total_return * 100).toFixed(2)}%`, color: result.total_return >= 0 ? 'success.main' : 'error.main' },
    { label: '年化收益率', value: `${(result.annual_return * 100).toFixed(2)}%`, color: result.annual_return >= 0 ? 'success.main' : 'error.main' },
    { label: '夏普比率', value: result.sharpe_ratio.toFixed(2) },
    { label: '最大回撤', value: `${(result.max_drawdown * 100).toFixed(2)}%`, color: 'error.main' },
    { label: '初始资金', value: `¥${result.initial_capital.toLocaleString()}` },
    { label: '最终资产', value: `¥${result.final_value.toLocaleString()}` },
  ];

  return (
    <Paper sx={{ p: 3, mt: 3 }}>
      <Typography variant="h6" gutterBottom>回测结果: {result.strategy_name}</Typography>
      
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {metrics.map((metric) => (
          <Grid item xs={6} md={4} key={metric.label}>
            <Box sx={{ 
              textAlign: 'center', 
              p: 2, 
              bgcolor: 'grey.100', 
              borderRadius: 1,
              border: '1px solid',
              borderColor: 'grey.300'
            }}>
              <Typography variant="body2" color="text.secondary">{metric.label}</Typography>
              <Typography variant="h6" sx={{ color: metric.color || 'text.primary' }}>
                {metric.value}
              </Typography>
            </Box>
          </Grid>
        ))}
      </Grid>

      <EquityChart dailyValues={result.daily_values} />
      
      <Typography variant="subtitle1" sx={{ mt: 3, mb: 1 }}>交易记录</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        共 {result.trades?.length || 0} 笔交易
      </Typography>
      
      {result.trades && result.trades.length > 0 && (
        <Table size="small" sx={{ maxHeight: 300, overflow: 'auto' }}>
          <TableHead>
            <TableRow>
              <TableCell>日期</TableCell>
              <TableCell>股票</TableCell>
              <TableCell>操作</TableCell>
              <TableCell align="right">价格</TableCell>
              <TableCell align="right">数量</TableCell>
              <TableCell align="right">金额</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {result.trades.slice(0, 10).map((trade, idx) => (
              <TableRow key={idx}>
                <TableCell>{trade.date}</TableCell>
                <TableCell>{trade.symbol}</TableCell>
                <TableCell sx={{ color: trade.action === 'buy' ? 'success.main' : 'error.main' }}>
                  {trade.action === 'buy' ? '买入' : '卖出'}
                </TableCell>
                <TableCell align="right">¥{trade.price.toFixed(2)}</TableCell>
                <TableCell align="right">{trade.shares}</TableCell>
                <TableCell align="right">¥{trade.amount.toFixed(2)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Paper>
  );
}
