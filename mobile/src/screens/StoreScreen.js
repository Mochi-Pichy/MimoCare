import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import MimoAvatar from '../components/MimoAvatar';

const SPECIES_OPTIONS = [
  {
    key: 'original',
    label: 'MIMO regordete',
    subtitle: 'Con hojita y pancita suave',
  },
  {
    key: 'dog',
    label: 'Perrito',
    subtitle: 'Orejas tiernas y patitas',
  },
];

const STYLE_ITEMS = [
  { key: 'classic', name: 'Clásico', cost: 0 },
  { key: 'mint', name: 'Bosque Menta', cost: 20 },
  { key: 'peach', name: 'Atardecer Melocotón', cost: 25 },
  { key: 'cosmic', name: 'Noche Cósmica', cost: 30 },
];

const ACCESSORIES = [
  { key: 'crown', name: 'Coronita', cost: 25, icon: '👑' },
  { key: 'glasses', name: 'Lentes cute', cost: 20, icon: '🤓' },
  { key: 'scarf', name: 'Bufandita', cost: 20, icon: '🧣' },
];

export default function StoreScreen({ navigation }) {
  const { theme, userId, mimo, setMimo, refreshAll } = useApp();
  const [unlockedStyles, setUnlockedStyles] = useState(['classic']);
  const [unlockedAccs, setUnlockedAccs] = useState([]);
  const [busyKey, setBusyKey] = useState(null);

  const storageKey = `@mimocare_unlocks_${userId || 'guest'}`;

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.styles)) setUnlockedStyles(parsed.styles);
          if (Array.isArray(parsed.accessories)) setUnlockedAccs(parsed.accessories);
        }
      } catch (_) {}
    })();
  }, [storageKey]);

  async function persistUnlocks(nextStyles, nextAccs) {
    setUnlockedStyles(nextStyles);
    setUnlockedAccs(nextAccs);
    try {
      await AsyncStorage.setItem(
        storageKey,
        JSON.stringify({ styles: nextStyles, accessories: nextAccs })
      );
    } catch (_) {}
  }

  async function handleSelectSpecies(nextSpecies) {
    if (mimo.species === nextSpecies || busyKey) return;
    setBusyKey(`species-${nextSpecies}`);

    const updated = { ...mimo, species: nextSpecies };
    setMimo((prev) => ({ ...prev, species: nextSpecies }));
    await api.saveCache({ mimo: updated });

    try {
      if (userId) {
        await api.updateMimo(userId, { species: nextSpecies });
      }
    } catch (_) {
      // Si el servidor no responde, conserva el cambio local y en caché
    } finally {
      setBusyKey(null);
    }
  }

  async function handleStyleAction(item) {
    if (busyKey) return;
    const isUnlocked = unlockedStyles.includes(item.key);
    const isEquipped = (mimo.style_key || 'classic') === item.key;

    if (isUnlocked) {
      if (isEquipped) return;
      setBusyKey(item.key);
      const updated = { ...mimo, style_key: item.key };
      setMimo(updated);
      await api.saveCache({ mimo: updated });
      try {
        if (userId) await api.updateMimo(userId, { style_key: item.key });
      } catch (_) {}
      setBusyKey(null);
      return;
    }

    const currentCoins = mimo.coins ?? 0;
    if (currentCoins < item.cost) {
      Alert.alert(
        'Monedas insuficientes',
        `Necesitas ${item.cost} monedas para desbloquear ${item.name}.`
      );
      return;
    }

    setBusyKey(item.key);
    const nextCoins = currentCoins - item.cost;
    const nextStyles = [...unlockedStyles, item.key];
    const updated = { ...mimo, coins: nextCoins, style_key: item.key };

    setMimo(updated);
    await persistUnlocks(nextStyles, unlockedAccs);
    await api.saveCache({ mimo: updated });

    try {
      if (userId) {
        await api.updateMimo(userId, { coins: nextCoins, style_key: item.key });
        await refreshAll(userId);
      }
    } catch (_) {}
    setBusyKey(null);
  }

  async function handleAccessoryAction(item) {
    if (busyKey) return;
    const isUnlocked = unlockedAccs.includes(item.key);
    const isEquipped = mimo.equipped_accessory === item.key;

    if (isUnlocked) {
      const nextAcc = isEquipped ? null : item.key;
      setBusyKey(item.key);
      const updated = { ...mimo, equipped_accessory: nextAcc };
      setMimo(updated);
      await api.saveCache({ mimo: updated });
      try {
        if (userId) await api.updateMimo(userId, { equipped_accessory: nextAcc });
      } catch (_) {}
      setBusyKey(null);
      return;
    }

    const currentCoins = mimo.coins ?? 0;
    if (currentCoins < item.cost) {
      Alert.alert(
        'Monedas insuficientes',
        `Necesitas ${item.cost} monedas para comprar ${item.name}.`
      );
      return;
    }

    setBusyKey(item.key);
    const nextCoins = currentCoins - item.cost;
    const nextAccs = [...unlockedAccs, item.key];
    const updated = { ...mimo, coins: nextCoins, equipped_accessory: item.key };

    setMimo(updated);
    await persistUnlocks(unlockedStyles, nextAccs);
    await api.saveCache({ mimo: updated });

    try {
      if (userId) {
        await api.buyAccessory(userId, item.key, item.cost);
        await refreshAll(userId);
      }
    } catch (_) {}
    setBusyKey(null);
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={22} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Estilo de {mimo.name || 'MIMO'}
          </Text>
          <View style={[styles.coinsPill, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={{ fontSize: 15 }}>🪙</Text>
            <Text style={[styles.coinsText, { color: theme.text }]}>{mimo.coins ?? 50}</Text>
          </View>
        </View>

        <View style={styles.previewBox}>
          <MimoAvatar
            species={mimo.species || 'original'}
            mood={mimo.mood_state || 'calm'}
            accessory={mimo.equipped_accessory}
            styleKey={mimo.style_key || 'classic'}
            size={150}
          />
          <View style={[styles.shadow, { backgroundColor: theme.border }]} />
        </View>

        {/* Selector rápido de especie */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Especie</Text>
        <View style={styles.speciesRow}>
          {SPECIES_OPTIONS.map((opt) => {
            const active = (mimo.species || 'original') === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                onPress={() => handleSelectSpecies(opt.key)}
                style={[
                  styles.speciesCard,
                  {
                    backgroundColor: active ? theme.cardMint : theme.card,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={[styles.speciesTitle, { color: theme.text }]}>{opt.label}</Text>
                <Text style={[styles.speciesSub, { color: theme.textMuted }]}>{opt.subtitle}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Estilos de color con monedas */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Estilos con monedas</Text>
        <View style={styles.grid}>
          {STYLE_ITEMS.map((item) => {
            const isUnlocked = unlockedStyles.includes(item.key);
            const isEquipped = (mimo.style_key || 'classic') === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => handleStyleAction(item)}
                style={[
                  styles.itemCard,
                  {
                    backgroundColor: isEquipped ? theme.cardMint : theme.card,
                    borderColor: isEquipped ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={[styles.itemName, { color: theme.text }]}>{item.name}</Text>
                <Text style={[styles.itemStatus, { color: theme.primaryDark }]}>
                  {isEquipped ? 'Activo ✓' : isUnlocked ? 'Usar' : `🪙 ${item.cost}`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Accesorios */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Accesorios</Text>
        <View style={styles.grid}>
          {ACCESSORIES.map((item) => {
            const isUnlocked = unlockedAccs.includes(item.key);
            const isEquipped = mimo.equipped_accessory === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => handleAccessoryAction(item)}
                style={[
                  styles.itemCard,
                  {
                    backgroundColor: isEquipped ? theme.cardPeach : theme.card,
                    borderColor: isEquipped ? '#D99B66' : theme.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 22 }}>{item.icon}</Text>
                <Text style={[styles.itemName, { color: theme.text }]}>{item.name}</Text>
                <Text style={[styles.itemStatus, { color: theme.primaryDark }]}>
                  {isEquipped ? 'Puesto ✓' : isUnlocked ? 'Ponerse' : `🪙 ${item.cost}`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: '800' },
  coinsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
  },
  coinsText: { fontSize: 14, fontWeight: '800' },
  previewBox: { alignItems: 'center', paddingVertical: 6 },
  shadow: { width: 84, height: 11, borderRadius: 50, marginTop: 4, opacity: 0.4 },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginTop: 4 },
  speciesRow: { flexDirection: 'row', gap: 10 },
  speciesCard: {
    flex: 1,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1.5,
    gap: 3,
  },
  speciesTitle: { fontSize: 15, fontWeight: '800' },
  speciesSub: { fontSize: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  itemCard: {
    width: '48%',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1.5,
    gap: 6,
  },
  itemName: { fontSize: 14, fontWeight: '800' },
  itemStatus: { fontSize: 13, fontWeight: '700' },
});