// Puntos de vista en coordenadas de plano (x este, y norte, z altura, en metros).
// eye = dónde está la cámara, target = hacia dónde mira (y alrededor de qué gira).
// orbit = grados de giro durante el recorrido (por defecto 14 afuera, 7 adentro).
export const VIEWS = [
  { id: 'fachada', label: 'Fachada', eye: [-6.5, -12.5, 2.6], target: [6.5, 4, 1.6], exterior: true },
  { id: 'aerea', label: 'Aérea', eye: [-10, -12, 15], target: [7.5, 7, 1], exterior: true },
  { id: 'maqueta', label: 'Maqueta', eye: [7.5, -5.5, 19], target: [7.5, 7.2, 0], exterior: true, dollhouse: true },
  { id: 'corredor', label: 'Corredor', eye: [10.6, 1.1, 1.65], target: [2, 1.4, 1.45] },
  { id: 'sala', label: 'Sala y comedor', eye: [10.6, 7.3, 1.7], target: [5.2, 4.8, 1.0] },
  { id: 'tv', label: 'Sala TV', eye: [6.8, 7.0, 1.7], target: [11.1, 5.2, 1.1] },
  { id: 'cocina', label: 'Cocina', eye: [6.2, 7.6, 1.7], target: [3.4, 3.7, 0.95] },
  { id: 'comedor', label: 'Comedor', eye: [5.7, 4.9, 1.65], target: [2.6, 7.4, 0.95] },
  { id: 'estar', label: 'Estar mirador', eye: [6.4, 11.75, 1.7], target: [1.0, 14.4, 1.05] },
  { id: 'jacuzzi', label: 'Jacuzzi', eye: [10.9, 11.6, 1.75], target: [8.6, 14.0, 0.55] },
  { id: 'suite', label: 'Suite', eye: [12.1, 14.45, 1.7], target: [14.2, 12.6, 0.8] },
  { id: 'banosuite', label: 'Baño suite', eye: [14.35, 9.1, 1.65], target: [13.6, 10.9, 1.0], orbit: 0 },
  { id: 'hab1', label: 'Habitación 1', eye: [14.45, 0.5, 1.7], target: [12.8, 3.6, 0.7] },
  { id: 'hab2', label: 'Habitación 2', eye: [12.0, 7.55, 1.7], target: [13.6, 4.5, 0.6] },
  { id: 'hab3', label: 'Habitación 3', eye: [5.5, 8.6, 1.7], target: [3.3, 10.8, 0.6] },
];

// Recorrido automático (también es el guion del video).
export const TOUR = ['fachada', 'corredor', 'sala', 'tv', 'cocina', 'comedor', 'estar', 'jacuzzi', 'suite', 'banosuite', 'hab1', 'hab2', 'hab3', 'aerea', 'maqueta'];
