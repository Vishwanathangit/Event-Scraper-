import React from "react";
import { Search, Calendar, Filter, MapPin } from "lucide-react";
import { useState, useEffect, useRef } from "react";

export default function Header({ onSearch, onLocationFilter, onTagFilter }) {
  const [searchValue, setSearchValue] = useState("");
  const [locationValue, setLocationValue] = useState("");
  const [tagValue, setTagValue] = useState("");
  const searchTimeoutRef = useRef(null);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchValue(value);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      onSearch(value);
    }, 500);
  };

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  const handleLocationChange = (e) => {
    const value = e.target.value;
    setLocationValue(value);
    onLocationFilter(value);
  };

  const handleTagChange = (e) => {
    const value = e.target.value;
    setTagValue(value);
    onTagFilter(value);
  };

  return (
    <div className="bg-white shadow-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
            <div className="flex items-center justify-center w-10 h-10 bg-purple-600 rounded-lg">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">EventHub</h1>
              <p className="text-sm text-slate-600">Discover amazing events</p>
            </div>
          </div>
          <div className="flex items-center space-x-4 flex-1 max-w-3xl mx-8">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Search events by name or organizer..."
                value={searchValue}
                className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg leading-5 bg-slate-50 placeholder-slate-500 focus:outline-none focus:bg-white focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all duration-200"
                onChange={handleSearchChange}
              />
            </div>
            <div className="relative min-w-[180px]">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MapPin className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Location..."
                value={locationValue}
                className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg leading-5 bg-slate-50 placeholder-slate-500 focus:outline-none focus:bg-white focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all duration-200"
                onChange={handleLocationChange}
              />
            </div>
            <div className="relative min-w-[200px]">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Filter className="h-5 w-5 text-slate-400" />
              </div>
              <select
                value={tagValue}
                onChange={handleTagChange}
                className="block w-full pl-10 pr-8 py-2 border border-slate-300 rounded-lg leading-5 bg-slate-50 text-slate-700 focus:outline-none focus:bg-white focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all duration-200 appearance-none"
              >
                <option value="">All Tags</option>
                <option value="tech">Tech</option>
                <option value="technology">Technology</option>
                <option value="programming">Programming</option>
                <option value="developer">Developer</option>
                <option value="startup">Startup</option>
                <option value="networking">Networking</option>
                <option value="business">Business</option>
                <option value="workshop">Workshop</option>
              </select>
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <svg
                  className="h-4 w-4 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
