import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import FundSearchInput from '../components/FundSearchInput';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorCard from '../components/ErrorCard';
import { loadFund, compareFunds, getNavHistory } from '../api/fundsApi';
import { computeMetrics } from '../api/metricsApi';

const CHART_COLORS = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6'];

const METRIC_ROWS = [
  { key: 'cagr1y',      label: 'CAGR 1Y',      format: 'pct',  higherIsBetter: true },
  { key: 'cagr3y',      label: 'CAGR 3Y',      format: 'pct',  higherIsBetter: true },
  { key: 'cagr5y',      label: 'CAGR 5Y',      format: 'pct',  higherIsBetter: true },
  { key: 'volatility',  label: 'Volatility',    format: 'pct',  higherIsBetter: false },
  { key: 'sharpeRatio', label: 'Sharpe Ratio',  format: 'num',  higherIsBetter: true },
  { key: 'maxDrawdown', label: 'Max Drawdown',  format: 'pct',  higherIsBetter: false },
  { key: 'riskLevel',   label: 'Risk Level',    format: 'text', higherIsBetter: null },
];

const RISK_ORDER = { LOW: 1, MEDIUM: 2, HIGH: 3 };

function formatValue(value, format) {
  if (value === null || value === undefined) return '—';
  if (format === 'pct') return `${(value * 100).toFixed(2)}%`;
  if (format === 'num') return Number(value).toFixed(2);
  return value;
}

function findBestIndex(row, compareData) {
  if (row.higherIsBetter === null) {
    let bestIdx = -1;
    let bestVal = Infinity;
    compareData.forEach((fund, i) => {
      const val = RISK_ORDER[fund[row.key]] ?? Infinity;
      if (val < bestVal) { bestVal = val; bestIdx = i; }
    });
    return bestIdx;
  }

  let bestIdx = -1;
  let bestVal = row.higherIsBetter ? -Infinity : Infinity;

  compareData.forEach((fund, i) => {
    const val = fund[row.key];
    if (val === null || val === undefined) return;
    const num = Number(val);
    if (row.higherIsBetter ? num > bestVal : num < bestVal) {
      bestVal = num;
      bestIdx = i;
    }
  });

  return bestIdx;
}

/** Checks if a fund in compareData has no metrics (all null). */
function isMissingMetrics(fund) {
  return fund.cagr1y === null && fund.volatility === null && fund.sharpeRatio === null;
}

export default function ComparePage() {
  const [selectedFunds, setSelectedFunds] = useState([]);
  const [compareData, setCompareData] = useState([]);
  const [navChartData, setNavChartData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [error, setError] = useState(null);
  const [computingCodes, setComputingCodes] = useState(new Set());
  const preselectRan = useRef(false);

  // Load preselected funds from localStorage (set by FundDetailPage "Add to Compare")
  useEffect(() => {
    if (preselectRan.current) return;
    preselectRan.current = true;
    const stored = localStorage.getItem('comparePreselect');
    if (!stored) return;
    try {
      const funds = JSON.parse(stored);
      localStorage.removeItem('comparePreselect');
      if (Array.isArray(funds)) {
        funds.forEach((f) => handleAddFund(f));
      }
    } catch {}
  }, []);

  const handleAddFund = async (fund) => {
    if (selectedFunds.length >= 5) return;
    if (selectedFunds.some((f) => f.schemeCode === fund.schemeCode)) return;

    setError(null);
    setIsLoading(true);

    try {
      setLoadingStep(`Loading ${fund.schemeName}...`);
      await loadFund(fund.schemeCode);

      setLoadingStep(`Computing metrics for ${fund.schemeName}...`);
      await computeMetrics(fund.schemeCode);

      setSelectedFunds((prev) => [...prev, fund]);
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      setError(`Failed to load fund: ${msg}`);
    } finally {
      setIsLoading(false);
      setLoadingStep('');
    }
  };

  const handleRemoveFund = (schemeCode) => {
    setSelectedFunds((prev) => prev.filter((f) => f.schemeCode !== schemeCode));
  };

  // Auto-trigger metrics computation for funds missing metrics
  const triggerMissingMetrics = useCallback(async (data) => {
    const missing = data.filter((f) => isMissingMetrics(f));
    if (missing.length === 0) return;

    const codes = missing.map((f) => f.schemeCode);
    setComputingCodes(new Set(codes));

    await Promise.allSettled(codes.map((code) => computeMetrics(code)));
    setComputingCodes(new Set());

    // Re-fetch compare data
    const allCodes = data.map((f) => f.schemeCode);
    try {
      const refreshed = await compareFunds(allCodes);
      setCompareData(refreshed);
    } catch {}
  }, []);

  // Fetch compare data + NAV history whenever selectedFunds changes
  const fetchCompareData = useCallback(async () => {
    if (selectedFunds.length < 2) {
      setCompareData([]);
      setNavChartData([]);
      return;
    }

    setError(null);
    const codes = selectedFunds.map((f) => f.schemeCode);

    try {
      const data = await compareFunds(codes);
      setCompareData(data);

      // Auto-compute any funds with missing metrics
      triggerMissingMetrics(data);

      const navPromises = codes.map((code) => getNavHistory(code, 36));
      const navResults = await Promise.all(navPromises);

      const dateMap = {};
      navResults.forEach((navList, i) => {
        const code = codes[i];
        navList.forEach(({ date, nav }) => {
          if (!dateMap[date]) dateMap[date] = { date };
          dateMap[date][code] = parseFloat(nav);
        });
      });

      const merged = Object.values(dateMap).sort(
        (a, b) => new Date(a.date) - new Date(b.date)
      );
      setNavChartData(merged);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to fetch comparison data.';
      setError(msg);
    }
  }, [selectedFunds, triggerMissingMetrics]);

  useEffect(() => {
    fetchCompareData();
  }, [fetchCompareData]);

  return (
    <div className="max-w-6xl mx-auto py-8 sm:py-10 px-4">
      {/* Header */}
      <div className="text-center mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
          Compare Mutual Funds
        </h1>
        <p className="mt-2 text-gray-500 text-sm sm:text-base">
          Select 2–5 funds to compare their performance metrics side by side
        </p>
      </div>

      {/* Search input */}
      <div className="max-w-2xl mx-auto mb-6">
        <FundSearchInput
          onSelect={handleAddFund}
          placeholder={
            selectedFunds.length >= 5
              ? 'Maximum 5 funds selected'
              : 'Search and add a fund to compare...'
          }
          disabled={selectedFunds.length >= 5 || isLoading}
          excludeCodes={selectedFunds.map((f) => f.schemeCode)}
        />
      </div>

      {/* Loading indicator */}
      {isLoading && (
        <div className="mb-4">
          <LoadingSpinner message={loadingStep} />
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="max-w-2xl mx-auto mb-4">
          <ErrorCard message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      {/* Selected fund tags */}
      {selectedFunds.length > 0 && (
        <div className="max-w-4xl mx-auto mb-6 sm:mb-8 flex flex-wrap gap-2">
          {selectedFunds.map((fund, i) => (
            <span
              key={fund.schemeCode}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium text-white shadow-sm"
              style={{ backgroundColor: CHART_COLORS[i] }}
            >
              <span className="max-w-32 sm:max-w-48 truncate">{fund.schemeName}</span>
              <button
                onClick={() => handleRemoveFund(fund.schemeCode)}
                className="hover:bg-white/20 rounded-full p-0.5 transition-colors"
                aria-label={`Remove ${fund.schemeName}`}
              >
                <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Prompt when < 2 funds */}
      {selectedFunds.length > 0 && selectedFunds.length < 2 && (
        <div className="text-center text-gray-400 text-sm mb-8">
          Add at least one more fund to see the comparison
        </div>
      )}

      {/* Metrics comparison table */}
      {compareData.length >= 2 && (
        <div className="mb-10 sm:mb-12 overflow-x-auto -mx-4 px-4">
          <table className="w-full border-collapse bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden min-w-[500px]">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-3 sm:px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200">
                  Metric
                </th>
                {compareData.map((fund, i) => (
                  <th
                    key={fund.schemeCode}
                    className="px-3 sm:px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide border-b border-gray-200 min-w-28 sm:min-w-36"
                    style={{ color: CHART_COLORS[i] }}
                  >
                    <Link
                      to={`/fund/${fund.schemeCode}`}
                      className="truncate max-w-32 sm:max-w-40 block hover:underline"
                      title={fund.schemeName}
                    >
                      {fund.schemeName}
                    </Link>
                    <div className="text-gray-400 text-[10px] font-normal mt-0.5 normal-case">
                      {fund.fundHouse}
                    </div>
                    {computingCodes.has(fund.schemeCode) && (
                      <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-medium normal-case">
                        <div className="h-2.5 w-2.5 border border-amber-500 border-t-transparent rounded-full animate-spin" />
                        Computing metrics...
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {METRIC_ROWS.map((row) => {
                const bestIdx = findBestIndex(row, compareData);
                return (
                  <tr key={row.key} className="border-b border-gray-100 last:border-b-0 hover:bg-gray-50/50 transition-colors">
                    <td className="px-3 sm:px-5 py-3 text-sm font-medium text-gray-700 whitespace-nowrap">
                      {row.label}
                    </td>
                    {compareData.map((fund, i) => {
                      const isBest = i === bestIdx;
                      const value = fund[row.key];
                      return (
                        <td
                          key={fund.schemeCode}
                          className={`px-3 sm:px-5 py-3 text-sm text-center font-mono
                            ${isBest ? 'text-emerald-600 font-semibold bg-emerald-50/50' : 'text-gray-600'}`}
                        >
                          {formatValue(value, row.format)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* NAV History Chart */}
      {navChartData.length > 0 && compareData.length >= 2 && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">
            NAV History (Last 36 Months)
          </h2>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={navChartData}>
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
                tickFormatter={(v) => v.toFixed(0)}
                domain={['auto', 'auto']}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E5E7EB',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  fontSize: '13px',
                }}
                formatter={(value, name) => {
                  const fund = compareData.find((f) => f.schemeCode === name);
                  return [value?.toFixed(4), fund?.schemeName || name];
                }}
                labelFormatter={(label) => {
                  const d = new Date(label);
                  return d.toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short', year: 'numeric',
                  });
                }}
              />
              <Legend
                formatter={(value) => {
                  const fund = compareData.find((f) => f.schemeCode === value);
                  const name = fund?.schemeName || value;
                  return name.length > 30 ? name.slice(0, 30) + '…' : name;
                }}
                wrapperStyle={{ fontSize: '11px', paddingTop: '12px' }}
              />
              {selectedFunds.map((fund, i) => (
                <Line
                  key={fund.schemeCode}
                  type="monotone"
                  dataKey={fund.schemeCode}
                  stroke={CHART_COLORS[i]}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
