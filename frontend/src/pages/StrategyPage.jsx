import { useState, useEffect } from 'react';
import { Tabs, message, Card, Button, Space } from 'antd';
import StrategyList from '../components/StrategyList';
import StrategyEditor from '../components/StrategyEditor';
import BacktestRunner from '../components/BacktestRunner';
import BacktestHistory from '../components/BacktestHistory';
import { strategyApi } from '../services/api';

const { TabPane } = Tabs;

export default function StrategyPage() {
  const [activeTab, setActiveTab] = useState('1');
  const [strategies, setStrategies] = useState([]);
  const [selectedStrategy, setSelectedStrategy] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStrategies();
  }, []);

  const loadStrategies = async () => {
    try {
      setLoading(true);
      const response = await strategyApi.list();
      setStrategies(response.data);
    } catch (error) {
      console.error('Failed to load strategies:', error);
      message.error(error.message || '加载策略列表失败，请检查网络连接');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (key) => {
    setActiveTab(key);
  };

  const handleStrategyCreated = (strategy) => {
    setStrategies([strategy, ...strategies]);
    message.success(`策略 "${strategy.name}" 创建成功`);
    setActiveTab('1'); // Switch to list tab
  };

  const handleRunBacktest = (strategy) => {
    setSelectedStrategy(strategy);
    setActiveTab('3'); // Switch to backtest tab
  };

  const handleBacktestComplete = (result) => {
    message.success(`回测完成！总收益率: ${(result.metrics.total_return * 100).toFixed(2)}%`);
    setActiveTab('4'); // Switch to history tab
  };

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>策略中心</h2>
      
      <Card>
        <Tabs 
          activeKey={activeTab} 
          onChange={handleTabChange}
          type="card"
        >
          <TabPane tab="策略列表" key="1">
            <StrategyList 
              strategies={strategies} 
              onRefresh={loadStrategies}
              onRunBacktest={handleRunBacktest}
            />
          </TabPane>
          
          <TabPane tab="创建策略" key="2">
            <StrategyEditor onSave={handleStrategyCreated} />
          </TabPane>
          
          <TabPane tab="运行回测" key="3">
            <BacktestRunner 
              strategy={selectedStrategy}
              strategies={strategies}
              onComplete={handleBacktestComplete}
            />
          </TabPane>
          
          <TabPane tab="回测历史" key="4">
            <BacktestHistory />
          </TabPane>
        </Tabs>
      </Card>
    </div>
  );
}
