export type Stage = {
  id: string;
  title: string;
  description: string | null;
  start_date: string;
  end_date: string;
  category: 'Jeûne' | 'Froid' | 'Nature' | 'Ressourcement';
  created_at: string;
  updated_at: string;
};

export type House = {
  id: string;
  name: string;
  capacity: number;
  created_at: string;
};

export type Booking = {
  id: string;
  stage_id: string;
  house_id: string;
  participant_name: string;
  participant_email: string;
  created_at: string;
};