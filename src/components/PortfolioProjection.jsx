import { useState, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Label } from 'recharts';

function formatCurrency(value) {
  if (value === null || value === undefined) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

const formatCurrencyCompact = (val) => {
  if (val == null || isNaN(val)) return '₹0';
  if (val >= 1e7) {
    const cr = val / 1e7;
    if (cr > 10000) return `₹${cr.toExponential(2)}Cr`;
    return `₹${cr.toFixed(2)}Cr`;
  }
  if (val >= 1e5) return `₹${(val / 1e5).toFixed(2)}L`;
  if (val >= 1e3) return `₹${(val / 1e3).toFixed(2)}K`;
  return `₹${Math.round(val)}`;
};

const formatYAxis = (val) => {
  if (val >= 10000000) {
    return `₹${(val / 10000000).toFixed(1).replace('.0', '')}Cr`;
  } else if (val >= 100000) {
    return `₹${(val / 100000).toFixed(0)}L`;
  } else if (val >= 1000) {
    return `₹${(val / 1000).toFixed(0)}K`;
  }
  return `₹${val}`;
};

export default function PortfolioProjection({ initialAmount, expectedReturnMin, expectedReturnMax, horizonType }) {
  const [durationYears, setDurationYears] = useState(10);
  const [monthlySip, setMonthlySip] = useState(0);

  // Derive average annual expected return from the recommendation
  const horizonYears = horizonType === 'SHORT' ? 1 : horizonType === 'MEDIUM' ? 3 : 5;
  const avgExpectedReturnAmount = (expectedReturnMin + expectedReturnMax) / 2;
  
  // Back-calculate the CAGR from the expected return amount
  // CAGR = (Final / Initial)^(1/Years) - 1
  let expectedAnnualRate = Math.pow(avgExpectedReturnAmount / initialAmount, 1 / horizonYears) - 1;
  // If the calculation gives NaN or negative due to weird data, default to 10%
  if (isNaN(expectedAnnualRate) || expectedAnnualRate < 0) {
    expectedAnnualRate = 0.10;
  }
  
  const expectedAnnualRatePercent = (expectedAnnualRate * 100).toFixed(2);

  const chartData = useMemo(() => {
    if (!durationYears || durationYears <= 0) return [];

    const data = [];
    const monthlyRate = expectedAnnualRate / 12;
    
    let currentWealth = initialAmount;
    let totalInvested = initialAmount;

    // Start of year 0 (now)
    data.push({
      year: 0,
      Invested: Math.round(totalInvested),
      Wealth: Math.round(currentWealth)
    });

    for (let year = 1; year <= durationYears; year++) {
      for (let month = 1; month <= 12; month++) {
        // Add SIP at start of month
        currentWealth += monthlySip;
        totalInvested += monthlySip;
        // Compound for the month
        currentWealth = currentWealth * (1 + monthlyRate);
      }
      
      data.push({
        year,
        Invested: Math.round(totalInvested),
        Wealth: Math.round(currentWealth)
      });
    }

    return data;
  }, [initialAmount, monthlySip, durationYears, expectedAnnualRate]);

  const finalData = chartData[chartData.length - 1] || { Invested: 0, Wealth: 0 };
  const totalWealth = finalData.Wealth;
  const totalInvested = finalData.Invested;

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 sm:p-8 mt-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-800">Custom Returns Projection</h2>
        <p className="text-sm text-gray-500 mt-1">
          Based on an estimated <span className="font-semibold text-emerald-600">{expectedAnnualRatePercent}%</span> annual return from your recommended portfolio.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Inputs Section */}
        <div className="space-y-6 lg:col-span-1">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Initial Lumpsum</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₹</span>
              <input
                type="number"
                value={initialAmount}
                disabled
                className="w-full pl-8 pr-4 py-2 rounded-lg border border-gray-200 bg-gray-50 text-gray-500 focus:outline-none cursor-not-allowed"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">From recommendation above</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Add a Monthly SIP? (Optional)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₹</span>
              <input
                type="number"
                min="0"
                max="10000000"
                value={monthlySip}
                onChange={(e) => setMonthlySip(Number(e.target.value))}
                className="w-full pl-8 pr-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Projection Duration (Years)</label>
            <input
              type="number"
              min="1"
              max="50"
              value={durationYears}
              onChange={(e) => setDurationYears(Math.min(50, Math.max(1, Number(e.target.value))))}
              className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Results & Chart Section */}
        <div className="lg:col-span-2 flex flex-col min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 min-w-0">
              <p className="text-sm text-gray-500 font-medium mb-1 truncate">Total Invested</p>
              <p className="text-xl font-bold text-gray-800 truncate" title={formatCurrency(totalInvested)}>{formatCurrencyCompact(totalInvested)}</p>
            </div>
            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 min-w-0">
              <p className="text-sm text-emerald-600 font-medium mb-1 truncate">Projected Wealth</p>
              <p className="text-xl font-bold text-emerald-700 truncate" title={formatCurrency(totalWealth)}>{formatCurrencyCompact(totalWealth)}</p>
            </div>
          </div>

          <div className="flex-grow min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 20, bottom: 20 }}>
                <defs>
                  <linearGradient id="colorWealthRec" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorInvestedRec" x1="0" y1="0" x2="0" y2="1">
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
                  fill="url(#colorInvestedRec)" 
                />
                <Area 
                  type="monotone" 
                  dataKey="Wealth" 
                  stroke="#10B981" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorWealthRec)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
