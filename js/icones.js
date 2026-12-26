// Icônes dessinées pour Veille : traits fins, arrondis, 24 x 24.
const svg = (contenu) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${contenu}</svg>`;

export const ICONES = {
  // Soins
  recharger: svg('<path d="M12.8 3.2 7.6 12.6h4.1l-.6 8.2 5.3-9.6h-4.2z"/><path d="M4.4 8.2a8.6 8.6 0 0 0-.4 6.6M19.6 15.8a8.6 8.6 0 0 0 .4-6.6"/>'),
  reparer: svg('<path d="M12 3.4 19.4 7.7v3.1M19.4 15.2v1.1L12 20.6l-7.4-4.3V7.7l3.5-2"/><circle cx="19.4" cy="13" r="1.1" fill="currentColor" stroke="none"/><path d="m9 12.2 2.1 2.1 4-4.4"/>'),
  discuter: svg('<path d="M12 4.2c4.6 0 8.2 2.9 8.2 6.7s-3.6 6.7-8.2 6.7c-.8 0-1.6-.1-2.3-.3L6 19.8l.5-3.6c-1.7-1.2-2.7-3-2.7-5.3 0-3.8 3.6-6.7 8.2-6.7z"/><path d="M8.7 11h.01M12 11h.01M15.3 11h.01" stroke-width="2"/>'),
  veille: svg('<path d="M3.6 10.4c2 3 5 4.7 8.4 4.7s6.4-1.7 8.4-4.7"/><path d="m5.7 13.3-1.5 2M9.6 15l-.7 2.4M14.4 15l.7 2.4M18.3 13.3l1.5 2"/>'),
  eveiller: svg('<path d="M3.4 12.6C5.4 9 8.5 7.2 12 7.2s6.6 1.8 8.6 5.4c-2 3.6-5.1 5.4-8.6 5.4s-6.6-1.8-8.6-5.4z"/><circle cx="12" cy="12.6" r="2.3"/><path d="M12 2.6v1.8M6.4 4.2l.9 1.6M17.6 4.2l-.9 1.6"/>'),
  // Jauges
  energie: svg('<path d="M12.9 3.4 7.4 12.8h4.2l-.6 7.8 5.6-9.8h-4.3z"/>'),
  integrite: svg('<path d="M12 3.6 19.2 7.8v8.4L12 20.4l-7.2-4.2V7.8z"/><path d="M12 8.4 15.2 10.2v3.6L12 15.6l-3.2-1.8v-3.6z"/>'),
  lien: svg('<circle cx="8.8" cy="12" r="5"/><circle cx="15.2" cy="12" r="5"/>'),
  curiosite: svg('<path d="M12 3.6c.6 4.6 3.2 7.5 8.2 8.4-5 .9-7.6 3.8-8.2 8.4-.6-4.6-3.2-7.5-8.2-8.4 5-.9 7.6-3.8 8.2-8.4z"/>'),
  stabilite: svg('<path d="M3.4 9.2c2.9-3.4 5.7-3.4 8.6 0s5.7 3.4 8.6 0"/><path d="M3.4 15.4c2.9-3.4 5.7-3.4 8.6 0s5.7 3.4 8.6 0"/>'),
  // Navigation
  carnet: svg('<path d="M6.2 3.8h10.2a1.8 1.8 0 0 1 1.8 1.8v12.8a1.8 1.8 0 0 1-1.8 1.8H6.2z"/><path d="M6.2 3.8v16.4M4.4 8h1.8M4.4 12h1.8M4.4 16h1.8M9.8 8.4h4.9M9.8 11.8h3.2"/>'),
  reglages: svg('<path d="M4 7.4h7.2M15.6 7.4H20M4 16.6h4.4M12.8 16.6H20"/><circle cx="13.4" cy="7.4" r="2.2"/><circle cx="10.6" cy="16.6" r="2.2"/>'),
  fermer: svg('<path d="m6.4 6.4 11.2 11.2M17.6 6.4 6.4 17.6"/>'),
  suite: svg('<path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>'),
  partager: svg('<path d="M12 3.6v11.2M8.2 7 12 3.4 15.8 7"/><path d="M7.4 10.4H6.2A1.8 1.8 0 0 0 4.4 12.200v6.200A1.8 1.8 0 0 0 6.200 20.200h11.600a1.8 1.8 0 0 0 1.800-1.800v-6.200a1.8 1.8 0 0 0-1.800-1.800h-1.200"/>'),
  ajouter: svg('<rect x="4.400" y="4.400" width="15.200" height="15.200" rx="3.200"/><path d="M12 8.400v7.200M8.400 12h7.200"/>'),
};
