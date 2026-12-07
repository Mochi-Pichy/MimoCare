import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View, Text, Switch, TouchableOpacity, StyleSheet, ScrollView, Alert, Linking, Share,
  Modal, TextInput, ActivityIndicator, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { updateDoc, doc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';

const AVATAR_OPTIONS = ['🌱', '🌸', '🌙', '☀️', '🐾', '✨', '🍵', '💜'];

const SPECIES_BURSTS = {
  conejito: ['🐰', '🥕', '✨', '🍀'],
  conejo: ['🐰', '🥕', '✨', '🍀'],
  bunny: ['🐰', '🥕', '✨', '🍀'],
  rabbit: ['🐰', '🥕', '✨', '🍀'],
  panda: ['🐼', '🎋', '✨', '🍀'],
  gatito: ['🐱', '🐟', '✨', '🍀'],
  cat: ['🐱', '🐟', '✨', '🍀'],
  perrito: ['🐶', '🦴', '✨', '🍀'],
  dog: ['🐶', '🦴', '✨', '🍀'],
  tortuga: ['🐢', '🍀', '✨', '🌿'],
  turtle: ['🐢', '🍀', '✨', '🌿'],
  original: ['🌱', '✨', '🍀', '🩷'],
};

const ING_SECTION_TITLE = 'Mode ingénieure qui code';

const ING_TRACK = {
  title: 'Brille beau',
  subtitle: 'Brille plus qu’une paillette de strip-teaseuse',
};

export default function SettingsScreen({ navigation }) {
  const {
    theme, userId, mimo, darkMode, setDarkMode,
    remindersEnabled, setRemindersEnabled, resetSessionState,
  } = useApp();
  const [profile, setProfile] = useState({ name: '', email: '', isGuest: false, avatar: '' });
  const [dailySummary, setDailySummary] = useState(true);
  const [busy, setBusy] = useState(false);

  // Estado de "Brille beau" + lluvia temática de emojis al dar play
  const [isPlayingIngTrack, setIsPlayingIngTrack] = useState(false);
  const [burstItems, setBurstItems] = useState([]);
  const burstAnim = useRef(new Animated.Value(0)).current;
  const soundRef = useRef(null);

  // Estado para modal de editar perfil
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Estado para modal de vincular correo en modo invitado
  const [linkModalVisible, setLinkModalVisible] = useState(false);
  const [linkEmail, setLinkEmail] = useState('');
  const [linkPassword, setLinkPassword] = useState('');
  const [linkingAccount, setLinkingAccount] = useState(false);

  const onPrimary = theme.onPrimary || '#fff';

  const loadUserProfile = useCallback(() => {
    const uid = userId || api.getCurrentUserId?.();
    if (!uid) return;
    api.getProfile(uid)
      .then((p) => {
        setProfile((prev) => ({ ...prev, ...p }));
      })
      .catch(() => {});
  }, [userId]);

  useFocusEffect(loadUserProfile);

  useEffect(() => {
    return () => {
      try {
        if (soundRef.current?.unloadAsync) {
          soundRef.current.unloadAsync();
        }
      } catch (_) {}
    };
  }, []);

  function triggerSpeciesBurst() {
    const speciesKey = (mimo?.species || 'original').toLowerCase();
    const icons = SPECIES_BURSTS[speciesKey] || SPECIES_BURSTS.original;
    const stamp = Date.now();
    const items = [
      { id: `${stamp}-a`, emoji: icons[0], left: '12%', top: 6 },
      { id: `${stamp}-b`, emoji: icons[1], left: '34%', top: 14 },
      { id: `${stamp}-c`, emoji: '✨', left: '56%', top: 4 },
      { id: `${stamp}-d`, emoji: '🍀', left: '78%', top: 12 },
    ];
    setBurstItems(items);
    burstAnim.setValue(0);
    Animated.timing(burstAnim, {
      toValue: 1,
      duration: 1100,
      useNativeDriver: true,
    }).start(() => {
      setBurstItems([]);
    });
  }

  async function handleToggleIngTrack() {
    try {
      setIsPlayingIngTrack((prev) => {
        const next = !prev;
        if (next) triggerSpeciesBurst();
        return next;
      });
    } catch (_) {
      setIsPlayingIngTrack(false);
    }
  }

  const burstTranslateY = burstAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [6, -26],
  });
  const burstOpacity = burstAnim.interpolate({
    inputRange: [0, 0.8, 1],
    outputRange: [1, 0.9, 0],
  });

  const displayName = profile.isGuest ? 'Invitado' : profile.name || 'Mi cuenta';
  const initial = (displayName[0] || 'M').toUpperCase();
  const avatarSymbol = profile.avatar || initial;

  function openEditModal() {
    setEditName(profile.name || '');
    setEditAvatar(profile.avatar || '');
    setEditModalVisible(true);
  }

  function openLinkModal() {
    setLinkEmail('');
    setLinkPassword('');
    setLinkModalVisible(true);
  }

  async function handleSaveProfile() {
    const uid = userId || api.getCurrentUserId?.();
    if (!uid) return;
    setSavingProfile(true);
    try {
      const cleanName = editName.trim();
      await updateDoc(doc(db, 'users', uid), {
        name: cleanName,
        avatar: editAvatar || '',
      });
      setProfile((prev) => ({
        ...prev,
        name: cleanName,
        avatar: editAvatar || '',
      }));
      setEditModalVisible(false);
    } catch (e) {
      Alert.alert('No se pudo guardar', e?.message || 'Intenta de nuevo.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleLinkAccount() {
    if (linkingAccount) return;
    setLinkingAccount(true);
    try {
      const res = await api.linkAccount(linkEmail, linkPassword, profile.name);
      setProfile((prev) => ({
        ...prev,
        email: res.email,
        isGuest: false,
      }));
      setLinkModalVisible(false);
      Alert.alert(
        '¡Cuenta vinculada!',
        'Tu correo y contraseña ya están ligados a tu progreso actual.'
      );
    } catch (e) {
      Alert.alert('No se pudo vincular', e?.message || 'Intenta de nuevo.');
    } finally {
      setLinkingAccount(false);
    }
  }

  async function goToAuth() {
    await resetSessionState(null);
    (navigation.getParent() || navigation).reset({ index: 0, routes: [{ name: 'Auth' }] });
  }

  async function performLogout() {
    try { await api.logout(); } catch (_) {}
    await goToAuth();
  }

  function handleLogout() {
    if (profile.isGuest) {
      Alert.alert(
        'Estás en modo invitado',
        'Si cierras sesión sin vincular un correo, perderás el acceso a tu progreso actual.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Vincular correo', onPress: openLinkModal },
          { text: 'Salir de todas formas', style: 'destructive', onPress: performLogout },
        ]
      );
      return;
    }
    performLogout();
  }

  async function handleExport() {
    const uid = userId || api.getCurrentUserId?.();
    try {
      const bundle = await api.exportData(uid);
      await Share.share({ title: 'Mis datos de MIMO', message: JSON.stringify(bundle, null, 2) });
    } catch (e) {
      Alert.alert('No se pudo exportar', e.message);
    }
  }

  function handleDelete() {
    const uid = userId || api.getCurrentUserId?.();
    Alert.alert(
      'Borrar mi cuenta',
      'Se eliminarán de forma permanente tu cuenta, tus hábitos y tus check-ins. ¿Quieres continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar todo',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await api.deleteAccount(uid);
              await goToAuth();
            } catch (e) {
              Alert.alert('No se pudo borrar', e.message);
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  }

  function showPrivacy() {
    Alert.alert(
      'Privacidad y derechos',
      'Tienes derecho a Acceder, Rectificar, Cancelar y Oponerte al uso de tus datos (derechos ARCO).\n\nPuedes descargar tus datos o borrar tu cuenta desde esta pantalla.'
    );
  }

  function showHelp() {
    Alert.alert(
      'Buscar ayuda profesional',
      'MIMO es una herramienta de acompañamiento, no sustituye la atención de un profesional.\n\n• Línea de la Vida: 800 911 2000\n• SAPTEL: 55 5259 8121\n\nSi estás en peligro inmediato, llama al 911.',
      [
        { text: 'Cerrar', style: 'cancel' },
        { text: 'Llamar a la Línea de la Vida', onPress: () => Linking.openURL('tel:8009112000') },
      ]
    );
  }

  const switchProps = { trackColor: { true: theme.primary, false: theme.border } };

  const LinkRow = ({ label, onPress }) => (
    <TouchableOpacity style={styles.linkRow} onPress={onPress}>
      <Text style={[styles.linkText, { color: theme.primary }]}>{label}</Text>
      <Ionicons name="arrow-up-outline" size={16} color={theme.primary} style={{ transform: [{ rotate: '45deg' }] }} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.title, { color: theme.primary }]}>Configuración</Text>

        {/* Cuenta (tocable para editar nombre y foto/avatar) */}
        <TouchableOpacity style={styles.accountRow} onPress={openEditModal} activeOpacity={0.8}>
          <View style={[styles.avatar, { borderColor: theme.primary, backgroundColor: theme.card }]}>
            <Text style={[styles.avatarText, { color: theme.primary }]}>{avatarSymbol}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: theme.text }]}>{displayName}</Text>
            <Text style={[styles.email, { color: theme.textMuted }]}>
              {profile.isGuest ? 'Sin correo (modo invitado)' : profile.email}
            </Text>
          </View>
          <Ionicons name="create-outline" size={20} color={theme.primary} />
        </TouchableOpacity>

        {/* Aviso y botón para vincular correo si es invitado */}
        {profile.isGuest && (
          <View style={[styles.guestBanner, { backgroundColor: theme.card, borderColor: theme.primary }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.guestTitle, { color: theme.text }]}>Guarda tu progreso</Text>
              <Text style={[styles.guestSub, { color: theme.textMuted }]}>
                Vincula un correo y contraseña (mín. 8 caracteres) para no perder tu mascota ni hábitos.
              </Text>
            </View>
            <TouchableOpacity
              onPress={openLinkModal}
              style={[styles.guestBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={{ color: onPrimary, fontWeight: '700', fontSize: 13 }}>Vincular</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Bienestar y resúmenes */}
        <Text style={[styles.section, { color: theme.text }]}>Seguimiento y bienestar</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <TouchableOpacity
            style={styles.linkRow}
            onPress={() => navigation.navigate('Summary')}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <Ionicons name="journal-outline" size={20} color={theme.primary} />
              <Text style={[styles.linkText, { color: theme.text }]}>
                Resúmenes, check-ins y diario
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.primary} />
          </TouchableOpacity>
        </View>

        {/* Notificaciones */}
        <Text style={[styles.section, { color: theme.text }]}>Notificaciones</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.row}>
            <Ionicons name="notifications-outline" size={22} color={theme.primary} />
            <Text style={[styles.rowLabel, { color: theme.text }]}>Notificación por hábito</Text>
            <Switch value={remindersEnabled} onValueChange={setRemindersEnabled} {...switchProps} />
          </View>
          <View style={styles.row}>
            <Ionicons name="document-text-outline" size={22} color={theme.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: theme.text, flex: 0 }]}>Resumen</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>Cada día a las 21:00 hrs</Text>
            </View>
            <Switch value={dailySummary} onValueChange={setDailySummary} {...switchProps} />
          </View>
          <View style={styles.row}>
            <Ionicons name="contrast-outline" size={22} color={theme.primary} />
            <Text style={[styles.rowLabel, { color: theme.text }]}>Modo oscuro</Text>
            <Switch value={darkMode} onValueChange={setDarkMode} {...switchProps} />
          </View>
        </View>

        {/* Mode ingénieure qui code: Brille beau */}
        <Text style={[styles.section, { color: theme.text }]}>{ING_SECTION_TITLE}</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, overflow: 'visible' }]}>
          {burstItems.map((item) => (
            <Animated.Text
              key={item.id}
              style={[
                styles.burstEmoji,
                {
                  left: item.left,
                  top: item.top,
                  opacity: burstOpacity,
                  transform: [{ translateY: burstTranslateY }],
                },
              ]}
            >
              {item.emoji}
            </Animated.Text>
          ))}

          <View style={styles.row}>
            <Ionicons name="sparkles-outline" size={22} color={theme.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: theme.text, flex: 0 }]}>{ING_TRACK.title}</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                {isPlayingIngTrack
                  ? `${ING_TRACK.subtitle} · Reproduciendo`
                  : ING_TRACK.subtitle}
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleToggleIngTrack}
              style={[styles.audioBtn, { backgroundColor: theme.primary }]}
              activeOpacity={0.85}
            >
              <Ionicons
                name={isPlayingIngTrack ? 'pause' : 'play'}
                size={16}
                color={onPrimary}
              />
              <Text style={[styles.audioBtnText, { color: onPrimary }]}>
                {isPlayingIngTrack ? 'Pausar' : 'Play'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Legal */}
        <Text style={[styles.section, { color: theme.text }]}>Legal</Text>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <LinkRow label="Privacidad y derechos" onPress={showPrivacy} />
          <LinkRow label="Descargar mis datos" onPress={handleExport} />
          <LinkRow label="Buscar ayuda profesional" onPress={showHelp} />
        </View>

        <TouchableOpacity
          onPress={handleDelete}
          disabled={busy}
          style={[styles.deleteBtn, { backgroundColor: theme.primary, opacity: busy ? 0.6 : 1 }]}
        >
          <Ionicons name="trash-outline" size={20} color={onPrimary} />
          <Text style={[styles.deleteText, { color: onPrimary }]}>Borrar mi cuenta</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleLogout} style={[styles.logoutBtn, { borderColor: theme.border }]}>
          <Text style={{ color: theme.text, fontWeight: '700' }}>Cerrar sesión</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal para vincular correo y contraseña */}
      <Modal
        visible={linkModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLinkModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Vincular correo</Text>
            <Text style={[styles.guestSub, { color: theme.textMuted, marginBottom: 4 }]}>
              Conserva tu mascota, monedas y hábitos en esta cuenta.
            </Text>

            <Text style={[styles.modalLabel, { color: theme.textMuted }]}>Correo electrónico</Text>
            <TextInput
              value={linkEmail}
              onChangeText={setLinkEmail}
              placeholder="correo@ejemplo.com"
              placeholderTextColor={theme.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[
                styles.modalInput,
                { backgroundColor: theme.bg, color: theme.text, borderColor: theme.border },
              ]}
            />

            <Text style={[styles.modalLabel, { color: theme.textMuted, marginTop: 10 }]}>
              Contraseña (mínimo 8 caracteres)
            </Text>
            <TextInput
              value={linkPassword}
              onChangeText={setLinkPassword}
              placeholder="••••••••"
              placeholderTextColor={theme.textMuted}
              secureTextEntry
              style={[
                styles.modalInput,
                { backgroundColor: theme.bg, color: theme.text, borderColor: theme.border },
              ]}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setLinkModalVisible(false)}
                style={[styles.modalBtn, { borderColor: theme.border, borderWidth: 1.5 }]}
              >
                <Text style={{ color: theme.text, fontWeight: '700' }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleLinkAccount}
                disabled={linkingAccount}
                style={[styles.modalBtn, { backgroundColor: theme.primary, opacity: linkingAccount ? 0.7 : 1 }]}
              >
                {linkingAccount ? (
                  <ActivityIndicator color={onPrimary} />
                ) : (
                  <Text style={{ color: onPrimary, fontWeight: '700' }}>Vincular</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal para editar nombre y foto/avatar */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Editar perfil</Text>

            <Text style={[styles.modalLabel, { color: theme.textMuted }]}>Tu nombre</Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              placeholder="Escribe tu nombre"
              placeholderTextColor={theme.textMuted}
              maxLength={30}
              style={[
                styles.modalInput,
                { backgroundColor: theme.bg, color: theme.text, borderColor: theme.border },
              ]}
            />

            <Text style={[styles.modalLabel, { color: theme.textMuted, marginTop: 12 }]}>
              Ícono o foto de perfil
            </Text>
            <View style={styles.avatarPicker}>
              <TouchableOpacity
                onPress={() => setEditAvatar('')}
                style={[
                  styles.avatarOption,
                  {
                    backgroundColor: theme.bg,
                    borderColor: editAvatar === '' ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={{ color: theme.text, fontWeight: '800', fontSize: 16 }}>{initial}</Text>
              </TouchableOpacity>
              {AVATAR_OPTIONS.map((em) => (
                <TouchableOpacity
                  key={em}
                  onPress={() => setEditAvatar(em)}
                  style={[
                    styles.avatarOption,
                    {
                      backgroundColor: theme.bg,
                      borderColor: editAvatar === em ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 20 }}>{em}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setEditModalVisible(false)}
                style={[styles.modalBtn, { borderColor: theme.border, borderWidth: 1.5 }]}
              >
                <Text style={{ color: theme.text, fontWeight: '700' }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveProfile}
                disabled={savingProfile}
                style={[styles.modalBtn, { backgroundColor: theme.primary, opacity: savingProfile ? 0.7 : 1 }]}
              >
                {savingProfile ? (
                  <ActivityIndicator color={onPrimary} />
                ) : (
                  <Text style={{ color: onPrimary, fontWeight: '700' }}>Guardar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 22, gap: 12, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: '800' },
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 52, height: 52, borderRadius: 26, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: '800' },
  name: { fontSize: 17, fontWeight: '800' },
  email: { fontSize: 13, marginTop: 2 },
  guestBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 18, borderWidth: 1.5, padding: 14,
  },
  guestTitle: { fontSize: 14, fontWeight: '800' },
  guestSub: { fontSize: 12, lineHeight: 16 },
  guestBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 16 },
  section: { fontSize: 15, fontWeight: '700', marginTop: 6 },
  card: { borderRadius: 18, borderWidth: 1.5, padding: 14, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: '600' },
  rowSub: { fontSize: 12 },
  burstEmoji: {
    position: 'absolute',
    fontSize: 22,
    zIndex: 25,
    pointerEvents: 'none',
  },
  audioBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16,
  },
  audioBtnText: { fontSize: 12.5, fontWeight: '700' },
  linkRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  linkText: { fontSize: 15, fontWeight: '700' },
  deleteBtn: {
    flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
    borderRadius: 26, paddingVertical: 14, marginTop: 6,
  },
  deleteText: { fontSize: 15, fontWeight: '700' },
  logoutBtn: { borderWidth: 1.5, borderRadius: 26, paddingVertical: 13, alignItems: 'center' },
  modalBackdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center', padding: 22,
  },
  modalCard: { borderRadius: 22, borderWidth: 1.5, padding: 20, gap: 8 },
  modalTitle: { fontSize: 19, fontWeight: '800', marginBottom: 4 },
  modalLabel: { fontSize: 12.5, fontWeight: '600' },
  modalInput: {
    borderWidth: 1.5, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15,
  },
  avatarPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  avatarOption: {
    width: 44, height: 44, borderRadius: 22, borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  modalBtn: { flex: 1, paddingVertical: 12, borderRadius: 22, alignItems: 'center' },
});