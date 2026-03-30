export type UserRole = 'student' | 'organizer' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  role: UserRole;
  photoURL: string | null;
  createdAt: any; // Timestamp
}

export interface Event {
  id: string;
  title: string;
  description: string;
  organizerId: string;
  organizerName: string;
  date: any; // Timestamp
  location: string;
  category: string;
  capacity: number;
  registeredCount: number;
  imageUrl?: string;
  createdAt: any; // Timestamp
}

export interface Registration {
  id: string;
  eventId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt: any; // Timestamp
}
