export type Priority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending' | 'completed';

export interface Task {
  id: string;
  uid: string;
  title: string;
  description?: string;
  deadline?: string;
  priority: Priority;
  status: TaskStatus;
  createdAt: string;
}

export interface MarkComponent {
  type: string;
  name: string;
  score: number;
  total: number;
  weightage: number;
  classAvg: number;
}

export interface Mark {
  id: string;
  userId: string;
  subject: string;
  semester: string;
  assessments: MarkComponent[];
  createdAt: string;
}

export interface Schedule {
  id: string;
  uid: string;
  type: 'class' | 'event' | 'reminder';
  day?: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  date?: string; // For events/reminders
  startTime: string;
  endTime: string;
  subject: string;
  location?: string;
}

export interface Resource {
  _id: string;
  userId: string;
  type: 'video' | 'pyq';
  title: string;
  subject: string;
  module?: string; // For videos
  url: string;
  isGlobal: boolean;
  creatorRole?: 'admin' | 'user';
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  role?: 'admin' | 'user';
}
