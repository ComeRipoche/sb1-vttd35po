import React, { useState, useEffect } from 'react';
import { Plus, Calendar, Trash2, Home, Settings } from 'lucide-react';
import { supabase } from '../lib/supabase';
import StageModal from './StageModal';
import HouseModal from './HouseModal';
import type { Stage, House, Booking } from '../types';
import toast from 'react-hot-toast';

export default function AdminView() {
  const [stages, setStages] = useState<Stage[]>([]);
  const [houses, setHouses] = useState<House[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [isStageModalOpen, setIsStageModalOpen] = useState(false);
  const [selectedStage, setSelectedStage] = useState<Stage | undefined>();
  const [isHouseModalOpen, setIsHouseModalOpen] = useState(false);
  const [selectedHouse, setSelectedHouse] = useState<House | undefined>();
  const [showHouseSettings, setShowHouseSettings] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string>('');

  const months = Array.from({ length: 12 }, (_, i) => {
    const date = new Date(2024, i, 1);
    return {
      value: i.toString().padStart(2, '0'),
      label: new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(date)
    };
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [stagesRes, housesRes, bookingsRes] = await Promise.all([
        supabase.from('stages').select('*').order('start_date', { ascending: true }),
        supabase.from('houses').select('*').order('name', { ascending: true }),
        supabase.from('bookings').select('*'),
      ]);

      if (stagesRes.error) throw stagesRes.error;
      if (housesRes.error) throw housesRes.error;
      if (bookingsRes.error) throw bookingsRes.error;

      setStages(stagesRes.data || []);
      setHouses(housesRes.data || []);
      setBookings(bookingsRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  }

  const handleDeleteStage = async (stageId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce stage ?')) return;

    try {
      const { error } = await supabase
        .from('stages')
        .delete()
        .eq('id', stageId);

      if (error) throw error;
      toast.success('Stage supprimé avec succès');
      fetchData();
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erreur lors de la suppression du stage');
    }
  };

  const handleDeleteHouse = async (houseId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette maison ?')) return;

    try {
      const { error } = await supabase
        .from('houses')
        .delete()
        .eq('id', houseId);

      if (error) throw error;
      toast.success('Maison supprimée avec succès');
      fetchData();
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erreur lors de la suppression de la maison');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">Administration</h1>
        <div className="flex space-x-4">
          <button
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700"
            onClick={() => {
              setSelectedStage(undefined);
              setIsStageModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            Nouveau Stage
          </button>
          <button
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            onClick={() => setShowHouseSettings(!showHouseSettings)}
          >
            <Settings className="h-4 w-4 mr-2" />
            Gérer les maisons
          </button>
        </div>
      </div>

      {showHouseSettings && (
        <div className="bg-white shadow-sm rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <Home className="h-5 w-5 text-emerald-600 mr-2" />
              <h2 className="text-lg font-medium text-gray-900">Gestion des maisons</h2>
            </div>
            <button
              className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md text-emerald-700 bg-emerald-100 hover:bg-emerald-200"
              onClick={() => {
                setSelectedHouse(undefined);
                setIsHouseModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle maison
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {houses.map(house => (
              <div
                key={house.id}
                className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer"
                onClick={() => {
                  setSelectedHouse(house);
                  setIsHouseModalOpen(true);
                }}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium text-gray-900">{house.name}</div>
                    <div className="text-sm text-gray-500">Capacité: {house.capacity} personnes</div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteHouse(house.id);
                    }}
                    className="text-red-600 hover:text-red-700 p-1 rounded-full hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        <div className="bg-white shadow-sm rounded-lg p-6">
          <div className="flex items-center mb-4">
            <Calendar className="h-5 w-5 text-emerald-600 mr-2" />
            <h2 className="text-lg font-medium text-gray-900">Stages</h2>
            <div className="ml-auto">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="block w-48 rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
              >
                <option value="">Tous les mois</option>
                {months.map(month => (
                  <option key={month.value} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {loading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-10 bg-gray-200 rounded" />
              <div className="h-10 bg-gray-200 rounded" />
              <div className="h-10 bg-gray-200 rounded" />
            </div>
          ) : (
            <div className="space-y-4">
              {stages.filter(stage => {
                if (!selectedMonth) return true;
                const stageMonth = new Date(stage.start_date).getMonth().toString().padStart(2, '0');
                return stageMonth === selectedMonth;
              }).map(stage => {
                const stageBookings = bookings.filter(b => b.stage_id === stage.id);
                const houseCapacities = houses.reduce((acc, house) => {
                  const bookingsForHouse = stageBookings.filter(b => b.house_id === house.id);
                  acc[house.name] = {
                    current: bookingsForHouse.length,
                    total: house.capacity
                  };
                  return acc;
                }, {} as Record<string, { current: number; total: number }>);

                return (
                  <div
                    key={stage.id}
                    onClick={() => {
                      setSelectedStage(stage);
                      setIsStageModalOpen(true);
                    }}
                    className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer"
                  >
                    <div className="flex justify-between items-start">
                      <div className="font-medium text-gray-900">{stage.title}</div>
                      <button
                        onClick={(e) => handleDeleteStage(stage.id, e)}
                        className="text-red-600 hover:text-red-700 p-1 rounded-full hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="text-sm text-gray-500">
                      {new Date(stage.start_date).toLocaleDateString('fr-FR')} -{' '}
                      {new Date(stage.end_date).toLocaleDateString('fr-FR')}
                    </div>
                    <div className="mt-2 space-y-1">
                      {Object.entries(houseCapacities).map(([name, { current, total }]) => {
                        const occupancyRate = current / total;
                        const occupancyColor = occupancyRate >= 1 
                          ? 'bg-red-100 text-red-800' 
                          : occupancyRate >= 0.75 
                          ? 'bg-yellow-100 text-yellow-800' 
                          : 'bg-green-100 text-green-800';
                        
                        return (
                          <div key={name} className="flex items-center space-x-2">
                            <span className="text-sm text-gray-600">Maison {name}:</span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${occupancyColor}`}>
                              {current}/{total}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <StageModal
        isOpen={isStageModalOpen}
        onClose={() => {
          setIsStageModalOpen(false);
          setSelectedStage(undefined);
        }}
        stage={selectedStage}
        onSuccess={fetchData}
      />
      <HouseModal
        isOpen={isHouseModalOpen}
        onClose={() => {
          setIsHouseModalOpen(false);
          setSelectedHouse(undefined);
        }}
        house={selectedHouse}
        onSuccess={fetchData}
      />
    </div>
  );
}