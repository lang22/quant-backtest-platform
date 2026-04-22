import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

export default function EquityChart({ dailyValues }) {
  const chartRef = useRef(null);

  useEffect(() => {
    if (!dailyValues || dailyValues.length === 0) return;

    const chart = echarts.init(chartRef.current);
    
    const dates = dailyValues.map(dv => dv.date);
    const values = dailyValues.map(dv => dv.total_value);

    const option = {
      title: {
        text: '权益曲线',
        left: 'center'
      },
      tooltip: {
        trigger: 'axis',
        formatter: function(params) {
          const date = params[0].axisValue;
          const value = params[0].value;
          return `${date}<br/>总资产: ¥${value.toLocaleString()}`;
        }
      },
      xAxis: {
        type: 'category',
        data: dates,
        boundaryGap: false
      },
      yAxis: {
        type: 'value',
        name: '资产价值',
        axisLabel: {
          formatter: (value) => `¥${(value / 10000).toFixed(0)}万`
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      series: [{
        name: '总资产',
        data: values,
        type: 'line',
        smooth: true,
        symbol: 'none',
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(58, 77, 233, 0.8)' },
              { offset: 1, color: 'rgba(58, 77, 233, 0.1)' }
            ]
          }
        },
        lineStyle: {
          color: '#3a4de9',
          width: 2
        }
      }]
    };

    chart.setOption(option);
    
    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    
    return () => {
      chart.dispose();
      window.removeEventListener('resize', handleResize);
    };
  }, [dailyValues]);

  return <div ref={chartRef} style={{ width: '100%', height: '400px' }} />;
}
