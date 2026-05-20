import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { getFundDetail } from '../api/fundsApi';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorCard from '../components/ErrorCard';

const METRIC_CARDS = [
  { key: 'cagr1y',      label: 'CAGR 1Y',      format: 'pct',  icon: '📈', color: 'blue' },
  { key: 'cagr3y',      label: 'CAGR 3Y',      format: 'pct',  icon: '📊', color: 'indigo' },
  { key: 'cagr5y',      label: 'CAGR 5Y',      format: 'pct',  icon: '🚀', color: 'violet' },
  { key: 'volatility',  label: 'Volatility',    format: 'pct',  icon: '🌊', color: 'amber' },
  { key: 'sharpeRatio', label: 'Sharpe Ratio',  format: 'num',  icon: '⚡', color: 'cyan' },
  { key: 'maxDrawdown', label: 'Max Drawdown',  format: 'pct',  icon: '📉', color: 'rose' },
  { key: 'riskLevel',   label: 'Risk Level',    format: 'text', icon: '🛡️', color: 'emerald' },
];

const COLOR_MAP = {
  blue:    { bg: 'bg-blue-50',    border: 'border-blue-200',    text: 'text-blue-700',    value: 'text-blue-600' },
  indigo:  { bg: 'bg-indigo-50',  border: 'border-indigo-200',  text: 'text-indigo-700',  value: 'text-indigo-600' },
  violet:  { bg: 'bg-violet-50',  border: 'border-violet-200',  text: 'text-violet-700',  value: 'text-violet-600' },
  amber:   { bg: 'bg-amber-50',   border: 'border-amber-200',   text: 'text-amber-700',   value: 'text-amber-600' },
  cyan:    { bg: 'bg-cyan-50',    border: 'border-cyan-200',    text: 'text-cyan-700',    value: 'text-cyan-600' },
  rose:    { bg: 'bg-rose-50',    border: 'border-rose-200',    text: 'text-rose-700',    value: 'text-rose-600' },
  emerald: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', value: 'text-emerald-600' },
};

function formatMetric(value, format) {
  if (value === null || value === undefined) return '—';
  if (format === 'pct') return `${(value * 100).toFixed(2)}%`;
  if (format === 'num') return Number(value).toFixed(2);
  return value;
}

function getRiskBadge(level) {
  if (!level) return null;
  const styles = {
    LOW: 'bg-green-100 text-green-700',
    MEDIUM: 'bg-yellow-100 text-yellow-700',
    HIGH: 'bg-red-100 text-red-700',
  };
  return (
    <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${styles[level] || 'bg-gray-100 text-gray-600'}`}>
      {level}
    </span>
  );
}

export default function FundDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [fund, setFund] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDetail = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await getFundDetail(id);
        setFund(data);
      } catch (err) {
        const msg = err.response?.data?.message || err.message;
        setError(`Failed to load fund details: ${msg}`);
      } finally {
        setIsLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  const handleAddToCompare = () => {
    // Save to localStorage for ComparePage to pick up
    const existing = JSON.parse(localStorage.getItem('comparePreselect') || '[]');
    if (!existing.some((f) => f.schemeCode === fund.schemeCode)) {
      existing.push({ schemeCode: fund.schemeCode, schemeName: fund.fundName });
      localStorage.setItem('comparePreselect', JSON.stringify(existing));
    }
    navigate('/compare');
  };

  const chartData = (fund?.navHistory || []).map((p) => ({
    date: p.date,
    nav: parseFloat(p.nav),
  }));

  if (isLoading) {
    return <LoadingSpinner message="Loading fund details..." size="lg" center />;
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto py-10 px-4">
        <ErrorCard message={error} />
      </div>
    );
  }

  if (!fund) return null;

  return (
    <div className="max-w-6xl mx-auto py-8 sm:py-10 px-4">
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-blue-600 mb-4 sm:mb-6 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </button>

      {/* Fund header */}
      <div className="mb-6 sm:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-gray-800 leading-tight">
              {fund.fundName}
            </h1>
            <p className="mt-1 text-gray-500">{fund.fundHouse}</p>
            <div className="flex items-center gap-2 mt-3">
              {fund.category && (
                <span className="inline-block px-3 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700">
                  {fund.category}
                </span>
              )}
              {fund.subCategory && fund.subCategory !== fund.category && (
                <span className="inline-block px-3 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-600">
                  {fund.subCategory}
                </span>
              )}
              {fund.riskLevel && getRiskBadge(fund.riskLevel)}
            </div>
          </div>
          <button
            onClick={handleAddToCompare}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600
                       text-white font-semibold text-sm shadow-md
                       hover:from-blue-700 hover:to-indigo-700 transition-all duration-200"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add to Compare
          </button>
        </div>
      </div>

      {/* Metrics cards grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-10">
        {METRIC_CARDS.map((metric) => {
          const colors = COLOR_MAP[metric.color];
          const value = fund[metric.key];
          return (
            <div
              key={metric.key}
              className={`rounded-xl border p-4 ${colors.bg} ${colors.border} transition-all duration-200 hover:shadow-md`}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">{metric.icon}</span>
                <span className={`text-xs font-semibold uppercase tracking-wide ${colors.text}`}>
                  {metric.label}
                </span>
              </div>
              <div className={`text-2xl font-bold ${colors.value}`}>
                {metric.format === 'text'
                  ? getRiskBadge(value) || '—'
                  : formatMetric(value, metric.format)}
              </div>
            </div>
          );
        })}
      </div>

      {/* NAV chart */}
      {chartData.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">
            NAV History (Last 60 Months)
          </h2>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: '#9CA3AF' }}
                tickFormatter={(d) => {
                  const date = new Date(d);
                  return `${date.toLocaleString('default', { month: 'short' })} '${String(date.getFullYear()).slice(2)}`;
                }}
                interval="preserveStartEnd"
                minTickGap={60}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#9CA3AF' }}
                domain={['auto', 'auto']}
                tickFormatter={(v) => v.toFixed(0)}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E5E7EB',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  fontSize: '13px',
                }}
                formatter={(value) => [`₹${value.toFixed(4)}`, 'NAV']}
                labelFormatter={(label) => {
                  const d = new Date(label);
                  return d.toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short', year: 'numeric',
                  });
                }}
              />
              <Line
                type="monotone"
                dataKey="nav"
                stroke="#3B82F6"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: '#3B82F6' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
