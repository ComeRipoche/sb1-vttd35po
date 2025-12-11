import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Stage, House, Booking } from '../types';

interface YearTableViewProps {
  stages: Stage[];
  houses: House[];
  bookings: Booking[];
  selectedCategories: Set<string>;
  currentYear: number;
  onYearChange: (year: number) => void;
}

export default function YearTableView({
  stages,
  houses,
  bookings,
  selectedCategories,
  currentYear,
  onYearChange
}: YearTableViewProps) {
  const months = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];

  const daysInMonth = (month: number, year: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getEventsForDate = (date: Date) => {
    return stages.filter(stage => {
      if (!selectedCategories.has(stage.category)) return false;
      
      const startDate = new Date(stage.start_date);
      const endDate = new Date(stage.end_date);
      
      return date >= startDate && date <= endDate;
    }).map(stage => {
      const stageBookings = bookings.filter(b => b.stage_id === stage.id);
      const totalCapacity = houses.reduce((sum, house) => sum + house.capacity, 0);
      const totalBookings = stageBookings.length;
      const remainingSpots = totalCapacity - totalBookings;

      let backgroundColor;
      if (remainingSpots <= 0) {
        backgroundColor = '#ef4444'; // Red for full
      } else if (remainingSpots <= 2) {
        backgroundColor = '#f97316'; // Orange for 1-2 spots left
      } else {
        backgroundColor = '#22c55e'; // Green for available
      }

      return {
        ...stage,
        backgroundColor,
        remainingSpots,
        totalCapacity
      };
    });
  };

  // Get maximum days in any month of the year
  const maxDays = Math.max(...months.map((_, index) => daysInMonth(index, currentYear)));

  const renderCell = (day: number, monthIndex: number) => {
    const daysInCurrentMonth = daysInMonth(monthIndex, currentYear);
    
    if (day > daysInCurrentMonth) {
      return <div key={`${monthIndex}-${day}`} className="h-8 border-r border-gray-200 bg-gray-50"></div>;
    }

    const date = new Date(currentYear, monthIndex, day);
    const events = getEventsForDate(date);
    const isToday = new Date().toDateString() === date.toDateString();

    return (
      <div 
        key={`${monthIndex}-${day}`} 
        className={`h-8 border-r border-gray-200 p-0.5 relative overflow-hidden ${isToday ? 'bg-blue-50' : ''}`}
        title={events.length > 0 ? events.map(e => `${e.title} (${e.totalCapacity - e.remainingSpots}/${e.totalCapacity})`).join(', ') : ''}
      >
        {events.length > 0 && (
          <div className="flex h-full gap-0.5">
            {events.slice(0, 3).map((event, index) => (
              <div
                key={event.id}
                className="flex-1 rounded-sm text-xs text-white font-medium flex items-center justify-center overflow-hidden"
                style={{ backgroundColor: event.backgroundColor }}
              >
                {events.length === 1 ? event.title.substring(0, 3) : '•'}
              </div>
            ))}
            {events.length > 3 && (
              <div className="w-4 text-xs text-gray-600 flex items-center justify-center">
                +{events.length - 3}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white shadow-sm rounded-lg overflow-hidden">
      {/* Year Navigation */}
      <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Vue Annuelle</h2>
          <div className="flex items-center space-x-4">
            <button
              onClick={() => onYearChange(currentYear - 1)}
              className="p-2 rounded-md hover:bg-gray-200 transition-colors"
              aria-label="Année précédente"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <span className="text-lg font-medium text-gray-900 min-w-[4rem] text-center">
              {currentYear}
            </span>
            <button
              onClick={() => onYearChange(currentYear + 1)}
              className="p-2 rounded-md hover:bg-gray-200 transition-colors"
              aria-label="Année suivante"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <div className="inline-block min-w-full">
          {/* Header */}
          <div className="flex bg-gray-100 border-b border-gray-300">
            <div className="w-12 py-2 px-2 text-xs font-medium text-gray-700 border-r border-gray-300 flex items-center justify-center">
              Jour
            </div>
            {months.map((month, index) => (
              <div key={month} className="w-24 py-2 px-2 text-xs font-medium text-gray-700 border-r border-gray-300 text-center">
                {month}
              </div>
            ))}
          </div>

          {/* Days */}
          {Array.from({ length: maxDays }, (_, dayIndex) => (
            <div key={dayIndex} className="flex border-b border-gray-200 hover:bg-gray-50 transition-colors">
              <div className="w-12 py-1 px-2 text-xs text-gray-600 border-r border-gray-300 flex items-center justify-center font-medium">
                {dayIndex + 1}
              </div>
              {months.map((_, monthIndex) => renderCell(dayIndex + 1, monthIndex))}
            </div>
          ))}
        </div>
      </div>

      {/* Footer with instructions */}
      <div className="bg-gray-50 px-6 py-3 border-t border-gray-200">
        <p className="text-xs text-gray-600">
          Survolez les cases colorées pour voir les détails des stages. 
          Les couleurs indiquent la disponibilité : <span className="text-green-600 font-medium">vert (disponible)</span>, 
          <span className="text-orange-600 font-medium">orange (1-2 places)</span>, 
          <span className="text-red-600 font-medium">rouge (complet)</span>.
        </p>
      </div>
    </div>
  );
}