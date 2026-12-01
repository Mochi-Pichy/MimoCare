import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function MimoAvatar({ species = 'original', mood = 'calm', accessory = null, size = 110 }) {
  const isDog = species === 'dog';
  const bodyColor = isDog ? '#F6D7B0' : '#9FE2C8';
  const bellyColor = isDog ? '#FFF5E4' : '#E8FBF3';

  const moodFace = mood === 'tired' ? '︶ ‿ ︶' : mood === 'happy' ? '^ ‿ ^' : '• ‿ •';
  const accessoryBadge =
    accessory === 'crown' ? '👑' :
    accessory === 'glasses' ? '🕶️' :
    accessory === 'scarf' ? '🧣' : null;

  return (
    <View style={[styles.wrapper, { width: size * 1.25, height: size * 1.25 }]}>
      {accessoryBadge && <Text style={styles.accessory}>{accessoryBadge}</Text>}
      {!isDog && <Text style={styles.sprout}>🌱</Text>}
      <View style={[styles.body, { width: size, height: size * 1.05, backgroundColor: bodyColor, borderRadius: size * 0.45 }]}>
        <Text style={styles.eyes}>{moodFace}</Text>
        <View style={[styles.belly, { width: size * 0.52, height: size * 0.36, backgroundColor: bellyColor, borderRadius: size * 0.25 }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', justifyContent: 'center' },
  sprout: { fontSize: 22, marginBottom: -8, zIndex: 2 },
  accessory: { fontSize: 22, position: 'absolute', top: 2, right: 12, zIndex: 3 },
  body: { alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, elevation: 3 },
  eyes: { fontSize: 18, fontWeight: '700', color: '#232B27', marginBottom: 6 },
  belly: { marginTop: 2 },
});