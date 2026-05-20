import { useState, useEffect, useRef, useMemo } from 'react';
import { searchFunds, getFundDetail, loadFund } from '../api/fundsApi';
import useDebounce from '../hooks/useDebounce';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorCard from '../components/ErrorCard';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Label
} from 'recharts';

export default function CalculatorPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [error, setError] = useState(null);

  const [selectedFund, setSelectedFund] = useState(null);
  const [isLoadingFund, setIsLoadingFund] = useState(false);

  // Calculator Inputs
  const [initialAmount, setInitialAmount] = useState(100000);
  const [sipAmount, setSipAmount] = useState(10000);
  const [stepUpPercent, setStepUpPercent] = useState(10);
  const [durationYears, setDurationYears] = useState(10);
  const [expectedReturn, setExpectedReturn] = useState(12);

  const debouncedQuery = useDebounce(query, 400);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  // Search logic
  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.trim().length < 2) {
      setResults([]);
      setShowDropdown(false);
      return;
    }

    const fetchResults = async () => {
      setIsSearching(true);
      setError(null);
      try {
        const data = await searchFunds(debouncedQuery);
        setResults(data || []);
        setShowDropdown(true);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to search funds.');
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    };
    fetchResults();
  }, [debouncedQuery]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target) &&
        inputRef.current &&
        !inputRef.current.contains(e.target)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = async (fund) => {
    setShowDropdown(false);
    setQuery(fund.schemeName);
    setIsLoadingFund(true);
    setError(null);
    setSelectedFund(null);

    try {
      // Ensure the fund is loaded in DB first (this triggers nav sync)
      await loadFund(fund.schemeCode);
      // Fetch full details including metrics
      const details = await getFundDetail(fund.schemeCode);
      setSelectedFund(details);
      
      // Auto-fill expected return if possible (prefer 5Y, then 3Y, then 1Y, else 12%)
      const cagr = details.metrics?.cagr5y || details.metrics?.cagr3y || details.metrics?.cagr1y || 12;
      setExpectedReturn(parseFloat(cagr).toFixed(2));

    } catch (err) {
      setError(err.response?.data?.message || `Failed to load details for ${fund.schemeName}`);
    } finally {
      setIsLoadingFund(false);
    }
  };

  // SIP Math Logic
  const chartData = useMemo(() => {
    if (!durationYears || durationYears <= 0) return [];

    const data = [];
    const monthlyRate = (expectedReturn / 100) / 12;
    
    let currentWealth = initialAmount;
    let totalInvested = initialAmount;
    let currentMonthlySip = sipAmount;

    // Start of year 0 (now)
    data.push({
      year: 0,
      Invested: Math.round(totalInvested),
      Wealth: Math.round(currentWealth)
    });

    for (let year = 1; year <= durationYears; year++) {
      for (let month = 1; month <= 12; month++) {
        // Add SIP at start of month
        currentWealth += currentMonthlySip;
        totalInvested += currentMonthlySip;
        // Compound for the month
        currentWealth = currentWealth * (1 + monthlyRate);
      }
      
      data.push({
        year,
        Invested: Math.round(totalInvested),
        Wealth: Math.round(currentWealth)
      });

      // Apply step-up at the end of the year
      currentMonthlySip = currentMonthlySip * (1 + stepUpPercent / 100);
    }

    return data;
  }, [initialAmount, sipAmount, stepUpPercent, durationYears, expectedReturn]);

  const finalData = chartData[chartData.length - 1] || { Invested: 0, Wealth: 0 };
  const totalWealth = finalData.Wealth;
  const totalInvested = finalData.Invested;
  const estimatedReturns = totalWealth - totalInvested;

  const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  const formatCurrencyCompact = (val) => {
    if (val == null || isNaN(val)) return '₹0';
    if (val >= 1e7) {
      const cr = val / 1e7;
      // If it's a massively large number, use scientific notation to avoid breaking UI
      if (cr > 10000) return `₹${cr.toExponential(2)}Cr`;
      return `₹${cr.toFixed(2)}Cr`;
    }
    if (val >= 1e5) return `₹${(val / 1e5).toFixed(2)}L`;
    if (val >= 1e3) return `₹${(val / 1e3).toFixed(2)}K`;
    return `₹${Math.round(val)}`;
  };

  const formatYAxis = (val) => {
    if (val >= 1e7) {
      const cr = val / 1e7;
      if (cr > 1000) return `₹${cr.toExponential(0)}Cr`;
      return `₹${cr.toFixed(1).replace('.0', '')}Cr`;
    }
    if (val >= 1e5) return `₹${(val / 1e5).toFixed(0)}L`;
    if (val >= 1e3) return `₹${(val / 1e3).toFixed(0)}K`;
    return `₹${val}`;
  };

  return (
    <div className="max-w-5xl mx-auto py-8 sm:py-10 px-4">
      <div className="text-center mb-8 sm:mb-10">
        <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
          SIP & Returns Calculator
        </h1>
        <p className="mt-2 text-gray-500 text-base sm:text-lg">
          Project your wealth creation with specific mutual funds
        </p>
      </div>

      {/* Search Input */}
      <div className="relative mb-8 max-w-2xl mx-auto">
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => results.length > 0 && setShowDropdown(true)}
            placeholder="Search and select a mutual fund to analyze..."
            className="w-full px-4 sm:px-5 py-3 sm:py-3.5 rounded-xl border border-gray-200 bg-white shadow-sm
                       text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200"
          />
          {isSearching && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2">
              <div className="h-5 w-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>

        {/* Dropdown results */}
        {showDropdown && results.length > 0 && (
          <ul
            ref={dropdownRef}
            className="absolute z-50 mt-2 w-full max-h-80 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-lg divide-y divide-gray-100"
          >
            {results.slice(0, 20).map((fund) => (
              <li
                key={fund.schemeCode}
                onClick={() => handleSelect(fund)}
                className="px-4 py-3 cursor-pointer hover:bg-blue-50 transition-colors duration-150"
              >
                <p className="text-sm font-medium text-gray-800 truncate">{fund.schemeName}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <ErrorCard message={error} onDismiss={() => setError(null)} />}
      
      {isLoadingFund && (
        <div className="mt-8 text-center">
          <LoadingSpinner message="Loading fund details and historical performance..." />
        </div>
      )}

      {selectedFund && !isLoadingFund && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 animate-fade-in">
          <div className="mb-8 pb-6 border-b border-gray-100">
            <h2 className="text-xl font-bold text-gray-800">{selectedFund.fundName}</h2>
            <div className="flex gap-2 mt-2">
              <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700">
                {selectedFund.category}
              </span>
              {selectedFund.metrics?.cagr5y && (
                <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-green-100 text-green-700">
                  5Y CAGR: {selectedFund.metrics.cagr5y}%
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Inputs Section */}
            <div className="space-y-6 lg:col-span-1">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Initial Lumpsum Investment</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₹</span>
                  <input
                    type="number"
                    min="0"
                    max="1000000000"
                    value={initialAmount}
                    onChange={(e) => setInitialAmount(Number(e.target.value))}
                    className="w-full pl-8 pr-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Monthly SIP Amount</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₹</span>
                  <input
                    type="number"
                    min="0"
                    max="10000000"
                    value={sipAmount}
                    onChange={(e) => setSipAmount(Number(e.target.value))}
                    className="w-full pl-8 pr-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Annual Step-up (%)</label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={stepUpPercent}
                    onChange={(e) => setStepUpPercent(Math.min(100, Math.max(0, Number(e.target.value))))}
                    className="w-full pl-4 pr-8 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">%</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">Increase SIP amount every year (Max 100%)</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Investment Duration (Years)</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={durationYears}
                  onChange={(e) => setDurationYears(Math.min(50, Math.max(1, Number(e.target.value))))}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Expected Annual Return (%)</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={expectedReturn}
                    onChange={(e) => setExpectedReturn(Math.min(100, Math.max(0, Number(e.target.value))))}
                    className="w-full pl-4 pr-8 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">%</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">Pre-filled using fund's historical CAGR</p>
              </div>
            </div>

            {/* Results & Chart Section */}
            <div className="lg:col-span-2 flex flex-col min-w-0">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 min-w-0">
                  <p className="text-sm text-gray-500 font-medium mb-1 truncate">Total Invested</p>
                  <p className="text-xl font-bold text-gray-800 truncate" title={formatCurrency(totalInvested)}>{formatCurrencyCompact(totalInvested)}</p>
                </div>
                <div className="bg-green-50 p-4 rounded-xl border border-green-100 min-w-0">
                  <p className="text-sm text-green-600 font-medium mb-1 truncate">Estimated Returns</p>
                  <p className="text-xl font-bold text-green-700 truncate" title={formatCurrency(estimatedReturns)}>{formatCurrencyCompact(estimatedReturns)}</p>
                </div>
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 min-w-0">
                  <p className="text-sm text-blue-600 font-medium mb-1 truncate">Total Wealth</p>
                  <p className="text-xl font-bold text-blue-700 truncate" title={formatCurrency(totalWealth)}>{formatCurrencyCompact(totalWealth)}</p>
                </div>
              </div>

              <div className="flex-grow min-h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 20, bottom: 20 }}>
                    <defs>
                      <linearGradient id="colorWealth" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorInvested" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#9CA3AF" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#9CA3AF" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                    <XAxis 
                      dataKey="year" 
                      tickFormatter={(val) => val}
                      tick={{ fill: '#6B7280', fontSize: 12 }} 
                      tickLine={false} 
                      axisLine={false} 
                      dy={10} 
                    >
                      <Label value="Year" offset={-15} position="insideBottom" fill="#9CA3AF" fontSize={12} />
                    </XAxis>
                    <YAxis 
                      tickFormatter={formatYAxis} 
                      tick={{ fill: '#6B7280', fontSize: 12 }} 
                      tickLine={false} 
                      axisLine={false} 
                      dx={-10} 
                    />
                    <Tooltip 
                      formatter={(value) => formatCurrency(value)}
                      labelFormatter={(label) => `Year ${label}`}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                    <Area 
                      type="monotone" 
                      dataKey="Invested" 
                      stroke="#9CA3AF" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorInvested)" 
                    />
                    <Area 
                      type="monotone" 
                      dataKey="Wealth" 
                      stroke="#3B82F6" 
                      strokeWidth={3}
                      fillOpacity={1} 
                      fill="url(#colorWealth)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
