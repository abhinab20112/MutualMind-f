import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { searchFunds, loadFund } from '../api/fundsApi';
import { computeMetrics } from '../api/metricsApi';
import useDebounce from '../hooks/useDebounce';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorCard from '../components/ErrorCard';

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [loadingCode, setLoadingCode] = useState(null);
  const [loadedFunds, setLoadedFunds] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [error, setError] = useState(null);

  const debouncedQuery = useDebounce(query, 400);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  // Search as user types (debounced)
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
        const msg = err.response?.data?.message || 'Failed to search funds. Is the backend running?';
        setError(msg);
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
    setLoadingCode(fund.schemeCode);
    setError(null);

    try {
      const saved = await loadFund(fund.schemeCode);

      // Auto-compute metrics after loading
      try {
        await computeMetrics(fund.schemeCode);
      } catch {
        // Metrics computation is best-effort during load
      }

      setLoadedFunds((prev) => {
        if (prev.some((f) => f.schemeCode === saved.schemeCode)) return prev;
        return [saved, ...prev];
      });
    } catch (err) {
      const msg = err.response?.data?.message || `Failed to load fund ${fund.schemeCode}.`;
      setError(msg);
    } finally {
      setLoadingCode(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8 sm:py-10 px-4">
      {/* Hero */}
      <div className="text-center mb-8 sm:mb-10">
        <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
          Mutual Mind
        </h1>
        <p className="mt-2 text-gray-500 text-base sm:text-lg">
          Search &amp; load mutual fund data from MFAPI
        </p>
      </div>

      {/* Search input */}
      <div className="relative">
        <div className="relative">
          <input
            ref={inputRef}
            id="fund-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => results.length > 0 && setShowDropdown(true)}
            placeholder="Search mutual funds by name..."
            className="w-full px-4 sm:px-5 py-3 sm:py-3.5 rounded-xl border border-gray-200 bg-white shadow-sm
                       text-gray-800 placeholder-gray-400
                       focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                       transition-all duration-200"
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
            className="absolute z-50 mt-2 w-full max-h-80 overflow-y-auto
                       bg-white border border-gray-200 rounded-xl shadow-lg
                       divide-y divide-gray-100"
          >
            {results.slice(0, 30).map((fund) => (
              <li
                key={fund.schemeCode}
                onClick={() => handleSelect(fund)}
                className="px-4 sm:px-5 py-3 cursor-pointer hover:bg-blue-50
                           transition-colors duration-150 flex items-center justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 leading-snug truncate">
                    {fund.schemeName}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Code: {fund.schemeCode}
                  </p>
                </div>
                {loadingCode === fund.schemeCode && (
                  <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin ml-3 shrink-0" />
                )}
              </li>
            ))}
          </ul>
        )}

        {/* No results message */}
        {showDropdown && !isSearching && results.length === 0 && debouncedQuery.length >= 2 && (
          <div className="absolute z-50 mt-2 w-full bg-white border border-gray-200 rounded-xl shadow-lg p-4 text-center text-gray-500 text-sm">
            No funds found for &quot;{debouncedQuery}&quot;
          </div>
        )}
      </div>

      {/* Error banner */}
      {error && (
        <div className="mt-4">
          <ErrorCard message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      {/* Loading indicator */}
      {loadingCode && (
        <div className="mt-6">
          <LoadingSpinner message="Loading fund data & NAV history..." />
        </div>
      )}

      {/* Loaded funds list */}
      {loadedFunds.length > 0 && (
        <div className="mt-8 sm:mt-10">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">
            Loaded Funds
          </h2>
          <div className="space-y-3">
            {loadedFunds.map((fund) => (
              <Link
                key={fund.schemeCode}
                to={`/fund/${fund.schemeCode}`}
                className="block bg-white border border-gray-200 rounded-xl p-4 shadow-sm
                           hover:shadow-md hover:border-blue-200 transition-all duration-200"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-gray-800 truncate">{fund.fundName}</h3>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {fund.fundHouse}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {fund.category && (
                      <span className="inline-block px-2.5 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700">
                        {fund.category}
                      </span>
                    )}
                    <span className="inline-block px-2.5 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-600">
                      {fund.schemeCode}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
