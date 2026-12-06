import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, Alert, ActivityIndicator, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api, saveCache } from '../services/api';
import PetStage from '../components/PetStage';
import { getPet } from '../utils/pets';
import { ACCESSORIES, DECORATIONS, STYLES } from '../utils/catalog';

export default function StoreScreen({ navigation, route }) {
  const { theme, userId, mimo, setMimo, refreshAll } = useApp();
  const initialTab = route?.params?.initialTab || 'acc';
  const [tab, setTab] = useState(initialTab);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (route?.params?.initialTab) {
      setTab(route.params.initialTab);
      setSelected(null);
    }
  }, [route?.params?.initialTab]);

  const uid = userId || api.getCurrentUserId?.();
  const onPrimary = theme.onPrimary || '#fff';
  const success = theme.success || theme.primary;
  const species = getPet(mimo?.species).id;
  const owned = mimo?.owned ?? [];
  const coins = mimo?.coins ?? 0;
  const has = (it) => it.cost === 0 || owned.includes(it.id);

  const CFG = {
    acc:   { slot: 'accessory', items: ACCESSORIES },
    decor: { slot: 'decor',     items: DECORATIONS },
    style: { slot: 'style',     items: STYLES.filter((s) => s.cost > 0) },
  };
  const cfg = CFG[tab] || CFG.acc;
  const selectedItem = cfg.items.find((i) => i.id === selected) || null;

  // Siempre disponible para todas las especies
  const tabs = [
    { k: 'acc', l: 'Accesorios' },
    { k: 'decor', l: 'Decoración' },
    { k: 'style', l: 'Color' },
  ];

  const previewAcc = tab === 'acc' && selected ? selected : mimo?.equipped_accessory;
  const previewDecor = tab === 'decor' && selected ? selected : mimo?.equipped_decor;
  const previewStyle = tab === 'style' && selected ? selected : mimo?.style_key || 'classic';

  function changeTab(k) {
    setTab(k);
    setSelected(null);
  }

  const isOwned = selectedItem ? has(selectedItem) : false;
  const notEnough = selectedItem ? coins < selectedItem.cost : false;
  const actionDisabled = !selectedItem || isOwned || notEnough || busy;
  const actionLabel = !selectedItem
    ? 'Elige un artículo'
    : isOwned
      ? 'Ya lo tienes ✓'
      : `Comprar · 🪙 ${selectedItem.cost}`;

  async function handleBuy() {
    if (actionDisabled) return;
    if (!uid) {
      Alert.alert('Sesión no encontrada', 'Vuelve a iniciar sesión para comprar.');
      return;
    }
    setBusy(true);
    try {
      await api.buyItem(uid, selectedItem.id, selectedItem.cost);
      const updated = await api.equipItem(uid, cfg.slot, selectedItem.id);
      setMimo((prev) => {
        const nextStyle = cfg.slot === 'style' ? selectedItem.id : (updated?.style_key ?? prev?.style_key);
        const merged = {
          ...prev,
          ...updated,
          style_key: nextStyle,
        };
        saveCache({ mimo: merged });
        return merged;
      });
      await refreshAll?.(uid);
      setSelected(null);
      Alert.alert(
        '¡Listo!',
        `${selectedItem.label} ya es tuyo y ${mimo?.name || 'MIMO'} lo lleva puesto. Puedes cambiarlo en el Closet.`
      );
    } catch (e) {
      Alert.alert('No se pudo comprar', e?.message || 'Intenta de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
            <Ionicons name="chevron-back" size={26} color={theme.primary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.primary }]}>Tienda</Text>
          <View style={[styles.coins, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={{ fontSize: 14 }}>🪙</Text>
            <Text style={[styles.coinsText, { color: theme.text }]}>{coins}</Text>
          </View>
        </View>

        <PetStage
          petId={species}
          mood={mimo?.mood_state}
          accessory={previewAcc}
          decor={previewDecor}
          styleKey={previewStyle}
          size={130}
        />
        <Text style={[styles.hint, { color: theme.textMuted }]}>
          Toca un artículo para probárselo a {mimo?.name || 'MIMO'} antes de comprarlo.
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
                <Text style={{ color: on ? onPrimary : theme.textMuted, fontWeight: '700', fontSize: 13 }}>{t.l}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.grid}>
          {cfg.items.map((it) => {
            const own = has(it);
            const isSel = selected === it.id;
            return (
              <TouchableOpacity
                key={it.id}
                onPress={() => setSelected(isSel ? null : it.id)}
                style={[
                  styles.item,
                  {
                    backgroundColor: isSel ? theme.selectedBg || theme.card : theme.card,
                    borderColor: isSel ? theme.primary : own ? success : theme.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 30 }}>{it.emoji}</Text>
                <Text style={[styles.itemLabel, { color: theme.text }]} numberOfLines={2}>{it.label}</Text>
                <Text style={[styles.itemStatus, { color: own ? success : theme.textMuted }]}>
                  {own ? 'Tuyo ✓' : `🪙 ${it.cost}`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          onPress={handleBuy}
          disabled={actionDisabled}
          style={[styles.mainBtn, { backgroundColor: theme.primary, opacity: actionDisabled ? 0.5 : 1 }]}
        >
          {busy ? <ActivityIndicator color={onPrimary} /> : (
            <Text style={[styles.mainBtnText, { color: onPrimary }]}>{actionLabel}</Text>
          )}
        </TouchableOpacity>
        {selectedItem && !isOwned && notEnough && (
          <Text style={[styles.hint, { color: theme.textMuted }]}>
            Te faltan {selectedItem.cost - coins} monedas. Completa hábitos para ganar más.
          </Text>
        )}

        <TouchableOpacity
          onPress={() => navigation.replace('Closet')}
          style={[styles.shopBtn, { borderColor: theme.primary, backgroundColor: theme.card }]}
        >
          <Ionicons name="shirt-outline" size={18} color={theme.primary} />
          <Text style={{ color: theme.primary, fontWeight: '700' }}>Ir al Closet</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 22, gap: 14, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 22, fontWeight: '800' },
  coins: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1,
  },
  coinsText: { fontSize: 14, fontWeight: '800' },
  hint: { fontSize: 12, textAlign: 'center' },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 16, borderWidth: 1.5, alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  item: {
    width: '31%', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4,
    borderRadius: 16, borderWidth: 1.5, gap: 4,
  },
  itemLabel: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  itemStatus: { fontSize: 12, fontWeight: '600' },
  mainBtn: { borderRadius: 26, paddingVertical: 14, alignItems: 'center' },
  mainBtnText: { fontSize: 15, fontWeight: '700' },
  shopBtn: {
    flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
    borderRadius: 26, borderWidth: 1.5, paddingVertical: 12, marginTop: 4,
  },
});