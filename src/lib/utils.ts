import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

export function getPlatformColor(platform: string): string {
  const colors: Record<string, string> = {
    YouTube: '#FF0000',
    Instagram: '#E4405F',
    Facebook: '#1877F2',
    TikTok: '#000000',
    LinkedIn: '#0077B5',
    Substack: '#FF6719',
    Medium: '#000000',
    Beehiiv: '#FF6B00',
  };
  return colors[platform] || '#666';
}
