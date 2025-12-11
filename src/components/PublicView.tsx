import React, { useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import { Wind, Leaf, Sun, Salad, Calendar, Table, AlertCircle } from 'lucide-react';
import clsx from 'clsx';
import { supabase } from '../lib/supabase';
import YearTableView from './YearTableView';
import type { Stage, House, Booking } from '../types';
import toast from 'react-hot-toast';

const categories = [
  { id: 'Froid', label: 'Froid', icon: Wind, color: 'blue' },
  { id: 'Nature', label: 'Nature', icon: Leaf, color: 'green' },
  { id: 'Ressourcement', label: 'Ressourcement', icon: Sun, color: 'yellow' },
  { id: 'Jeûne', label: 'Jeûne', icon: Salad, color: 'purple' },
] as const;

type ViewMode = 'calendar' | 'yearTable';

export default function PublicView() {
  const [stages, setStages] = useState<Stage[]>([]);
  const [houses, setHouses] = useState<House[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set(categories.map(cat => cat.id)));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);
      setError(null);

      // Check if environment variables are properly loaded
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error('Configuration manquante: Les variables d\'environnement VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY ne sont pas définies.');
      }

      // Test basic connectivity first
      try {
        const healthCheck = await fetch(`${supabaseUrl}/rest/v1/`, {
          method: 'HEAD',
          headers: {
            'apikey': supabaseAnonKey,
          }
        });

        if (!healthCheck.ok) {
          throw new Error(`Impossible de se connecter à Supabase (Status: ${healthCheck.status}). Vérifiez que votre projet Supabase est actif et accessible.`);
        }
      } catch (networkError) {
        if (networkError instanceof TypeError && networkError.message.includes('Failed to fetch')) {
          throw new Error(`Erreur de réseau: Impossible d'atteindre le serveur Supabase à l'adresse ${supabaseUrl}. Vérifiez:\n1. Votre connexion internet\n2. Que l'URL Supabase est correcte\n3. Que votre projet Supabase est actif\n4. Les paramètres CORS de votre projet Supabase`);
        }
        throw networkError;
      }

      const [stagesRes, housesRes, bookingsRes] = await Promise.all([
        supabase.from('stages').select('*').order('start_date', { ascending: true }),
        supabase.from('houses').select('*'),
        supabase.from('bookings').select('*'),
      ]);

      if (stagesRes.error) {
        if (stagesRes.error.code === '42P01') {
          throw new Error('La table "stages" n\'existe pas. Assurez-vous que les migrations de base de données ont été exécutées.');
        }
        throw new Error(`Erreur lors de la récupération des stages: ${stagesRes.error.message}`);
      }

      if (housesRes.error) {
        if (housesRes.error.code === '42P01') {
          throw new Error('La table "houses" n\'existe pas. Assurez-vous que les migrations de base de données ont été exécutées.');
        }
        throw new Error(`Erreur lors de la récupération des maisons: ${housesRes.error.message}`);
      }

      if (bookingsRes.error) {
        if (bookingsRes.error.code === '42P01') {
          throw new Error('La table "bookings" n\'existe pas. Assurez-vous que les migrations de base de données ont été exécutées.');
        }
        throw new Error(`Erreur lors de la récupération des réservations: ${bookingsRes.error.message}`);
      }

      setStages(stagesRes.data || []);
      setHouses(housesRes.data || []);
      setBookings(bookingsRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue lors du chargement des données';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }

  const toggleCategory = (category: string) => {
    setSelectedCategories(prev => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const filteredEvents = stages
    .filter(stage => selectedCategories.has(stage.category))
    .map(stage => {
      // Calculate total capacity and bookings for this stage
      const stageBookings = bookings.filter(b => b.stage_id === stage.id);
      const totalCapacity = houses.reduce((sum, house) => sum + house.capacity, 0);
      const totalBookings = stageBookings.length;
      const remainingSpots = totalCapacity - totalBookings;

      // Apply color rules: green (available), orange (1-2 spots), red (full)
      let backgroundColor;
      if (remainingSpots <= 0) {
        backgroundColor = '#ef4444'; // Red for full
      } else if (remainingSpots <= 2) {
        backgroundColor = '#f97316'; // Orange for 1-2 spots left
      } else {
        backgroundColor = '#22c55e'; // Green for available
      }

      return {
        id: stage.id,
        title: stage.title, // Only show title as requested
        start: stage.start_date,
        end: stage.end_date,
        backgroundColor,
        borderColor: 'transparent',
        textColor: '#ffffff',
        extendedProps: {
          category: stage.category,
          remainingSpots,
          totalCapacity,
          totalBookings,
        }
      };
    });

  if (error) {
    return (
      <div className="space-y-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex">
            <AlertCircle className="h-5 w-5 text-red-400 mt-0.5" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                Erreur de connexion à la base de données
              </h3>
              <div className="mt-2 text-sm text-red-700">
                <div className="whitespace-pre-line">{error}</div>
              </div>
              <div className="mt-6 space-y-3">
                <button
                  onClick={fetchData}
                  className="bg-red-100 text-red-800 px-4 py-2 rounded-md text-sm font-medium hover:bg-red-200 transition-colors"
                >
                  Réessayer la connexion
                </button>
                <div className="text-xs text-red-600 bg-red-100 p-3 rounded-md">
                  <strong>Solutions possibles:</strong>
                  <ul className="mt-1 list-disc list-inside space-y-1">
                    <li>Vérifiez que votre projet Supabase est actif</li>
                    <li>Vérifiez vos variables d'environnement (.env)</li>
                    <li>Ajoutez http://localhost:5173 aux origines CORS dans Supabase</li>
                    <li>Vérifiez votre connexion internet</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* View Mode Toggle */}
      <div className="bg-white shadow-sm rounded-lg p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-700">Mode d'affichage</h3>
          <div className="flex rounded-md shadow-sm">
            <button
              onClick={() => setViewMode('calendar')}
              className={clsx(
                'inline-flex items-center px-3 py-2 text-sm font-medium rounded-l-md border transition-colors',
                viewMode === 'calendar'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              )}
            >
              <Calendar className="w-4 h-4 mr-2" />
              Calendrier
            </button>
            <button
              onClick={() => setViewMode('yearTable')}
              className={clsx(
                'inline-flex items-center px-3 py-2 text-sm font-medium rounded-r-md border-t border-r border-b transition-colors',
                viewMode === 'yearTable'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              )}
            >
              <Table className="w-4 h-4 mr-2" />
              Vue Annuelle
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="bg-white shadow-sm rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-700 mb-3">Légende des couleurs</h3>
        <div className="flex flex-wrap gap-4 text-xs">
          <div className="flex items-center">
            <div className="w-4 h-4 bg-green-500 rounded mr-2"></div>
            <span>Places disponibles</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-orange-500 rounded mr-2"></div>
            <span>1-2 places restantes</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-red-500 rounded mr-2"></div>
            <span>Complet</span>
          </div>
        </div>
      </div>

      {/* Category filters */}
      <div className="bg-white shadow-sm rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-700 mb-3">Filtrer par catégorie</h3>
        <div className="flex flex-wrap gap-2">
          {categories.map(({ id, label, icon: Icon, color }) => (
            <button
              key={id}
              onClick={() => toggleCategory(id)}
              className={clsx(
                'inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium transition-colors',
                selectedCategories.has(id)
                  ? color === 'blue'
                    ? 'bg-blue-100 text-blue-800 ring-2 ring-blue-500'
                    : color === 'green'
                    ? 'bg-green-100 text-green-800 ring-2 ring-green-500'
                    : color === 'yellow'
                    ? 'bg-yellow-100 text-yellow-800 ring-2 ring-yellow-500'
                    : 'bg-purple-100 text-purple-800 ring-2 ring-purple-500'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              )}
              aria-pressed={selectedCategories.has(id)}
            >
              <Icon className="w-4 h-4 mr-1.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      {viewMode === 'yearTable' ? (
        <YearTableView
          stages={stages}
          houses={houses}
          bookings={bookings}
          selectedCategories={selectedCategories}
          currentYear={currentYear}
          onYearChange={setCurrentYear}
        />
      ) : (
        <div className="bg-white shadow-sm rounded-lg p-4">
          {loading ? (
            <div className="h-96 flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto mb-4" />
                <p className="text-gray-500">Chargement du calendrier...</p>
              </div>
            </div>
          ) : (
            <FullCalendar
              plugins={[dayGridPlugin]}
              initialView="dayGridMonth"
              events={filteredEvents}
              headerToolbar={{
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,dayGridWeek',
              }}
              locale="fr"
              buttonText={{
                today: "Aujourd'hui",
                month: 'Mois',
                week: 'Semaine',
              }}
              height="auto"
              dayMaxEvents={3}
              moreLinkText="autres"
              eventDisplay="block"
              displayEventTime={false}
              displayEventEnd={false}
              eventDidMount={(info) => {
                // Add tooltip with additional information
                const { remainingSpots, totalCapacity } = info.event.extendedProps;
                info.el.title = `${info.event.title}\nPlaces: ${totalCapacity - remainingSpots}/${totalCapacity}`;
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}