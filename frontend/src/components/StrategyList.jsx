import { useState } from 'react';
import { 
  Table, Tag, Space, Button, Popconfirm, message, Modal, Card 
} from 'antd';
import { PlayCircleOutlined, EditOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import StrategyEditor from './StrategyEditor';

const categoryLabels = {
  trend: '趋势策略',
  mean_reversion: '均值回归',
  momentum: '动量策略',
  custom: '自定义'
};

const categoryColors = {
  trend: 'blue',
  mean_reversion: 'green',
  momentum: 'orange',
  custom: 'default'
};

export default function StrategyList({ strategies, onRefresh, onRunBacktest }) {
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingStrategy, setEditingStrategy] = useState(null);

  const handleDelete = async (record) => {
    try {
      await fetch(`/api/v1/strategies/${record.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });
      message.success('策略已删除');
      onRefresh();
    } catch (error) {
      console.error('Failed to delete strategy:', error);
      message.error('删除失败');
    }
  };

  const openEditModal = (strategy) => {
    setEditingStrategy(strategy);
    setEditModalOpen(true);
  };

  const handleEditSuccess = () => {
    setEditModalOpen(false);
    setEditingStrategy(null);
    onRefresh();
  };

  const columns = [
    {
      title: '策略名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => <span style={{ fontWeight: 500 }}>{text}</span>
    },
    {
      title: '类别',
      dataIndex: 'category',
      key: 'category',
      render: (category) => (
        <Tag color={categoryColors[category] || 'default'}>
          {categoryLabels[category] || category}
        </Tag>
      )
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (text) => text || '-'
    },
    {
      title: '技术指标',
      dataIndex: 'indicators',
      key: 'indicators',
      render: (indicators) => indicators?.length || 0
    },
    {
      title: '信号规则',
      dataIndex: 'signals',
      key: 'signals',
      render: (signals) => signals?.length || 0
    },
    {
      title: '回测次数',
      dataIndex: 'backtest_count',
      key: 'backtest_count',
      render: (count) => count || 0
    },
    {
      title: '操作',
      key: 'actions',
      render: (_, record) => (
        <Space size="small">
          <Button 
            type="link" 
            icon={<PlayCircleOutlined />} 
            onClick={() => onRunBacktest(record)}
          />
          <Button 
            type="link" 
            icon={<EditOutlined />} 
            onClick={() => openEditModal(record)}
          />
          <Popconfirm
            title="确认删除"
            description={`确定要删除策略 "${record.name}" 吗？`}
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
        <span style={{ fontSize: 16, fontWeight: 500 }}>我的策略</span>
        <Button icon={<ReloadOutlined />} onClick={onRefresh}>
          刷新
        </Button>
      </div>

      {strategies.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: 40 }}>
          <span style={{ color: '#999' }}>暂无策略，点击"创建策略"标签页添加</span>
        </Card>
      ) : (
        <Table 
          columns={columns} 
          dataSource={strategies} 
          rowKey="id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`
          }}
        />
      )}

      <Modal
        title="编辑策略"
        open={editModalOpen}
        onCancel={() => {
          setEditModalOpen(false);
          setEditingStrategy(null);
        }}
        footer={null}
        width={800}
        destroyOnClose
      >
        <StrategyEditor 
          editingStrategy={editingStrategy}
          onSave={handleEditSuccess}
          onCancel={() => {
            setEditModalOpen(false);
            setEditingStrategy(null);
          }}
        />
      </Modal>
    </div>
  );
}
