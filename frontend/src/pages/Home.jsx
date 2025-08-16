import React from "react";
import { useState, useEffect } from "react";
import { Grid, List, Calendar, RefreshCw, AlertCircle } from "lucide-react";
import Header from "../components/Header";
import EventCard from "../components/EventCard";
import CalendarView from "../components/CalendarView";
import api from "../api";

export default function Home() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [view, setView] = useState("grid");
  const [filters, setFilters] = useState({
    search: "",
    location: "",
    tags: "",
  });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalEvents: 0,
  });
  const [scraping, setScraping] = useState(false);

  const fetchEvents = async (page = 1) => {
    try {
      setLoading(true);
      setError(null);

      const params = {
        page,
        limit: 20,
        ...filters,
      };

      Object.keys(params).forEach((key) => {
        if (!params[key]) delete params[key];
      });

      const response = await api.get("/events", { params });

      if (response.data.success) {
        setEvents(response.data.data);
        setPagination(response.data.pagination);
      } else {
        setError("Failed to fetch events");
      }
    } catch (err) {
      setError("Failed to fetch events. Please try again.");
      console.error("Error fetching events:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleManualScrape = async () => {
    try {
      setScraping(true);
      const response = await api.post("/events/scrape");

      if (response.data.success) {
        await fetchEvents();
      } else {
        setError("Failed to scrape events");
      }
    } catch (err) {
      setError("Failed to scrape events. Please try again.");
      console.error("Error scraping events:", err);
    } finally {
      setScraping(false);
    }
  };

  const handleSearch = (searchTerm) => {
    setFilters((prev) => ({ ...prev, search: searchTerm }));
  };

  const handleLocationFilter = (location) => {
    setFilters((prev) => ({ ...prev, location }));
  };

  const handleTagFilter = (tags) => {
    setFilters((prev) => ({ ...prev, tags }));
  };

  const handlePageChange = (page) => {
    fetchEvents(page);
  };

  useEffect(() => {
    fetchEvents();
  }, [filters]);

  const renderPagination = () => {
    if (pagination.totalPages <= 1) return null;

    return (
      <div className="flex items-center justify-between bg-white px-4 py-3 border-t border-slate-200 sm:px-6 rounded-b-lg">
        <div className="flex justify-between flex-1 sm:hidden">
          <button
            onClick={() => handlePageChange(pagination.currentPage - 1)}
            disabled={!pagination.hasPrev}
            className="relative inline-flex items-center px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <button
            onClick={() => handlePageChange(pagination.currentPage + 1)}
            disabled={!pagination.hasNext}
            className="relative ml-3 inline-flex items-center px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
        <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-slate-700">
              Showing page{" "}
              <span className="font-medium">{pagination.currentPage}</span> of{" "}
              <span className="font-medium">{pagination.totalPages}</span> (
              {pagination.totalEvents} total events)
            </p>
          </div>
          <div>
            <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
              <button
                onClick={() => handlePageChange(pagination.currentPage - 1)}
                disabled={!pagination.hasPrev}
                className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-slate-300 bg-white text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              {Array.from(
                { length: Math.min(5, pagination.totalPages) },
                (_, i) => {
                  const page = i + 1;
                  return (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                        page === pagination.currentPage
                          ? "z-10 bg-purple-50 border-purple-500 text-purple-600"
                          : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {page}
                    </button>
                  );
                }
              )}
              <button
                onClick={() => handlePageChange(pagination.currentPage + 1)}
                disabled={!pagination.hasNext}
                className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-slate-300 bg-white text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </nav>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <Header
        onSearch={handleSearch}
        onLocationFilter={handleLocationFilter}
        onTagFilter={handleTagFilter}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Discover Events
            </h1>
            <p className="text-slate-600 mt-1">
              Find amazing tech events and meetups
            </p>
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={handleManualScrape}
              disabled={scraping}
              className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <RefreshCw
                className={`w-4 h-4 mr-2 ${scraping ? "animate-spin" : ""}`}
              />
              {scraping ? "Scraping..." : "Refresh Events"}
            </button>

            <div className="flex bg-white rounded-lg border border-slate-200 shadow-sm">
              <button
                onClick={() => setView("grid")}
                className={`px-4 py-2 text-sm font-medium transition-colors ${
                  view === "grid"
                    ? "bg-purple-100 text-purple-700"
                    : "text-slate-700 hover:text-purple-700"
                } rounded-l-lg`}
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setView("list")}
                className={`px-4 py-2 text-sm font-medium transition-colors ${
                  view === "list"
                    ? "bg-purple-100 text-purple-700"
                    : "text-slate-700 hover:text-purple-700"
                }`}
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setView("calendar")}
                className={`px-4 py-2 text-sm font-medium transition-colors ${
                  view === "calendar"
                    ? "bg-purple-100 text-purple-700"
                    : "text-slate-700 hover:text-purple-700"
                } rounded-r-lg`}
              >
                <Calendar className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
              <span className="text-red-700">{error}</span>
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            <p className="mt-4 text-slate-600">Loading events...</p>
          </div>
        ) : (
          <>
            {view === "calendar" ? (
              <CalendarView events={events} />
            ) : (
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6">
                  {events.length === 0 ? (
                    <div className="text-center py-12">
                      <Calendar className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-slate-900 mb-2">
                        No events found
                      </h3>
                      <p className="text-slate-600">
                        Try adjusting your filters or refresh events
                      </p>
                    </div>
                  ) : (
                    <div
                      className={
                        view === "grid"
                          ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                          : "space-y-4"
                      }
                    >
                      {events.map((event) => (
                        <EventCard key={event._id} event={event} />
                      ))}
                    </div>
                  )}
                </div>
                {renderPagination()}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
