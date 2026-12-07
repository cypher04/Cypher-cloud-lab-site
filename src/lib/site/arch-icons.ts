// Simple line icons for the architecture diagrams (24x24, stroke).
// The reference layout prefers the official Azure icon at
// public/icons/azure/<icon>.svg when that file is in the repo.
import type { ArchIcon } from '../portfolio/types.ts';

export const ICONS: Record<ArchIcon, string> = {
  shield: '<path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4z"/>',
  app: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8"/>',
  'app-idle': '<rect x="3" y="4" width="18" height="14" rx="2" stroke-dasharray="3 3"/><path d="M8 21h8"/>',
  database: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',
  pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  ai: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 12h4"/>',
  storage: '<rect x="3" y="5" width="18" height="5" rx="1.5"/><rect x="3" y="14" width="18" height="5" rx="1.5"/><path d="M7 7.5h.01M7 16.5h.01"/>',
  network: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v5M12 12l-6 5.5M12 12l6 5.5"/>',
  identity: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  user: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21v-1a7 7 0 0 1 14 0v1"/>',
  pipeline: '<circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 12h3M14 12h3"/>',
  function: '<path d="M13 3L5 14h6l-1 7 8-11h-6l1-7z"/>',
  'private-endpoint': '<path d="M7 8l-4 4 4 4M17 8l4 4-4 4"/><path d="M9.5 12h.01M12 12h.01M14.5 12h.01" stroke-width="2.5"/>',
  firewall: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.3h18M3 14.7h18M9 4v5.3M15 4v5.3M12 9.3v5.4M9 14.7V20M15 14.7V20"/>',
  gateway: '<path d="M3 12h4M17 12h4"/><rect x="7" y="6" width="10" height="12" rx="2"/><path d="M10 10l-2 2 2 2M14 10l2 2-2 2"/>',
  monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M6 13l3-3 3 2 5-5M9 21h6"/>',
  vnet: '<path d="M7 7l-4 5 4 5M17 7l4 5-4 5"/><path d="M9.5 12h.01M12 12h.01M14.5 12h.01" stroke-width="2.5"/>',
};
