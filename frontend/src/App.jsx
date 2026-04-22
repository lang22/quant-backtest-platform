import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { AppBar, Toolbar, Button, Container, Typography } from '@mui/material'
import StrategyPage from './pages/StrategyPage'
import BacktestPage from './pages/BacktestPage'

function App() {
  return (
    <BrowserRouter>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Quant Backtest Platform
          </Typography>
          <Button color="inherit" component={Link} to="/">策略管理</Button>
          <Button color="inherit" component={Link} to="/backtest">回测</Button>
        </Toolbar>
      </AppBar>
      
      <Container maxWidth="lg" sx={{ mt: 4 }}>
        <Routes>
          <Route path="/" element={<StrategyPage />} />
          <Route path="/backtest" element={<BacktestPage />} />
        </Routes>
      </Container>
    </BrowserRouter>
  )
}

export default App
