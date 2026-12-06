export const ACCESSORIES = [
  { id: 'glasses', label: 'Lentes',    emoji: '🕶️', cost: 20 },
  { id: 'scarf',   label: 'Bufandita', emoji: '🧣', cost: 20 },
  { id: 'crown',   label: 'Coronita',  emoji: '👑', cost: 25 },
  { id: 'flower',  label: 'Flor',      emoji: '🌸', cost: 25 },
  { id: 'bow',     label: 'Lazo',      emoji: '🎀', cost: 30 },
  { id: 'hat',     label: 'Sombrero',  emoji: '🎩', cost: 60 },
];

export const DECORATIONS = [
  { id: 'jardin',    label: 'Jardín de Flores', emoji: '🌼', scene: '🌼🌷🍃', bg: '#DDF1E4', cost: 40 },
  { id: 'cielo',     label: 'Cielo',            emoji: '☁️', scene: '☁️✨☁️', bg: '#DCEBFA', cost: 40 },
  { id: 'nevado',    label: 'Nevado',           emoji: '❄️', scene: '❄️⛄❄️', bg: '#E3F2FD', cost: 50 },
  { id: 'atardecer', label: 'Atardecer',        emoji: '🌇', scene: '🌇🧡🌇', bg: '#FBE3D6', cost: 60 },
  { id: 'noche',     label: 'Noche',            emoji: '🌙', scene: '🌙⭐✨', bg: '#D9D4EE', cost: 60 },
  { id: 'playa',     label: 'Playa',            emoji: '🏖️', scene: '🌴🐚🌊', bg: '#FFF0C9', cost: 80 },
];

// Colores de la criatura original
export const STYLES = [
  { id: 'classic', label: 'Clásico',       emoji: '🌿', cost: 0 },
  { id: 'mint',    label: 'Bosque Menta',  emoji: '🍃', cost: 20 },
  { id: 'peach',   label: 'Atardecer',     emoji: '🍑', cost: 25 },
  { id: 'cosmic',  label: 'Noche Cósmica', emoji: '🌌', cost: 30 },
];

// Accesorios que tu MimoAvatar ya dibuja por sí mismo
export const NATIVE_ORIGINAL_ACCESSORIES = ['crown', 'glasses', 'scarf', 'bow', 'flower', 'hat'];

export const getAccessory = (id) => ACCESSORIES.find((a) => a.id === id) || null;
export const getDecor = (id) => DECORATIONS.find((d) => d.id === id) || null;