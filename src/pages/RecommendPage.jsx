import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getRecommendations } from '../api/recommendApi';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorCard from '../components/ErrorCard';
import EmptyState from '../components/EmptyState';
import PortfolioProjection from '../components/PortfolioProjection';

const PIE_COLORS = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6'];

const RISK_OPTIONS = [
  { value: 'LOW', label: 'Low', desc: 'Conservative, stable returns', icon: '🛡️' },
  { value: 'MEDIUM', label: 'Medium', desc: 'Balanced risk & reward', icon: '⚖️' },
  { value: 'HIGH', label: 'High', desc: 'Aggressive growth', icon: '🚀' },
];

const HORIZON_OPTIONS = [
  { value: 'SHORT', label: 'Short', desc: '~1 year' },
  { value: 'MEDIUM', label: 'Medium', desc: '~3 years' },
  { value: 'LONG', label: 'Long', desc: '5+ years' },
];

function formatCurrency(value) {
  if (value === null || value === undefined) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export default function RecommendPage() {
  const [amount, setAmount] = useState('');
  const [riskAppetite, setRiskAppetite] = useState('MEDIUM');
  const [horizon, setHorizon] = useState('MEDIUM');
  const [numberOfFunds, setNumberOfFunds] = useState(3);
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [noFundsAvailable, setNoFundsAvailable] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const parsedAmount = parseInt(amount, 10);
    if (!parsedAmount || parsedAmount <= 0) {
      setError('Please enter a valid investment amount.');
      return;
    }

    setError(null);
    setIsLoading(true);
    setResult(null);
    setNoFundsAvailable(false);

    try {
      const data = await getRecommendations({
        amount: parsedAmount,
        riskAppetite,
        horizon,
        numberOfFunds,
      });
      if (!data?.allocations || data.allocations.length === 0) {
        setNoFundsAvailable(true);
      } else {
        setResult(data);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      if (msg.toLowerCase().includes('no funds')) {
        setNoFundsAvailable(true);
      } else {
        setError(`Recommendation failed: ${msg}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const pieData = result?.allocations?.map((a) => ({
    name: a.schemeName?.length > 30 ? a.schemeName.slice(0, 30) + '…' : a.schemeName,
    value: parseFloat(a.allocationPercent),
  })) || [];

  return (
    <div className="max-w-5xl mx-auto py-8 sm:py-10 px-4">
      {/* Header */}
      <div className="text-center mb-8 sm:mb-10">
        <h1 className="text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
          Smart Fund Recommender
        </h1>
        <p className="mt-2 text-gray-500 text-sm sm:text-base">
          Get personalized mutual fund allocation based on your risk profile
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto mb-12">
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 space-y-6">

          {/* Amount */}
          <div>
            <label htmlFor="invest-amount" className="block text-sm font-semibold text-gray-700 mb-2">
              Investment Amount
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">₹</span>
              <input
                id="invest-amount"
                type="number"
                min="1000"
                step="1000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 100000"
                className="w-full pl-8 pr-4 py-3 rounded-xl border border-gray-200 bg-gray-50
                           text-gray-800 placeholder-gray-400
                           focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                           transition-all"
              />
            </div>
          </div>

          {/* Risk Appetite */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Risk Appetite
            </label>
            <div className="grid grid-cols-3 gap-3">
              {RISK_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRiskAppetite(opt.value)}
                  className={`p-3 rounded-xl border-2 text-center transition-all duration-200
                    ${riskAppetite === opt.value
                      ? 'border-blue-500 bg-blue-50 shadow-sm'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                >
                  <div className="text-xl mb-1">{opt.icon}</div>
                  <div className={`text-sm font-semibold ${riskAppetite === opt.value ? 'text-blue-700' : 'text-gray-700'}`}>
                    {opt.label}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Investment Horizon */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Investment Horizon
            </label>
            <div className="grid grid-cols-3 gap-3">
              {HORIZON_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setHorizon(opt.value)}
                  className={`p-3 rounded-xl border-2 text-center transition-all duration-200
                    ${horizon === opt.value
                      ? 'border-blue-500 bg-blue-50 shadow-sm'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                >
                  <div className={`text-sm font-semibold ${horizon === opt.value ? 'text-blue-700' : 'text-gray-700'}`}>
                    {opt.label}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Number of Funds Slider */}
          <div>
            <label htmlFor="num-funds" className="block text-sm font-semibold text-gray-700 mb-2">
              Number of Funds: <span className="text-blue-600">{numberOfFunds}</span>
            </label>
            <input
              id="num-funds"
              type="range"
              min="1"
              max="5"
              value={numberOfFunds}
              onChange={(e) => setNumberOfFunds(parseInt(e.target.value, 10))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer
                         accent-blue-600"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1 px-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n}>{n}</span>
              ))}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600
                       text-white font-semibold shadow-md
                       hover:from-blue-700 hover:to-indigo-700
                       disabled:opacity-50 disabled:cursor-not-allowed
                       transition-all duration-200"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Generating Recommendations...
              </span>
            ) : (
              'Get Recommendations'
            )}
          </button>
        </div>
      </form>

      {/* Error */}
      {error && (
        <div className="max-w-2xl mx-auto mb-6">
          <ErrorCard message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      {/* Empty state: no funds with matching risk */}
      {noFundsAvailable && (
        <div className="max-w-2xl mx-auto">
          <EmptyState
            icon="📭"
            title="Not enough fund data yet"
            message="Try loading more funds from the search page first, then come back to get recommendations."
          />
          <div className="text-center mt-2">
            <Link
              to="/"
              className="text-sm text-blue-600 hover:text-blue-700 font-medium hover:underline"
            >
              ← Go to Search
            </Link>
          </div>
        </div>
      )}

      {/* Results */}
      {result && result.allocations && result.allocations.length > 0 && (
        <div className="space-y-8">

          {/* Summary line */}
          <div className="text-center bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6">
            <p className="text-sm text-gray-500 mb-1">Expected Portfolio Return</p>
            <p className="text-2xl font-bold text-gray-800">
              {formatCurrency(result.totalExpectedReturnMin)}
              <span className="text-gray-400 mx-2">–</span>
              {formatCurrency(result.totalExpectedReturnMax)}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Based on historical performance · Not a guarantee
            </p>
          </div>

          {/* Pie Chart + Table layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

            {/* Pie Chart */}
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-700 mb-4">Allocation Split</h2>
              <ResponsiveContainer width="100%" height={320}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={120}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, value }) => `${value.toFixed(1)}%`}
                    labelLine={false}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [`${value.toFixed(2)}%`, name]}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E5E7EB',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      fontSize: '13px',
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Allocation Table */}
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 overflow-x-auto">
              <h2 className="text-lg font-semibold text-gray-700 mb-4">Fund Breakdown</h2>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 px-2 text-xs font-semibold text-gray-500 uppercase">Fund</th>
                    <th className="text-center py-2 px-2 text-xs font-semibold text-gray-500 uppercase">Risk</th>
                    <th className="text-right py-2 px-2 text-xs font-semibold text-gray-500 uppercase">Alloc %</th>
                    <th className="text-right py-2 px-2 text-xs font-semibold text-gray-500 uppercase">Amount</th>
                    <th className="text-right py-2 px-2 text-xs font-semibold text-gray-500 uppercase">Expected Return</th>
                  </tr>
                </thead>
                <tbody>
                  {result.allocations.map((a, i) => (
                    <tr key={a.schemeCode} className="border-b border-gray-100 last:border-b-0">
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                          />
                          <div>
                            <Link to={`/fund/${a.schemeCode}`} className="font-medium text-gray-800 leading-snug hover:text-blue-600 hover:underline">{a.schemeName}</Link>
                            <p className="text-xs text-gray-400">{a.category}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium
                          ${a.riskLevel === 'LOW' ? 'bg-green-100 text-green-700'
                            : a.riskLevel === 'HIGH' ? 'bg-red-100 text-red-700'
                            : 'bg-yellow-100 text-yellow-700'
                          }`}>
                          {a.riskLevel}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right font-mono font-semibold text-gray-700">
                        {parseFloat(a.allocationPercent).toFixed(1)}%
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-gray-600">
                        {formatCurrency(a.allocatedAmount)}
                      </td>
                      <td className="py-3 px-2 text-right text-gray-600">
                        <span className="text-emerald-600 font-medium">
                          {formatCurrency(a.expectedReturnMin)}
                        </span>
                        <span className="text-gray-400 mx-1">–</span>
                        <span className="text-emerald-600 font-medium">
                          {formatCurrency(a.expectedReturnMax)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Projection Calculator Section */}
          <PortfolioProjection
            initialAmount={parseInt(amount, 10)}
            expectedReturnMin={result.totalExpectedReturnMin}
            expectedReturnMax={result.totalExpectedReturnMax}
            horizonType={horizon}
          />
        </div>
      )}
    </div>
  );
}
