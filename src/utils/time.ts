import type { NewsCategory } from '../types/news';
import editorialPcHardware from '../assets/images/editorial_pc_hardware_1797345573691.jpg';
import editorialConsoleController from '../assets/images/editorial_console_controller_1797345573574.jpg';
import editorialIndieStudio from '../assets/images/editorial_indie_studio_1797345574313.jpg';
import editorialIndustryBriefing from '../assets/images/editorial_industry_briefing_1797345574309.jpg';

export const FALLBACK_IMAGES = {
  pc: editorialPcHardware,
  console: editorialConsoleController,
  indie: editorialIndieStudio,
  industry: editorialIndustryBriefing,
} as const;

export function getEditorialFallbackImage(categories: NewsCategory[], outletId: string): string {
  if (categories.includes('Hardware') || categories.includes('PC') || outletId === 'pcgamer' || outletId === 'rps') {
    return FALLBACK_IMAGES.pc;
  }
  if (
    categories.includes('PlayStation') ||
    categories.includes('Xbox') ||
    categories.includes('Nintendo') ||
    outletId === 'nintendolife' ||
    outletId === 'pushsquare' ||
    outletId === 'purexbox'
  ) {
    return FALLBACK_IMAGES.console;
  }
  if (categories.includes('Reviews') || outletId === 'polygon' || outletId === 'eurogamer') {
    return FALLBACK_IMAGES.indie;
  }
  return FALLBACK_IMAGES.industry;
}

export function formatRelativeTime(timestampMs: number, nowMs: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Yesterday';
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timestampMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatWireClock(timestampMs: number): string {
  return new Date(timestampMs).toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatSyncClock(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '--:--:--';
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatEditionDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatFullPublishedDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
