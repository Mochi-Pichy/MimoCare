import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, TextInput, Alert, ActivityIndicator, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import PetStage from '../components/PetStage';
import PetPicker from '../components/PetPicker';
import { getPet } from '../utils/pets';
import { ACCESSORIES, DECORATIONS, STYLES } from '../utils/catalog';

const XP_PER_LEVEL = 200;

export default function ClosetScreen({ navigation }) {
  const { theme, userId, mimo, setMimo } = useApp();
  const currentSpecies = getPet(mimo.species).id;
  const [tab, setTab] = useState('pet');
  const [name, setName] = useState(mimo.name || 'Mimo');
  const [species, setSpecies] = useState(currentSpecies);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);

  const onPrimary = theme.onPrimary || '#fff';
  const success = theme.success || theme.primary;
  const owned = mimo.owned ?? [];
  const has = (it) => it.cost === 0 || owned.includes(it.id);

  const CFG = {
    acc:   { slot: 'accessory', items: ACCESSORIES, equipped: mimo.equipped_accessory },
    decor: { slot: 'decor',     items: DECORATIONS, equipped: mimo.equipped_decor },
    style: { slot: 'style',     items: STYLES,      equipped: mimo.style_key || 'classic' },
  };
  const cfg = CFG[tab];
  const selectedItem = cfg ? cfg.items.find((i) => i.id === selected) || null : null;

  const tabs = [
    { k: 'pet', l: 'Mascota' },
    { k: 'acc', l: 'Accesorios' },
    { k: 'decor', l: 'Decoración' },
  ];
  if (currentSpecies === 'original') tabs.push({ k: 'style', l: 'Color' });

  // Vista previa: pruebas cualquier artículo antes de equiparlo
  const previewSpecies = tab === 'pet' ? species : currentSpecies;
  const previewAcc = tab === 'acc' && selected ? selected : mimo.equipped_accessory;
  const previewDecor = tab === 'decor' && selected ? selected : mimo.equipped_decor;
  const previewStyle = tab === 'style' && selected ? selected : mimo.style_key || 'classic';
  const xpPct = Math.min(100, ((mimo.xp || 0) / XP_PER_LEVEL) * 100);

  function changeTab(k) {
    setTab(k);
    setSelected(null);
  }

  async function handleSavePet() {
    const finalName = name.trim() || 'Mimo';
    setBusy(true);
    try {
      const updated = await api.updateMimo(userId, { name: finalName, species });
      setMimo((prev) => ({ ...prev, ...updated }));
      setName(finalName);
      Alert.alert('Listo', `${finalName} ya está actualizado.`);
    } catch (e) {
      Alert.alert('No se pudo guardar', e.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleEquip() {
    if (!selectedItem || busy) return;
    if (!has(selectedItem)) {
      navigation.replace('Store');
      return;
    }
    setBusy(true);
    try {
      const isOn = cfg.equipped === selectedItem.id;
      const next = isOn && cfg.slot !== 'style' ? null : selectedItem.id;
      const updated = await api.equipItem(userId, cfg.slot, next);
      setMimo((prev) => ({ ...prev, ...updated }));
      setSelected(null);
    } catch (e) {
      Alert.alert('No se pudo guardar', e.message);
    } finally {
      setBusy(false);
    }
  }

  let actionLabel = 'Elige un artículo';
  let actionDisabled = !selectedItem;
  if (selectedItem) {
    if (!has(selectedItem)) actionLabel = 'Conseguir en la tienda';
    else if (cfg.equipped === selectedItem.id) {
      actionLabel = cfg.slot === 'style' ? 'Puesto ✓' : 'Quitar';
      actionDisabled = cfg.slot === 'style';
    } else actionLabel = 'Equipar';
  }

  const petDirty = species !== currentSpecies || name.trim() !== (mimo.name || '');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
            <Ionicons name="chevron-back" size={26} color={theme.primary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.primary }]} numberOfLines={1}>
            Espacio de {mimo.name || 'MIMO'}
          </Text>
          <TouchableOpacity
            onPress={() => navigation.replace('Store')}
            style={[styles.coins, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            <Text style={{ fontSize: 14 }}>🪙</Text>
            <Text style={[styles.coinsText, { color: theme.text }]}>{mimo.coins ?? 0}</Text>
          </TouchableOpacity>
        </View>

        <PetStage
          petId={previewSpecies}
          mood={mimo.mood_state}
          accessory={previewAcc}
          decor={previewDecor}
          styleKey={previewStyle}
          size={140}
        />

        <View style={styles.levelRow}>
          <Text style={[styles.levelText, { color: theme.primaryDark }]}>Nivel {mimo.level || 1}</Text>
          <View style={[styles.track, { backgroundColor: theme.border }]}>
            <View style={[styles.fill, { width: `${Math.max(6, xpPct)}%`, backgroundColor: theme.primary }]} />
          </View>
          <Text style={[styles.xpText, { color: theme.textMuted }]}>{mimo.xp || 0}/{XP_PER_LEVEL}</Text>
        </View>
        <Text style={[styles.hint, { color: theme.textMuted }]}>
          Al completar hábitos ganas EXP, que te ayuda a evolucionar.
        </Text>

        <View style={styles.tabs}>
          {tabs.map((t) => {
            const on = tab === t.k;
            return (
              <TouchableOpacity
                key={t.k}
                onPress={() => changeTab(t.k)}
                style={[
                  styles.tab,
                  { backgroundColor: on ? theme.primary : 'transparent', borderColor: on ? theme.primary : theme.border },
                ]}
              >
                <Text style={{ color: on ? onPrimary : theme.textMuted, fontWeight: '700', fontSize: 12 }}>{t.l}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {tab === 'pet' ? (
          <View style={{ gap: 12 }}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Elige a tu compañero</Text>
            <PetPicker value={species} onChange={setSpecies} />

            <Text style={[styles.label, { color: theme.textMuted, marginTop: 8 }]}>¿Cómo se llama?</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              maxLength={20}
              placeholder="Mimo"
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
            />

            <TouchableOpacity
              onPress={handleSavePet}
              disabled={busy || !petDirty}
              style={[styles.mainBtn, { backgroundColor: theme.primary, opacity: busy || !petDirty ? 0.5 : 1 }]}
            >
              {busy ? <ActivityIndicator color={onPrimary} /> : (
                <Text style={[styles.mainBtnText, { color: onPrimary }]}>Guardar</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            <View style={styles.grid}>
              {cfg.items.map((it) => {
                const isOwned = has(it);
                const isEquipped = cfg.equipped === it.id;
                const isSel = selected === it.id;
                return (
                  <TouchableOpacity
                    key={it.id}
                    onPress={() => setSelected(isSel ? null : it.id)}
                    style={[
                      styles.item,
                      {
                        backgroundColor: isSel ? theme.selectedBg || theme.card : theme.card,
                        borderColor: isSel ? theme.primary : isEquipped ? success : theme.border,
                        opacity: isOwned ? 1 : 0.55,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 30 }}>{it.emoji}</Text>
                    <Text style={[styles.itemLabel, { color: theme.text }]} numberOfLines={2}>{it.label}</Text>
                    <Text style={[styles.itemStatus, { color: isEquipped ? success : theme.textMuted }]}>
                      {isEquipped ? 'Puesto ✓' : isOwned ? 'En tu closet' : `🔒 🪙 ${it.cost}`}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              onPress={handleEquip}
              disabled={actionDisabled || busy}
              style={[styles.mainBtn, { backgroundColor: theme.primary, opacity: actionDisabled || busy ? 0.5 : 1 }]}
            >
              {busy ? <ActivityIndicator color={onPrimary} /> : (
                <Text style={[styles.mainBtnText, { color: onPrimary }]}>{actionLabel}</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity
          onPress={() => navigation.replace('Store')}
          style={[styles.shopBtn, { borderColor: theme.primary, backgroundColor: theme.card }]}
        >
          <Ionicons name="bag-handle-outline" size={18} color={theme.primary} />
          <Text style={{ color: theme.primary, fontWeight: '700' }}>Ir a la tienda</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 22, gap: 14, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 20, fontWeight: '800' },
  coins: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1,
  },
  coinsText: { fontSize: 14, fontWeight: '800' },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  levelText: { fontSize: 14, fontWeight: '800' },
  track: { flex: 1, height: 10, borderRadius: 10, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 10 },
  xpText: { fontSize: 12, fontWeight: '700' },
  hint: { fontSize: 12, textAlign: 'center' },
  tabs: { flexDirection: 'row', gap: 6, marginTop: 4 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 16, borderWidth: 1.5, alignItems: 'center' },
  label: { fontSize: 13, fontWeight: '600' },
  input: { borderWidth: 1.5, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 12, fontSize: 15 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  item: {
    width: '31%', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4,
    borderRadius: 16, borderWidth: 1.5, gap: 4,
  },
  itemLabel: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  itemStatus: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  mainBtn: { borderRadius: 26, paddingVertical: 14, alignItems: 'center' },
  mainBtnText: { fontSize: 15, fontWeight: '700' },
  shopBtn: {
    flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
    borderRadius: 26, borderWidth: 1.5, paddingVertical: 12, marginTop: 4,
  },
});