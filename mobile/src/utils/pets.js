export const PETS = [
  { id: 'original', label: 'Criatura Mimo', emoji: '🌱', image: null },
  { id: 'perrito',  label: 'Perrito',  emoji: '🐶', image: require('../../assets/pets/perrito.png') },
  { id: 'gatito',   label: 'Gatito',   emoji: '🐱', image: require('../../assets/pets/gatito.png') },
  { id: 'tortuga',  label: 'Tortuga',  emoji: '🐢', image: require('../../assets/pets/tortuga.png') },
  { id: 'panda',    label: 'Panda',    emoji: '🐼', image: require('../../assets/pets/panda.png') },
  { id: 'conejito', label: 'Conejito', emoji: '🐰', image: require('../../assets/pets/conejito.png') },
];

export const getPet = (id) => PETS.find((p) => p.id === id) ?? PETS[0];