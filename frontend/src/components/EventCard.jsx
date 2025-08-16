import React from "react";
import { Link } from "react-router-dom";
import { Calendar, User, MapPin, Tag, ExternalLink } from "lucide-react";

export default function EventCard({ event }) {
  const getLocationIcon = (location) => {
    return location.toLowerCase().includes("online") ? (
      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
    ) : (
      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
    );
  };

  const getLocationColor = (location) => {
    return location.toLowerCase().includes("online")
      ? "bg-green-100 text-green-800"
      : "bg-blue-100 text-blue-800";
  };

  return (
    <div className="group bg-white rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 border border-slate-200 hover:border-purple-300 overflow-hidden">
      <div className="p-6">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-2">
            {getLocationIcon(event.location)}
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getLocationColor(
                event.location
              )}`}
            >
              <MapPin className="w-3 h-3 mr-1" />
              {event.location}
            </span>
          </div>
          <div className="flex items-center text-sm text-slate-500">
            <Calendar className="w-4 h-4 mr-1" />
            {event.date}
          </div>
        </div>

        <h3 className="text-xl font-semibold text-slate-900 mb-3 line-clamp-2 group-hover:text-purple-600 transition-colors">
          {event.name}
        </h3>

        <div className="flex items-center text-sm text-slate-600 mb-3">
          <User className="w-4 h-4 mr-1" />
          <span className="font-medium">{event.host}</span>
          <span className="mx-2">•</span>
          <span>{event.time}</span>
        </div>

        {event.tags && event.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-4">
            {event.tags.slice(0, 3).map((tag, index) => (
              <span
                key={index}
                className="inline-flex items-center px-2 py-1 bg-slate-100 text-slate-700 text-xs rounded-md"
              >
                <Tag className="w-3 h-3 mr-1" />
                {tag}
              </span>
            ))}
            {event.tags.length > 3 && (
              <span className="inline-flex items-center px-2 py-1 bg-slate-100 text-slate-700 text-xs rounded-md">
                +{event.tags.length - 3} more
              </span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between">
          <Link
            to={`/events/${event._id}`}
            className="text-sm text-purple-600 hover:text-purple-700 font-medium transition-colors"
          >
            View Details
          </Link>
          <a
            href={event.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors"
          >
            <ExternalLink className="w-4 h-4 mr-1" />
            Register
          </a>
        </div>
      </div>
    </div>
  );
}
