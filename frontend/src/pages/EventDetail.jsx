import React from "react";
import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  User,
  Tag,
  ExternalLink,
  Share2,
} from "lucide-react";
import api from "../api";

export default function EventDetail() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchEvent();
  }, [id]);

  const fetchEvent = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get(`/events/${id}`);

      if (response.data.success) {
        setEvent(response.data.data);
      } else {
        setError("Event not found");
      }
    } catch (err) {
      setError("Failed to fetch event details");
      console.error("Error fetching event:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: event.name,
          text: `Check out this event: ${event.name}`,
          url: window.location.href,
        });
      } catch (err) {
        console.log("Error sharing:", err);
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert("Link copied to clipboard!");
    }
  };

  const getLocationIcon = (location) => {
    return location.toLowerCase().includes("online") ? (
      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
    ) : (
      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
    );
  };

  const getLocationColor = (location) => {
    return location.toLowerCase().includes("online")
      ? "bg-green-100 text-green-800"
      : "bg-blue-100 text-blue-800";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            <p className="mt-4 text-slate-600">Loading event details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <h3 className="text-lg font-medium text-slate-900 mb-2">Error</h3>
            <p className="text-slate-600 mb-4">{error}</p>
            <Link
              to="/"
              className="inline-flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Events
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center text-sm text-slate-600 hover:text-purple-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Events
          </Link>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-8">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center space-x-3">
                {getLocationIcon(event.location)}
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getLocationColor(
                    event.location
                  )}`}
                >
                  <MapPin className="w-4 h-4 mr-1" />
                  {event.location}
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-slate-100 text-slate-800">
                  {event.source}
                </span>
              </div>
              <button
                onClick={handleShare}
                className="inline-flex items-center px-3 py-2 text-sm text-slate-600 hover:text-purple-600 transition-colors"
              >
                <Share2 className="w-4 h-4 mr-1" />
                Share
              </button>
            </div>

            <h1 className="text-4xl font-bold text-slate-900 mb-6 leading-tight">
              {event.name}
            </h1>

            <div className="grid md:grid-cols-2 gap-8 mb-8">
              <div className="space-y-4">
                <div className="flex items-center text-slate-700">
                  <User className="w-5 h-5 mr-3 text-slate-500" />
                  <div>
                    <p className="font-medium">Organizer</p>
                    <p className="text-lg">{event.host}</p>
                  </div>
                </div>

                <div className="flex items-center text-slate-700">
                  <Calendar className="w-5 h-5 mr-3 text-slate-500" />
                  <div>
                    <p className="font-medium">Date</p>
                    <p className="text-lg">{event.date}</p>
                  </div>
                </div>

                <div className="flex items-center text-slate-700">
                  <Clock className="w-5 h-5 mr-3 text-slate-500" />
                  <div>
                    <p className="font-medium">Time</p>
                    <p className="text-lg">{event.time}</p>
                  </div>
                </div>

                <div className="flex items-center text-slate-700">
                  <MapPin className="w-5 h-5 mr-3 text-slate-500" />
                  <div>
                    <p className="font-medium">Location</p>
                    <p className="text-lg">{event.location}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {event.tags && event.tags.length > 0 && (
                  <div>
                    <div className="flex items-center text-slate-700 mb-3">
                      <Tag className="w-5 h-5 mr-3 text-slate-500" />
                      <p className="font-medium">Tags</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {event.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-3 py-1 bg-purple-100 text-purple-800 text-sm rounded-full"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-4">
                  <a
                    href={event.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-6 py-3 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    <ExternalLink className="w-5 h-5 mr-2" />
                    Register for Event
                  </a>
                </div>
              </div>
            </div>

            {event.description && (
              <div className="border-t border-slate-200 pt-8">
                <h2 className="text-2xl font-semibold text-slate-900 mb-4">
                  Description
                </h2>
                <div className="prose prose-slate max-w-none">
                  <p className="text-slate-700 leading-relaxed">
                    {event.description}
                  </p>
                </div>
              </div>
            )}

            <div className="border-t border-slate-200 pt-8 mt-8">
              <div className="flex items-center justify-between">
                <div className="text-sm text-slate-500">
                  <p>
                    Event scraped on{" "}
                    {new Date(event.scrapedAt).toLocaleDateString()}
                  </p>
                  <p>Source: {event.source}</p>
                </div>
                <div className="text-sm text-slate-500">
                  <p>Event ID: {event._id}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
