import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { House } from '../types';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

interface HouseModalProps {
  isOpen: boolean;
  onClose: () => void;
  house?: House;
  onSuccess: () => void;
}

export default function HouseModal({ isOpen, onClose, house, onSuccess }: HouseModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    capacity: 1,
  });

  useEffect(() => {
    if (house) {
      setFormData({
        name: house.name,
        capacity: house.capacity,
      });
    } else {
      setFormData({
        name: '',
        capacity: 1,
      });
    }
  }, [house]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (house?.id) {
        const { error } = await supabase
          .from('houses')
          .update({
            name: formData.name,
            capacity: formData.capacity,
          })
          .eq('id', house.id);

        if (error) throw error;
        toast.success('Maison modifiée avec succès');
      } else {
        const { error } = await supabase
          .from('houses')
          .insert([{
            name: formData.name,
            capacity: formData.capacity,
          }]);

        if (error) throw error;
        toast.success('Maison créée avec succès');
      }

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error:', error);
      toast.error('Une erreur est survenue');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-900">
            {house ? 'Modifier la maison' : 'Nouvelle maison'}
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
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
              Nom de l'hébergement
            </label>
            <input
              type="text"
              id="name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
              placeholder="Ex: Chalet des Pins"
              required
            />
          </div>

          <div>
            <label htmlFor="capacity" className="block text-sm font-medium text-gray-700">
              Capacité
            </label>
            <input
              type="number"
              id="capacity"
              min="1"
              value={formData.capacity}
              onChange={(e) => setFormData(prev => ({ ...prev, capacity: parseInt(e.target.value) }))}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
              required
            />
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
              {house ? 'Modifier' : 'Créer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}