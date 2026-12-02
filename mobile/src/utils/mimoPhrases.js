const TOUCH_REACTIONS = [
  { text: '¡Prrr~! Qué rico sentir tu cariño.', mood: 'happy' },
  { text: 'Aquí estoy a tu lado, sin prisas.', mood: 'calm' },
  { text: '¡Jeje! Me gusta cuando pasamos un ratito juntos.', mood: 'happy' },
  { text: 'Respira hondo... todo va a ir bien.', mood: 'calm' },
];

export function getTouchReaction(mimoName = 'MIMO') {
  const pick = TOUCH_REACTIONS[Math.floor(Math.random() * TOUCH_REACTIONS.length)];
  return {
    ...pick,
    text: `${mimoName}: "${pick.text}"`,
  };
}

export function buildCheckInPhrase({ mood, intensity = 3, context = '', mimoName = 'MIMO' }) {
  const m = (mood || '').toLowerCase();
  const ctx = (context || '').toLowerCase();
  const highIntensity = Number(intensity) >= 4;

  // Reglas específicas por ánimo + contexto
  if ((m.includes('triste') || m.includes('sad')) && (ctx.includes('trabajo') || ctx.includes('chamba') || ctx.includes('oficina'))) {
    return 'Un mal momento laboral no define lo mucho que vales. Estoy aquí contigo.';
  }

  if ((m.includes('feliz') || m.includes('content') || m.includes('happy') || m.includes('bien')) && (ctx.includes('familia') || ctx.includes('casa'))) {
    return '¡Qué alegría más grande! Te mereces toda esa felicidad.';
  }

  if (m.includes('triste') || m.includes('sad') || m.includes('bajón') || m.includes('bajon')) {
    return highIntensity
      ? 'Siento que hoy pese un poquito más. No tienes que cargarlo todo sola; aquí me tienes.'
      : 'Está bien sentir tristeza a veces. Vamos despacito y con mucho cariño.';
  }

  if (m.includes('estres') || m.includes('ansie') || m.includes('agobi') || m.includes('cansad')) {
    return highIntensity
      ? 'Veo que traes bastante encima. Hagamos una pausa chiquita: un paso a la vez es suficiente.'
      : 'Tu cuerpo y tu mente merecen un respiro. Hoy cuidarte también es avanzar.';
  }

  if (m.includes('feliz') || m.includes('content') || m.includes('bien') || m.includes('tranquil') || m.includes('calma')) {
    return '¡Qué bonito verte en este momento! Guardemos este respiro bueno para el día.';
  }

  if (context && context.trim()) {
    return `Gracias por contarme sobre ${context.trim()}. ${mimoName} te acompaña en cada paso.`;
  }

  return `Gracias por registrar cómo te sientes hoy. ${mimoName} está cerquita de ti.`;
}