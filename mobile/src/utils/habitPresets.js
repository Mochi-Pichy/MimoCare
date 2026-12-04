const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]; // 0 = lunes ... 6 = domingo

const BASE = [
  { key: 'agua',      title: 'Tomar agua',   icon: 'water-outline',            goal: 6,  unit: 'vaso',   unitPlural: 'vasos',   step: 1 },
  { key: 'dormir',    title: 'Dormir mejor', icon: 'moon-outline',             goal: 8,  unit: 'hora',   unitPlural: 'horas',   step: 1 },
  { key: 'respirar',  title: 'Respirar',     icon: 'leaf-outline',             goal: 2,  unit: 'minuto', unitPlural: 'minutos', step: 1 },
  { key: 'correr',    title: 'Correr',       icon: 'flash-outline',            goal: 20, unit: 'minuto', unitPlural: 'minutos', step: 5 },
  { key: 'estudiar',  title: 'Estudiar',     icon: 'book-outline',             goal: 30, unit: 'minuto', unitPlural: 'minutos', step: 10 },
  { key: 'descansar', title: 'Descansar',    icon: 'battery-charging-outline', goal: 10, unit: 'minuto', unitPlural: 'minutos', step: 5 },
];

export const HABIT_PRESETS = BASE.map((p) => ({
  ...p,
  days: ALL_DAYS,
  subtitle: `${p.goal} ${p.goal === 1 ? p.unit : p.unitPlural}`,
}));