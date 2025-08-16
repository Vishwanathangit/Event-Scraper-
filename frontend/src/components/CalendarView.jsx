import React from "react";
import { useState, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  MapPin,
  Clock,
} from "lucide-react";

export default function CalendarView({ events }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarEvents, setCalendarEvents] = useState([]);

  useEffect(() => {
    const processedEvents = events
      .map((event) => {
        const eventDate = new Date(event.date);
        return {
          ...event,
          parsedDate: eventDate,
          dayOfMonth: eventDate.getDate(),
          month: eventDate.getMonth(),
          year: eventDate.getFullYear(),
        };
      })
      .filter((event) => !isNaN(event.parsedDate));

    setCalendarEvents(processedEvents);
  }, [events]);

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const daysInMonth = (month, year) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (month, year) => {
    return new Date(year, month, 1).getDay();
  };

  const goToPreviousMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1)
    );
  };

  const goToNextMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1)
    );
  };

  const getEventsForDay = (day) => {
    return calendarEvents.filter(
      (event) =>
        event.dayOfMonth === day &&
        event.month === currentDate.getMonth() &&
        event.year === currentDate.getFullYear()
    );
  };

  const renderCalendarDays = () => {
    const month = currentDate.getMonth();
    const year = currentDate.getFullYear();
    const daysCount = daysInMonth(month, year);
    const firstDay = getFirstDayOfMonth(month, year);
    const days = [];

    for (let i = 0; i < firstDay; i++) {
      days.push(
        <div key={`empty-${i}`} className="h-24 border border-slate-200"></div>
      );
    }

    for (let day = 1; day <= daysCount; day++) {
      const dayEvents = getEventsForDay(day);
      const hasEvents = dayEvents.length > 0;
      const isToday =
        new Date().toDateString() === new Date(year, month, day).toDateString();

      days.push(
        <div
          key={day}
          className={`h-24 border border-slate-200 p-1 ${
            isToday ? "bg-purple-50" : "bg-white"
          }`}
        >
          <div
            className={`text-sm font-medium mb-1 ${
              isToday ? "text-purple-600" : "text-slate-900"
            }`}
          >
            {day}
          </div>
          {hasEvents && (
            <div className="space-y-1">
              {dayEvents.slice(0, 2).map((event, index) => (
                <div
                  key={index}
                  className="text-xs bg-purple-100 text-purple-800 px-1 py-0.5 rounded truncate"
                >
                  {event.name}
                </div>
              ))}
              {dayEvents.length > 2 && (
                <div className="text-xs text-slate-600">
                  +{dayEvents.length - 2} more
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    return days;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold text-slate-900 flex items-center">
            <Calendar className="w-6 h-6 mr-2" />
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h2>
          <div className="flex items-center space-x-2">
            <button
              onClick={goToPreviousMonth}
              className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-slate-600" />
            </button>
            <button
              onClick={goToNextMonth}
              className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-slate-600" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-0 mb-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <div
              key={day}
              className="p-2 text-sm font-medium text-slate-700 text-center border-b border-slate-200"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-0 border-l border-t border-slate-200">
          {renderCalendarDays()}
        </div>

        <div className="mt-4 p-4 bg-slate-50 rounded-lg">
          <h3 className="text-sm font-medium text-slate-900 mb-2">
            Events this month:{" "}
            {
              calendarEvents.filter(
                (event) =>
                  event.month === currentDate.getMonth() &&
                  event.year === currentDate.getFullYear()
              ).length
            }
          </h3>
          <div className="space-y-2">
            {calendarEvents
              .filter(
                (event) =>
                  event.month === currentDate.getMonth() &&
                  event.year === currentDate.getFullYear()
              )
              .slice(0, 5)
              .map((event, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                    <span className="font-medium text-slate-900">
                      {event.name}
                    </span>
                  </div>
                  <div className="flex items-center space-x-3 text-slate-600">
                    <span className="flex items-center">
                      <Calendar className="w-3 h-3 mr-1" />
                      {event.date}
                    </span>
                    <span className="flex items-center">
                      <Clock className="w-3 h-3 mr-1" />
                      {event.time}
                    </span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
