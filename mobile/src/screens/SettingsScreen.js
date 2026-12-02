import React, { useState } from 'react';
import {
  View,
  Text,
  Switch,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import MimoAvatar from '../components/MimoAvatar';

export default function SettingsScreen({ navigation }) {
  const {
    theme,
    userId,
    mimo,
    setMimo,
    darkMode,
    setDarkMode,
    remindersEnabled,
    setRemindersEnabled,
    soundEnabled,
    setSoundEnabled,
  } = useApp();

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(mimo.name || 'MIMO');

  async function saveMimoName() {
    const clean = nameDraft.trim() || 'MIMO';
    setMimo((prev) => ({ ...prev, name: clean }));
    setEditingName(false);
    try {
      const updated = await api.updateMimo(userId, { name: clean });
      setMimo(updated);
    } catch (_) {}
  }

  async function handleExportArco() {
    try {
      const bundle = await api.exportData(userId);
      Alert.alert(
        'Exportación ARCO lista',
        `Usuario: ${bundle.user?.id ?? userId}\nHábitos registrados: ${bundle.habits?.length ?? 0}\nCheck-ins: ${bundle.checkins?.length ?? 0}`
      );
    } catch (_) {
      Alert.alert(
        'Exportación local',
        `Tus datos actuales de ${mimo.name} (Nivel ${mimo.level}, ${mimo.coins} monedas) están listos para respaldo.`
      );
    }
  }

  function handleDeleteArco() {
    Alert.alert(
      'Eliminar cuenta y datos (ARCO)',
      'Esta acción eliminará permanentemente tu cuenta, hábitos y check-ins. ¿Deseas continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar todo',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteAccount(userId);
            } catch (_) {}
            navigation.reset({ index: 0, routes: [{ name: 'Auth' }] });
          },
        },
      ]
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.kicker, { color: theme.primaryDark }]}>TU ESPACIO PERSONAL</Text>
        <Text style={[styles.title, { color: theme.text }]}>Configuración</Text>

        {/* Tarjeta editable de MIMO */}
        <View style={[styles.card, { backgroundColor: theme.cardMint }]}>
          <MimoAvatar species={mimo.species} mood={mimo.mood_state} accessory={mimo.equipped_accessory} size={64} />
          <View style={{ flex: 1 }}>
            {editingName ? (
              <View style={styles.editRow}>
                <TextInput
                  style={[styles.nameInput, { backgroundColor: theme.card, color: theme.text }]}
                  value={nameDraft}
                  onChangeText={setNameDraft}
                />
                <TouchableOpacity onPress={saveMimoName}>
                  <Text style={{ fontWeight: '800', color: theme.primaryDark }}>Guardar</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.editRow}>
                <Text style={[styles.mimoTitle, { color: theme.text }]}>{mimo.name}</Text>
                <TouchableOpacity onPress={() => { setNameDraft(mimo.name); setEditingName(true); }}>
                  <Ionicons name="pencil-outline" size={18} color={theme.primaryDark} />
                </TouchableOpacity>
              </View>
            )}
            <Text style={[styles.mimoSub, { color: theme.primaryDark }]}>
              Nivel {mimo.level || 1} · {mimo.species === 'dog' ? 'Perrito' : 'Criatura original'}
            </Text>
          </View>
        </View>

        {/* Preferencias */}
        <View style={[styles.groupCard, { backgroundColor: theme.card }]}>
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { color: theme.text }]}>Recordatorios amables</Text>
            <Switch value={remindersEnabled} onValueChange={setRemindersEnabled} />
          </View>
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { color: theme.text }]}>Sonidos de bienestar</Text>
            <Switch value={soundEnabled} onValueChange={setSoundEnabled} />
          </View>
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { color: theme.text }]}>Modo oscuro</Text>
            <Switch value={darkMode} onValueChange={setDarkMode} />
          </View>
        </View>

        {/* Privacidad y derechos ARCO */}
        <View style={[styles.groupCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.groupTitle, { color: theme.text }]}>Privacidad y datos (ARCO)</Text>
          <TouchableOpacity style={styles.linkRow} onPress={handleExportArco}>
            <Text style={[styles.linkText, { color: theme.primaryDark }]}>Descargar mis datos (Acceso / Portabilidad)</Text>
            <Ionicons name="download-outline" size={18} color={theme.primaryDark} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.linkRow} onPress={handleDeleteArco}>
            <Text style={[styles.linkText, { color: '#C94A4A' }]}>Eliminar cuenta y datos permanentemente</Text>
            <Ionicons name="trash-outline" size={18} color="#C94A4A" />
          </TouchableOpacity>
        </View>

        {/* Ayuda y líneas de apoyo */}
        <TouchableOpacity
          style={[styles.groupCard, { backgroundColor: theme.card }]}
          onPress={() =>
            Alert.alert(
              'Ayuda y líneas de apoyo',
              'MIMOCARE es una herramienta de acompañamiento diario.\n\nSi necesitas hablar con alguien:\n• Línea de la Vida: 800 911 2000\n• SAPTEL: 55 5259 8121'
            )
          }
        >
          <Text style={[styles.groupTitle, { color: theme.text }]}>Ayuda y recursos</Text>
          <Text style={[styles.helpSub, { color: theme.textMuted }]}>Información de apoyo y preguntas frecuentes</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.logoutBtn, { borderColor: theme.border }]}
          onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Auth' }] })}
        >
          <Text style={[styles.logoutText, { color: theme.text }]}>Cerrar sesión</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 22, gap: 14 },
  kicker: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  title: { fontSize: 28, fontWeight: '800' },
  card: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 22, gap: 14 },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nameInput: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, fontSize: 16, fontWeight: '700', minWidth: 110 },
  mimoTitle: { fontSize: 18, fontWeight: '800' },
  mimoSub: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  groupCard: { borderRadius: 22, padding: 16, gap: 14 },
  groupTitle: { fontSize: 16, fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowLabel: { fontSize: 15, fontWeight: '600' },
  linkRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  linkText: { fontSize: 14, fontWeight: '700', flex: 1 },
  helpSub: { fontSize: 13 },
  logoutBtn: { borderWidth: 1, borderRadius: 22, paddingVertical: 14, alignItems: 'center', marginBottom: 16 },
  logoutText: { fontWeight: '700', fontSize: 14 },
});