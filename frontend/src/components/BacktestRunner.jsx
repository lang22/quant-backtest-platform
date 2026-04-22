import { useState, useEffect } from 'react';
import {
  Steps, Form, Input, Select, Button, Card, Typography, 
  InputNumber, Alert, message, Tag, Row, Col
} from 'antd';
import { PlayCircleOutlined } from '@ant-design/icons';
import { strategyApi } from '../services/api';

const { Option } = Select;

const steps = ['选择策略', '配置回测', '运行'];

const stockOptions = [
  { symbol: '000001.SZ', name: '平安银行' },
  { symbol: '000002.SZ', name: '万科A' },
  { symbol: '600000.SH', name: '浦发银行' },
  { symbol: '600519.SH', name: '贵州茅台' },
  { symbol: '000858.SZ', name: '五粮液' }
];

export default function BacktestRunner({ strategy, strategies, onComplete }) {
  const [activeStep, setActiveStep] = useState(0);
  const [selectedStrategy, setSelectedStrategy] = useState(strategy);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  
  const [config, setConfig] = useState({
    name: '',
    universe: ['000001.SZ'],
    start_date: '2023-01-01',
    end_date: '2023-12-31',
    initial_capital: 100000,
    data_source: 'mock',
    commission_rate: 0.0003,
    slippage: 0.001
  });

  useEffect(() => {
    if (strategy) {
      setSelectedStrategy(strategy);
      setActiveStep(1);
    }
  }, [strategy]);

  const handleNext = () => {
    setActiveStep((prev) => prev + 1);
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

  const handleRunBacktest = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await strategyApi.runBacktest(selectedStrategy.id, config);
      setResult(response.data);
      onComplete?.(response.data);
      handleNext();
    } catch (err) {
      console.error('回测错误:', err);
      const errorMessage = err?.message || err?.userMessage || JSON.stringify(err) || '回测执行失败';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = () => {
    switch (activeStep) {
      case 0:
        return (
          <div style={{ marginTop: 16 }}>
            <Typography.Text>选择一个策略进行回测</Typography.Text>
            
            {strategies.length === 0 ? (
              <Alert 
                message="暂无策略，请先创建策略" 
                type="info" 
                showIcon 
                style={{ marginTop: 16 }} 
              />
            ) : (
              <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                {strategies.map((s) => (
                  <Col xs={24} md={12} key={s.id}>
                    <Card 
                      hoverable
                      style={{ 
                        border: selectedStrategy?.id === s.id ? 2 : 0,
                        borderColor: '#1890ff',
                        cursor: 'pointer'
                      }}
                      onClick={() => setSelectedStrategy(s)}
                    >
                      <Typography.Title level={5}>{s.name}</Typography.Title>
                      <Typography.Text type="secondary">
                        {s.description || '无描述'}
                      </Typography.Text>
                      <div style={{ marginTop: 8 }}>
                        <Tag>{s.category}</Tag>
                        <Tag>{s.indicators?.length || 0} 指标</Tag>
                        <Tag>{s.signals?.length || 0} 信号</Tag>
                      </div>
                    </Card>
                  </Col>
                ))}
              </Row>
            )}
            
            <div style={{ marginTop: 24 }}>
              <Button
                type="primary"
                onClick={handleNext}
                disabled={!selectedStrategy}
              >
                下一步
              </Button>
            </div>
          </div>
        );
      
      case 1:
        return (
          <div style={{ marginTop: 16 }}>
            <Typography.Title level={5}>
              回测配置: {selectedStrategy?.name}
            </Typography.Title>
            
            {error && (
              <Alert 
                message={error} 
                type="error" 
                showIcon 
                style={{ marginBottom: 16 }} 
              />
            )}
            
            <Form layout="vertical">
              <Form.Item label="回测名称">
                <Input 
                  placeholder="如: 2023年双均线回测"
                  value={config.name}
                  onChange={(e) => setConfig({ ...config, name: e.target.value })}
                />
              </Form.Item>
              
              <Form.Item label="选择股票池">
                <Select
                  mode="multiple"
                  placeholder="请选择股票"
                  value={config.universe}
                  onChange={(value) => setConfig({ ...config, universe: value })}
                  style={{ width: '100%' }}
                >
                  {stockOptions.map(stock => (
                    <Option key={stock.symbol} value={stock.symbol}>
                      {stock.symbol} - {stock.name}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
              
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label="开始日期">
                    <Input 
                      type="date"
                      value={config.start_date}
                      onChange={(e) => setConfig({ ...config, start_date: e.target.value })}
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="结束日期">
                    <Input 
                      type="date"
                      value={config.end_date}
                      onChange={(e) => setConfig({ ...config, end_date: e.target.value })}
                    />
                  </Form.Item>
                </Col>
              </Row>
              
              <Form.Item label="初始资金">
                <InputNumber
                  value={config.initial_capital}
                  onChange={(value) => setConfig({ ...config, initial_capital: value })}
                  min={1000}
                  style={{ width: '100%' }}
                />
              </Form.Item>
              
              <Form.Item label="数据源">
                <Select
                  value={config.data_source}
                  onChange={(value) => setConfig({ ...config, data_source: value })}
                  style={{ width: 200 }}
                >
                  <Option value="mock">模拟数据</Option>
                  <Option value="akshare">AkShare (真实数据)</Option>
                </Select>
              </Form.Item>
            </Form>
            
            <div style={{ marginTop: 24 }}>
              <Button onClick={handleBack} style={{ marginRight: 8 }}>
                上一步
              </Button>
              <Button
                type="primary"
                icon={<PlayCircleOutlined />}
                onClick={handleRunBacktest}
                loading={loading}
                disabled={loading || config.universe.length === 0}
              >
                {loading ? '运行中...' : '运行回测'}
              </Button>
            </div>
          </div>
        );
      
      case 2:
        return result ? (
          <div style={{ marginTop: 16 }}>
            <Alert message="回测完成！" type="success" showIcon style={{ marginBottom: 16 }} />
            
            <Card title={`回测结果: ${result.config.name || '未命名'}`}>
              <Row gutter={[16, 16]}>
                <Col span={6}>
                  <Typography.Text type="secondary">总收益率</Typography.Text>
                  <Typography.Title level={3} style={{ 
                    color: result.metrics.total_return >= 0 ? '#52c41a' : '#ff4d4f',
                    margin: 0
                  }}>
                    {(result.metrics.total_return * 100).toFixed(2)}%
                  </Typography.Title>
                </Col>
                <Col span={6}>
                  <Typography.Text type="secondary">年化收益</Typography.Text>
                  <Typography.Title level={3} style={{ margin: 0 }}>
                    {(result.metrics.annual_return * 100).toFixed(2)}%
                  </Typography.Title>
                </Col>
                <Col span={6}>
                  <Typography.Text type="secondary">夏普比率</Typography.Text>
                  <Typography.Title level={3} style={{ margin: 0 }}>
                    {result.metrics.sharpe_ratio.toFixed(2)}
                  </Typography.Title>
                </Col>
                <Col span={6}>
                  <Typography.Text type="secondary">最大回撤</Typography.Text>
                  <Typography.Title level={3} style={{ color: '#ff4d4f', margin: 0 }}>
                    {(result.metrics.max_drawdown * 100).toFixed(2)}%
                  </Typography.Title>
                </Col>
              </Row>
              
              <div style={{ marginTop: 16 }}>
                <Typography.Text>
                  交易次数: {result.metrics.total_trades || 0} | 
                  胜率: {((result.metrics.win_rate || 0) * 100).toFixed(1)}% |
                  运行时间: {(result.duration_seconds || 0).toFixed(2)}s
                </Typography.Text>
              </div>
            </Card>
          </div>
        ) : (
          <div style={{ marginTop: 16 }}>
            {error && (
              <Alert message={error} type="error" showIcon />
            )}
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div>
      <Typography.Title level={5} style={{ marginBottom: 16 }}>运行回测</Typography.Title>
      
      <Steps 
        current={activeStep} 
        items={steps.map(label => ({ title: label }))}
        style={{ marginBottom: 24 }}
      />
      
      <Card>
        {renderStepContent()}
      </Card>
    </div>
  );
}
