import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import ComparePage from './pages/ComparePage';
import RecommendPage from './pages/RecommendPage';
import FundDetailPage from './pages/FundDetailPage';
import CalculatorPage from './pages/CalculatorPage';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50 text-gray-900">
        <Navbar />
        <main className="container mx-auto p-4">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/recommend" element={<RecommendPage />} />
            <Route path="/calculator" element={<CalculatorPage />} />
            <Route path="/fund/:id" element={<FundDetailPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
