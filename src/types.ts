/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum Platform {
  YOUTUBE = 'YouTube',
  INSTAGRAM = 'Instagram',
  FACEBOOK = 'Facebook',
  TIKTOK = 'TikTok',
  LINKEDIN = 'LinkedIn',
  SUBSTACK = 'Substack',
  MEDIUM = 'Medium',
  BEEHIIV = 'Beehiiv',
}

export enum TaskStatus {
  PLANNED = 'planned',
  IN_PROGRESS = 'in-progress',
  COMPLETED = 'completed',
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  platform: Platform;
  date: string; // ISO string
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  status: TaskStatus;
  color: string; // Hex code
  category: string; // e.g. "Filming", "Editing"
}

export interface ThemeColors {
  primary: string;
  background: string;
  text: string;
  card: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  categories: Category[];
  primaryColor: string;
}

export interface AppData {
  tasks: Task[];
  settings: UserSettings;
}
