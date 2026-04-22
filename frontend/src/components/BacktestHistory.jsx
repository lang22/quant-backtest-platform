import { useState, useEffect } from 'react';
import {
  Table, Tag, Space, Button, Modal, Card, Typography, Row, Col, Popconfirm, message
} from 'antd';
import { EyeOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { backtestApi } from '../services/api';

const statusColors = {
  running: 'warning',
  completed: 'success',
  failed: 'error'
};

const statusLabels = {
  running: '运行中',
  completed: '已完成',
  failed: '失败'
};

export default function BacktestHistory() {
  const [backtests, setBacktests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedBacktest, setSelectedBacktest] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  useEffect(() => {
    loadBacktests();
  }, []);

  const loadBacktests = async () => {
    setLoading(true);
    try {
      const response = await backtestApi.list();
      setBacktests(response.data);
    } catch (error) {
      console.error('Failed to load backtests:', error);
      message.error('加载回测记录失败');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (backtest) => {
    try {
      const response = await backtestApi.get(backtest.id);
      setSelectedBacktest(response.data);
      setDetailModalOpen(true);
    } catch (error) {
      console.error('Failed to load backtest detail:', error);
      message.error('加载回测详情失败');
    }
  };

  const handleDelete = async (backtest) => {
    try {
      await backtestApi.delete(backtest.id);
      message.success('删除成功');
      loadBacktests();
    } catch (error) {
      console.error('Failed to delete backtest:', error);
      message.error('删除失败');
    }
  };

  const formatReturn = (value) => {
    if (value === null || value === undefined) return '-';
    const percent = (value * 100).toFixed(2);
    return `${percent}%`;
  };

  const columns = [
    {
      title: '回测名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => <span style={{ fontWeight: 500 }}>{text}</span>
    },
    {
      title: '策略',
      dataIndex: 'strategy_name',
      key: 'strategy_name'
    },
    {
      title: '时间范围',
      key: 'date_range',
      render: (_, record) => (
        <Typography.Text>
          {record.start_date} ~ {record.end_date}
        </Typography.Text>
      )
    },
    {
      title: '总收益率',
      dataIndex: 'total_return',
      key: 'total_return',
      render: (value) => (
        <Typography.Text 
          style={{ 
            color: value >= 0 ? '#52c41a' : '#ff4d4f',
            fontWeight: 500
          }}
        >
          {formatReturn(value)}
        </Typography.Text>
      ),
      sorter: (a, b) => (a.total_return || 0) - (b.total_return || 0)
    },
    {
      title: '夏普比率',
      dataIndex: 'sharpe_ratio',
      key: 'sharpe_ratio',
      render: (value) => value?.toFixed(2) || '-'
    },
    {
      title: '最大回撤',
      dataIndex: 'max_drawdown',
      key: 'max_drawdown',
      render: (value) => (
        <Typography.Text style={{ color: '#ff4d4f' }}>
          {formatReturn(value)}
        </Typography.Text>
      ),
      sorter: (a, b) => (a.max_drawdown || 0) - (b.max_drawdown || 0)
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={statusColors[status] || 'default'}>
          {statusLabels[status] || status}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'actions',
      render: (_, record) => (
        <Space size="small">
          <Button 
            type="link" 
            icon={<EyeOutlined />} 
            onClick={() => handleViewDetail(record)}
          />
          <Popconfirm
            title="确认删除"
            description={`确定要删除回测 "${record.name}" 吗？`}
            onConfirm={() => handleDelete(record)}
            okText="删除"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 16, fontWeight: 500 }}>回测历史</span>
        <Button icon={<ReloadOutlined />} onClick={loadBacktests} loading={loading}>
          刷新
        </Button>
      </div>

      {backtests.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: 40 }}>
          <span style={{ color: '#999' }}>暂无回测记录，请先运行回测</span>
        </Card>
      ) : (
        <Table 
          columns={columns} 
          dataSource={backtests} 
          rowKey="id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`
          }}
        />
      )}

      {/* 详情弹窗 */}
      <Modal
        title="回测详情"
        open={detailModalOpen}
        onCancel={() => {
          setDetailModalOpen(false);
          setSelectedBacktest(null);
        }}
        footer={[
          <Button key="close" onClick={() => setDetailModalOpen(false)}>
            关闭
          </Button>
        ]}
        width={800}
      >
        {selectedBacktest && (
          <div>
            <Typography.Title level={5}>
              {selectedBacktest.name || `回测 #${selectedBacktest.id}`}
            </Typography.Title>
            <Typography.Text type="secondary">
              策略: {selectedBacktest.strategy_name}
            </Typography.Text>
            
            {/* 回测指标 */}
            <Card title="绩效指标" size="small" style={{ marginTop: 16 }}>
              <Row gutter={[16, 8]}>
                <Col span={8}>
                  <Typography.Text type="secondary">总收益率</Typography.Text>
                  <Typography.Title level={4} style={{ 
                    color: selectedBacktest.metrics?.total_return >= 0 ? '#52c41a' : '#ff4d4f',
                    margin: 0
                  }}>
                    {formatReturn(selectedBacktest.metrics?.total_return)}
                  </Typography.Title>
                </Col>
                <Col span={8}>
                  <Typography.Text type="secondary">年化收益</Typography.Text>
                  <Typography.Title level={4} style={{ margin: 0 }}>
                    {formatReturn(selectedBacktest.metrics?.annual_return)}
                  </Typography.Title>
                </Col>
                <Col span={8}>
                  <Typography.Text type="secondary">夏普比率</Typography.Text>
                  <Typography.Title level={4} style={{ margin: 0 }}>
                    {selectedBacktest.metrics?.sharpe_ratio?.toFixed(2) || '-'}
                  </Typography.Title>
                </Col>
                <Col span={8}>
                  <Typography.Text type="secondary">最大回撤</Typography.Text>
                  <Typography.Title level={4} style={{ color: '#ff4d4f', margin: 0 }}>
                    {formatReturn(selectedBacktest.metrics?.max_drawdown)}
                  </Typography.Title>
                </Col>
                <Col span={8}>
                  <Typography.Text type="secondary">年化波动率</Typography.Text>
                  <Typography.Title level={4} style={{ margin: 0 }}>
                    {formatReturn(selectedBacktest.metrics?.volatility)}
                  </Typography.Title>
                </Col>
                <Col span={8}>
                  <Typography.Text type="secondary">盈亏比</Typography.Text>
                  <Typography.Title level={4} style={{ margin: 0 }}>
                    {selectedBacktest.metrics?.profit_factor?.toFixed(2) || '-'}
                  </Typography.Title>
                </Col>
              </Row>
            </Card>

            {/* 交易统计 */}
            <Card title="交易统计" size="small" style={{ marginTop: 16 }}>
              <Row gutter={[16, 8]}>
                <Col span={8}>
                  <Typography.Text type="secondary">总交易次数</Typography.Text>
                  <Typography.Text style={{ display: 'block', fontSize: 16 }}>
                    {selectedBacktest.metrics?.total_trades || 0}
                  </Typography.Text>
                </Col>
                <Col span={8}>
                  <Typography.Text type="secondary">胜率</Typography.Text>
                  <Typography.Text style={{ display: 'block', fontSize: 16 }}>
                    {((selectedBacktest.metrics?.win_rate || 0) * 100).toFixed(1)}%
                  </Typography.Text>
                </Col>
                <Col span={8}>
                  <Typography.Text type="secondary">盈亏比</Typography.Text>
                  <Typography.Text style={{ display: 'block', fontSize: 16 }}>
                    {selectedBacktest.metrics?.profit_factor?.toFixed(2) || '-'}
                  </Typography.Text>
                </Col>
              </Row>
            </Card>

            {/* 交易记录 */}
            {selectedBacktest.trades && selectedBacktest.trades.length > 0 && (
              <Card title="交易记录" size="small" style={{ marginTop: 16 }}>
                <Table
                  dataSource={selectedBacktest.trades}
                  rowKey={(record, index) => index}
                  size="small"
                  pagination={{ pageSize: 5 }}
                  columns={[
                    { title: '日期', dataIndex: 'date', key: 'date' },
                    { title: '股票', dataIndex: 'symbol', key: 'symbol' },
                    { 
                      title: '动作', 
                      dataIndex: 'action', 
                      key: 'action',
                      render: (action) => (
                        <Tag color={action === 'buy' ? 'green' : 'red'}>
                          {action === 'buy' ? '买入' : '卖出'}
                        </Tag>
                      )
                    },
                    { title: '价格', dataIndex: 'price', key: 'price', render: (v) => v?.toFixed(2) },
                    { title: '数量', dataIndex: 'shares', key: 'shares' },
                    { title: '金额', dataIndex: 'amount', key: 'amount', render: (v) => v?.toFixed(2) }
                  ]}
                />
              </Card>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
