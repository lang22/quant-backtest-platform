import { useState } from 'react';
import {
  Steps, Form, Input, Select, Button, Card, Space, Typography, 
  InputNumber, Divider, Tag, message, Alert
} from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { strategyApi } from '../services/api';

const { TextArea } = Input;
const { Option } = Select;

const steps = ['基本信息', '技术指标', '交易信号', '风险管理'];

const indicatorTypes = [
  { value: 'sma', label: '简单移动平均 (SMA)' },
  { value: 'ema', label: '指数移动平均 (EMA)' },
  { value: 'rsi', label: '相对强弱指标 (RSI)' },
  { value: 'macd', label: 'MACD' },
  { value: 'bollinger', label: '布林带' }
];

const categories = [
  { value: 'trend', label: '趋势策略' },
  { value: 'mean_reversion', label: '均值回归' },
  { value: 'momentum', label: '动量策略' },
  { value: 'custom', label: '自定义' }
];

export default function StrategyEditor({ editingStrategy, onSave, onCancel }) {
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState(null);
  const [form] = Form.useForm();
  
  const isEditing = !!editingStrategy;

  const [formData, setFormData] = useState(() => {
    if (editingStrategy) {
      return {
        name: editingStrategy.name,
        description: editingStrategy.description || '',
        category: editingStrategy.category || 'custom',
        tags: editingStrategy.tags || [],
        indicators: editingStrategy.indicators || [],
        signals: editingStrategy.signals || [],
        risk_management: editingStrategy.risk_management || {
          max_position: 0.95,
          max_position_per_stock: 0.3,
          stop_loss: 0.08,
          take_profit: 0.15
        }
      };
    }
    return {
      name: '',
      description: '',
      category: 'custom',
      tags: [],
      indicators: [],
      signals: [],
      risk_management: {
        max_position: 0.95,
        max_position_per_stock: 0.3,
        stop_loss: 0.08,
        take_profit: 0.15
      }
    };
  });

  const [newIndicator, setNewIndicator] = useState({
    name: '',
    type: 'sma',
    period: 20
  });

  const [newSignal, setNewSignal] = useState({
    name: '',
    condition: '',
    action: 'buy',
    weight: 1.0
  });

  const [newTag, setNewTag] = useState('');

  const handleNext = () => {
    if (activeStep === 0) {
      form.validateFields(['name']).then(() => {
        setActiveStep((prev) => prev + 1);
      }).catch(() => {});
    } else {
      setActiveStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

  const handleSave = async () => {
    setLoading(true);
    setFormError(null);
    
    try {
      if (isEditing) {
        await strategyApi.update(editingStrategy.id, formData);
        message.success('策略更新成功');
      } else {
        const response = await strategyApi.create(formData);
        onSave(response.data);
        return;
      }
      onSave?.();
    } catch (err) {
      setFormError(err.message || '保存失败');
    } finally {
      setLoading(false);
    }
  };

  const addIndicator = () => {
    if (!newIndicator.name) return;
    setFormData(prev => ({
      ...prev,
      indicators: [...prev.indicators, { ...newIndicator }]
    }));
    setNewIndicator({ name: '', type: 'sma', period: 20 });
  };

  const removeIndicator = (index) => {
    setFormData(prev => ({
      ...prev,
      indicators: prev.indicators.filter((_, i) => i !== index)
    }));
  };

  const addSignal = () => {
    if (!newSignal.name || !newSignal.condition) return;
    setFormData(prev => ({
      ...prev,
      signals: [...prev.signals, { ...newSignal }]
    }));
    setNewSignal({ name: '', condition: '', action: 'buy', weight: 1.0 });
  };

  const removeSignal = (index) => {
    setFormData(prev => ({
      ...prev,
      signals: prev.signals.filter((_, i) => i !== index)
    }));
  };

  const addTag = () => {
    if (!newTag || formData.tags.includes(newTag)) return;
    setFormData(prev => ({
      ...prev,
      tags: [...prev.tags, newTag]
    }));
    setNewTag('');
  };

  const removeTag = (tag) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }));
  };

  const renderStepContent = () => {
    switch (activeStep) {
      case 0:
        return (
          <div style={{ marginTop: 16 }}>
            <Form.Item 
              label="策略名称" 
              name="name"
              rules={[{ required: true, message: '请输入策略名称' }]}
            >
              <Input 
                placeholder="请输入策略名称"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </Form.Item>
            
            <Form.Item label="策略描述">
              <TextArea 
                rows={3}
                placeholder="请输入策略描述"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </Form.Item>
            
            <Form.Item label="策略类别">
              <Select 
                value={formData.category}
                onChange={(value) => setFormData({ ...formData, category: value })}
                style={{ width: 200 }}
              >
                {categories.map(cat => (
                  <Option key={cat.value} value={cat.value}>{cat.label}</Option>
                ))}
              </Select>
            </Form.Item>
            
            <Form.Item label="标签">
              <Space direction="vertical" style={{ width: '100%' }}>
                <Space>
                  <Input 
                    placeholder="输入标签后按回车添加"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onPressEnter={addTag}
                    style={{ width: 200 }}
                  />
                  <Button icon={<PlusOutlined />} onClick={addTag}>添加</Button>
                </Space>
                <div>
                  {formData.tags.map(tag => (
                    <Tag 
                      key={tag} 
                      closable 
                      onClose={() => removeTag(tag)}
                      style={{ marginBottom: 4 }}
                    >
                      {tag}
                    </Tag>
                  ))}
                </div>
              </Space>
            </Form.Item>
          </div>
        );
      
      case 1:
        return (
          <div style={{ marginTop: 16 }}>
            <Typography.Text>添加技术指标</Typography.Text>
            <Card size="small" style={{ marginTop: 8, marginBottom: 16 }}>
              <Space direction="vertical" style={{ width: '100%' }}>
                <Space wrap>
                  <Input 
                    placeholder="指标名称 如: ma20"
                    value={newIndicator.name}
                    onChange={(e) => setNewIndicator({ ...newIndicator, name: e.target.value })}
                    style={{ width: 150 }}
                  />
                  <Select 
                    value={newIndicator.type}
                    onChange={(value) => setNewIndicator({ ...newIndicator, type: value })}
                    style={{ width: 180 }}
                  >
                    {indicatorTypes.map(type => (
                      <Option key={type.value} value={type.value}>{type.label}</Option>
                    ))}
                  </Select>
                  <InputNumber 
                    placeholder="周期"
                    value={newIndicator.period}
                    onChange={(value) => setNewIndicator({ ...newIndicator, period: value })}
                    min={1}
                    style={{ width: 80 }}
                  />
                  <Button type="primary" icon={<PlusOutlined />} onClick={addIndicator}>
                    添加
                  </Button>
                </Space>
              </Space>
            </Card>
            
            <Divider>已添加指标</Divider>
            
            {formData.indicators.length === 0 ? (
              <Typography.Text type="secondary">暂无指标</Typography.Text>
            ) : (
              formData.indicators.map((ind, index) => (
                <Card 
                  key={index} 
                  size="small" 
                  style={{ marginBottom: 8 }}
                  title={<strong>{ind.name}</strong>}
                  extra={
                    <Button 
                      type="text" 
                      danger 
                      icon={<DeleteOutlined />}
                      onClick={() => removeIndicator(index)}
                    />
                  }
                >
                  <Typography.Text type="secondary">
                    {indicatorTypes.find(t => t.value === ind.type)?.label} (周期: {ind.period})
                  </Typography.Text>
                </Card>
              ))
            )}
          </div>
        );
      
      case 2:
        return (
          <div style={{ marginTop: 16 }}>
            <Typography.Text>添加交易信号</Typography.Text>
            <Card size="small" style={{ marginTop: 8, marginBottom: 16 }}>
              <Space direction="vertical" style={{ width: '100%' }}>
                <Input 
                  placeholder="信号名称 如: 金叉买入"
                  value={newSignal.name}
                  onChange={(e) => setNewSignal({ ...newSignal, name: e.target.value })}
                  style={{ marginBottom: 8 }}
                />
                <Input 
                  placeholder="条件表达式 如: close > ma20 and ma5 > ma20"
                  value={newSignal.condition}
                  onChange={(e) => setNewSignal({ ...newSignal, condition: e.target.value })}
                  style={{ marginBottom: 8 }}
                />
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  可用变量: close, open, high, low, volume, 以及自定义指标名
                </Typography.Text>
                <Space wrap style={{ marginTop: 8 }}>
                  <Select 
                    value={newSignal.action}
                    onChange={(value) => setNewSignal({ ...newSignal, action: value })}
                    style={{ width: 100 }}
                  >
                    <Option value="buy">买入</Option>
                    <Option value="sell">卖出</Option>
                    <Option value="hold">持有</Option>
                  </Select>
                  <InputNumber 
                    placeholder="信号权重"
                    value={newSignal.weight}
                    onChange={(value) => setNewSignal({ ...newSignal, weight: value })}
                    min={0}
                    max={1}
                    step={0.1}
                    style={{ width: 100 }}
                  />
                  <Button type="primary" icon={<PlusOutlined />} onClick={addSignal}>
                    添加信号
                  </Button>
                </Space>
              </Space>
            </Card>
            
            <Divider>已添加信号</Divider>
            
            {formData.signals.length === 0 ? (
              <Typography.Text type="secondary">暂无信号</Typography.Text>
            ) : (
              formData.signals.map((sig, index) => (
                <Card 
                  key={index} 
                  size="small" 
                  style={{ marginBottom: 8 }}
                  title={<strong>{sig.name}</strong>}
                  extra={
                    <Button 
                      type="text" 
                      danger 
                      icon={<DeleteOutlined />}
                      onClick={() => removeSignal(index)}
                    />
                  }
                >
                  <Typography.Text type="secondary">
                    条件: {sig.condition} | 动作: {sig.action === 'buy' ? '买入' : sig.action === 'sell' ? '卖出' : '持有'} | 权重: {sig.weight}
                  </Typography.Text>
                </Card>
              ))
            )}
          </div>
        );
      
      case 3:
        return (
          <div style={{ marginTop: 16 }}>
            <Form.Item label="最大仓位比例" style={{ marginBottom: 16 }}>
              <InputNumber
                value={formData.risk_management.max_position}
                onChange={(value) => setFormData({
                  ...formData,
                  risk_management: { ...formData.risk_management, max_position: value }
                })}
                min={0}
                max={1}
                step={0.05}
                style={{ width: 200 }}
              />
              <Typography.Text type="secondary" style={{ marginLeft: 8 }}>
                占总资金的最大比例
              </Typography.Text>
            </Form.Item>
            
            <Form.Item label="单只股票最大仓位" style={{ marginBottom: 16 }}>
              <InputNumber
                value={formData.risk_management.max_position_per_stock}
                onChange={(value) => setFormData({
                  ...formData,
                  risk_management: { ...formData.risk_management, max_position_per_stock: value }
                })}
                min={0}
                max={1}
                step={0.05}
                style={{ width: 200 }}
              />
            </Form.Item>
            
            <Form.Item label="止损比例" style={{ marginBottom: 16 }}>
              <InputNumber
                value={formData.risk_management.stop_loss}
                onChange={(value) => setFormData({
                  ...formData,
                  risk_management: { ...formData.risk_management, stop_loss: value }
                })}
                min={0}
                max={1}
                step={0.01}
                style={{ width: 200 }}
              />
              <Typography.Text type="secondary" style={{ marginLeft: 8 }}>
                亏损达到此比例自动卖出
              </Typography.Text>
            </Form.Item>
            
            <Form.Item label="止盈比例" style={{ marginBottom: 16 }}>
              <InputNumber
                value={formData.risk_management.take_profit}
                onChange={(value) => setFormData({
                  ...formData,
                  risk_management: { ...formData.risk_management, take_profit: value }
                })}
                min={0}
                max={1}
                step={0.01}
                style={{ width: 200 }}
              />
              <Typography.Text type="secondary" style={{ marginLeft: 8 }}>
                盈利达到此比例自动卖出
              </Typography.Text>
            </Form.Item>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div>
      <Typography.Title level={5} style={{ marginBottom: 16 }}>
        {isEditing ? '编辑策略' : '创建新策略'}
      </Typography.Title>
      
      {formError && (
        <Alert message={formError} type="error" showIcon style={{ marginBottom: 16 }} />
      )}
      
      <Steps 
        current={activeStep} 
        items={steps.map(label => ({ title: label }))}
        style={{ marginBottom: 24 }}
      />
      
      {renderStepContent()}
      
      <div style={{ marginTop: 24, display: 'flex', gap: 8 }}>
        {activeStep > 0 && (
          <Button onClick={handleBack}>上一步</Button>
        )}
        {activeStep < steps.length - 1 ? (
          <Button type="primary" onClick={handleNext}>
            下一步
          </Button>
        ) : (
          <Button 
            type="primary" 
            onClick={handleSave}
            loading={loading}
          >
            {isEditing ? '保存修改' : '保存策略'}
          </Button>
        )}
        {isEditing && onCancel && (
          <Button onClick={onCancel}>取消</Button>
        )}
      </div>
    </div>
  );
}
