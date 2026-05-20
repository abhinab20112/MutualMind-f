import { useState, useEffect, useRef } from 'react';
import { searchFunds } from '../api/fundsApi';
import useDebounce from '../hooks/useDebounce';

/**
 * Reusable fund search input with dropdown.
 * Props:
 *   onSelect(fund)   — called with {schemeCode, schemeName} when user picks a result
 *   placeholder       — input placeholder text
 *   disabled          — disable the input
 *   excludeCodes      — array of scheme codes to grey out / mark as already added
 */
export default function FundSearchInput({
  onSelect,
  placeholder = 'Search mutual funds...',
  disabled = false,
  excludeCodes = [],
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const debouncedQuery = useDebounce(query, 400);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.trim().length < 2) {
      setResults([]);
      setShowDropdown(false);
      return;
    }
    const fetch = async () => {
      setIsSearching(true);
      try {
        const data = await searchFunds(debouncedQuery);
        setResults(data || []);
        setShowDropdown(true);
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    };
    fetch();
  }, [debouncedQuery]);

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

  const handleSelect = (fund) => {
    setShowDropdown(false);
    setQuery('');
    onSelect(fund);
  };

  return (
    <div className="relative">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setShowDropdown(true)}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full px-5 py-3 rounded-xl border border-gray-200 bg-white shadow-sm
                     text-gray-800 placeholder-gray-400
                     focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                     transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        />
        {isSearching && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2">
            <div className="h-5 w-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>

      {showDropdown && results.length > 0 && (
        <ul
          ref={dropdownRef}
          className="absolute z-50 mt-2 w-full max-h-72 overflow-y-auto
                     bg-white border border-gray-200 rounded-xl shadow-lg
                     divide-y divide-gray-100"
        >
          {results.slice(0, 25).map((fund) => {
            const alreadyAdded = excludeCodes.includes(fund.schemeCode);
            return (
              <li
                key={fund.schemeCode}
                onClick={() => !alreadyAdded && handleSelect(fund)}
                className={`px-5 py-3 flex items-center justify-between transition-colors duration-150
                  ${alreadyAdded
                    ? 'bg-gray-50 text-gray-400 cursor-default'
                    : 'cursor-pointer hover:bg-blue-50'
                  }`}
              >
                <div>
                  <p className="text-sm font-medium leading-snug">
                    {fund.schemeName}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Code: {fund.schemeCode}
                  </p>
                </div>
                {alreadyAdded && (
                  <span className="text-xs bg-gray-200 text-gray-500 px-2 py-0.5 rounded-full">
                    Added
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {showDropdown && !isSearching && results.length === 0 && debouncedQuery.length >= 2 && (
        <div className="absolute z-50 mt-2 w-full bg-white border border-gray-200 rounded-xl shadow-lg p-4 text-center text-gray-500 text-sm">
          No funds found for &quot;{debouncedQuery}&quot;
        </div>
      )}
    </div>
  );
}
