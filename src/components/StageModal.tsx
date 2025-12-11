import React, { useState, useEffect } from 'react';
import { X, Trash2 } from 'lucide-react';
import { Stage, House } from '../types';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

interface StageModalProps {
  isOpen: boolean;
  onClose: () => void;
  stage?: Stage;
  onSuccess: () => void;
}

export default function StageModal({ isOpen, onClose, stage, onSuccess }: StageModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    start_date: '',
    end_date: '',
    category: 'Nature',
  });
  const [houses, setHouses] = useState<House[]>([]);
  const [existingBookings, setExistingBookings] = useState<Array<{
    id: string;
    participant_name: string;
    participant_email: string;
    house_name: string;
  }>>([]);
  const [participants, setParticipants] = useState<Array<{
    name: string;
    email: string;
    house_id: string;
  }>>([]);

  useEffect(() => {
    if (stage) {
      setFormData({
        title: stage.title,
        start_date: new Date(stage.start_date).toISOString().split('T')[0],
        end_date: new Date(stage.end_date).toISOString().split('T')[0],
        category: stage.category,
      });
    }
  }, [stage]);

  useEffect(() => {
    async function fetchExistingBookings() {
      if (!stage?.id) return;
      
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          id,
          participant_name,
          participant_email,
          houses (
            name
          )
        `)
        .eq('stage_id', stage.id);
      
      if (error) {
        toast.error('Erreur lors du chargement des réservations');
        return;
      }
      
      setExistingBookings(
        data.map(booking => ({
          id: booking.id,
          participant_name: booking.participant_name,
          participant_email: booking.participant_email,
          house_name: booking.houses.name,
        })) || []
      );
    }
    
    fetchExistingBookings();
  }, [stage]);

  useEffect(() => {
    async function fetchHouses() {
      const { data, error } = await supabase
        .from('houses')
        .select('*')
        .order('name', { ascending: true });
      
      if (error) {
        toast.error('Erreur lors du chargement des maisons');
        return;
      }
      
      setHouses(data || []);
    }
    
    fetchHouses();
  }, []);

  const handleDeleteBooking = async (bookingId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette réservation ?')) return;

    try {
      const { error } = await supabase
        .from('bookings')
        .delete()
        .eq('id', bookingId);

      if (error) throw error;
      
      setExistingBookings(prev => prev.filter(booking => booking.id !== bookingId));
      toast.success('Réservation supprimée avec succès');
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erreur lors de la suppression de la réservation');
    }
  };

  const addParticipant = () => {
    setParticipants([...participants, { name: '', email: '', house_id: '' }]);
  };

  const removeParticipant = (index: number) => {
    setParticipants(participants.filter((_, i) => i !== index));
  };

  const updateParticipant = (index: number, field: keyof typeof participants[0], value: string) => {
    const newParticipants = [...participants];
    newParticipants[index] = { ...newParticipants[index], [field]: value };
    setParticipants(newParticipants);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const { start_date, end_date } = formData;
      if (new Date(start_date) >= new Date(end_date)) {
        throw new Error('La date de fin doit être postérieure à la date de début');
      }
      
      // Check house capacity for each participant
      const houseBookings = new Map<string, number>();
      
      // Count existing bookings for each house
      existingBookings.forEach(booking => {
        const house = houses.find(h => h.name === booking.house_name);
        if (house) {
          houseBookings.set(house.id, (houseBookings.get(house.id) || 0) + 1);
        }
      });
      
      // Check capacity for new participants
      for (const participant of participants) {
        const house = houses.find(h => h.id === participant.house_id);
        if (!house) continue;
        
        const currentBookings = houseBookings.get(house.id) || 0;
        houseBookings.set(house.id, currentBookings + 1);
        
        if (houseBookings.get(house.id)! > house.capacity) {
          throw new Error(`${house.name} n'a plus de place disponible (capacité: ${house.capacity} personnes)`);
        }
      }
      
      // Validate participants
      for (const participant of participants) {
        if (!participant.name || !participant.email || !participant.house_id) {
          throw new Error('Tous les champs des participants doivent être remplis');
        }
      }

      let stageId = stage?.id;
      
      if (stage?.id) {
        const { error } = await supabase
          .from('stages')
          .update({
            ...formData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', stage.id);

        if (error) throw error;
        toast.success('Stage modifié avec succès');
      } else {
        const { data, error } = await supabase
          .from('stages')
          .insert([formData])
          .select()
          .single();

        if (error) throw error;
        stageId = data.id;
      }

      // Create bookings for participants
      if (stageId && participants.length > 0) {
        const { error: bookingError } = await supabase
          .from('bookings')
          .insert(
            participants.map(p => ({
              stage_id: stageId,
              house_id: p.house_id,
              participant_name: p.name,
              participant_email: p.email
            }))
          );

        if (bookingError) throw bookingError;
        toast.success('Stage créé avec succès');
      }

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error:', error);
      toast.error(error instanceof Error ? error.message : 'Une erreur est survenue');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 overflow-y-auto">
      <div className="bg-white rounded-lg p-8 max-w-2xl w-full mx-4 my-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-900">
            {stage ? 'Modifier le stage' : 'Nouveau stage'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700">
              Titre
            </label>
            <input
              type="text"
              id="title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="start_date" className="block text-sm font-medium text-gray-700">
                Date de début
              </label>
              <input
                type="date"
                id="start_date"
                value={formData.start_date}
                onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                required
              />
            </div>

            <div>
              <label htmlFor="end_date" className="block text-sm font-medium text-gray-700">
                Date de fin
              </label>
              <input
                type="date"
                id="end_date"
                value={formData.end_date}
                onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700">
              Catégorie
            </label>
            <select
              id="category"
              value={formData.category}
              onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
              required
            >
              <option value="Nature">Nature</option>
              <option value="Froid">Froid</option>
              <option value="Ressourcement">Ressourcement</option>
              <option value="Jeûne">Jeûne</option>
            </select>
          </div>

          {stage && existingBookings.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900">Réservations existantes</h3>
              <div className="border rounded-lg divide-y">
                {existingBookings.map((booking) => (
                  <div key={booking.id} className="p-4 flex justify-between items-start">
                    <div>
                      <div className="font-medium text-gray-900">{booking.participant_name}</div>
                      <div className="text-sm text-gray-500">{booking.participant_email}</div>
                      <div className="text-sm text-gray-500">Maison {booking.house_name}</div>
                    </div>
                    <button
                      onClick={() => handleDeleteBooking(booking.id)}
                      className="text-red-600 hover:text-red-700 p-1 rounded-full hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium text-gray-900">Participants</h3>
              <button
                type="button"
                onClick={addParticipant}
                className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md text-emerald-700 bg-emerald-100 hover:bg-emerald-200"
              >
                Ajouter un participant
              </button>
            </div>
            
            {participants.map((participant, index) => (
              <div key={index} className="p-4 border rounded-lg space-y-4">
                <div className="flex justify-between">
                  <h4 className="font-medium text-gray-900">Participant {index + 1}</h4>
                  <button
                    type="button"
                    onClick={() => removeParticipant(index)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Nom</label>
                    <input
                      type="text"
                      value={participant.name}
                      onChange={(e) => updateParticipant(index, 'name', e.target.value)}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Email</label>
                    <input
                      type="email"
                      value={participant.email}
                      onChange={(e) => updateParticipant(index, 'email', e.target.value)}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                      required
                    />
                  </div>
                  
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-700">Hébergement</label>
                    <select
                      value={participant.house_id}
                      onChange={(e) => updateParticipant(index, 'house_id', e.target.value)}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 h-[120px]"
                      size={5}
                      required
                    >
                      <option value="">Sélectionner une maison</option>
                      {houses.map(house => {
                        const bookingsCount = existingBookings.filter(b => b.house_name === house.name).length;
                        const newBookingsCount = participants.filter(p => p.house_id === house.id).length;
                        const totalBookings = bookingsCount + newBookingsCount;
                        const remainingSpots = house.capacity - totalBookings;
                        const isDisabled = remainingSpots <= 0;

                        return (
                          <option 
                            key={house.id} 
                            value={house.id}
                            disabled={isDisabled}
                          >
                            {house.name} ({remainingSpots} places disponibles)
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700"
            >
              {stage ? 'Modifier' : 'Créer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}