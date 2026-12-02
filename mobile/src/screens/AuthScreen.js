import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import MimoAvatar from '../components/MimoAvatar';

export default function AuthScreen({ navigation }) {
  const { theme, resetSessionState, refreshAll } = useApp();
  const [isRegister, setIsRegister] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [privacyVisible, setPrivacyVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  const validateEmail = (val) => {
    const clean = val.trim();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
    setEmailError(clean && !ok ? 'Formato de correo inválido' : '');
    return ok;
  };

  async function handleSubmit() {
    if (loading) return;
    const cleanEmail = email.trim();

    if (!validateEmail(cleanEmail)) {
      Alert.alert('Correo no válido', 'Escribe un correo como prueba@correo.com');
      return;
    }
    if (password.length < 4) {
      Alert.alert('Contraseña corta', 'Usa al menos 4 caracteres.');
      return;
    }

    setLoading(true);
    try {
      const res = isRegister
        ? await api.register(cleanEmail, password)
        : await api.login(cleanEmail, password);

      if (typeof resetSessionState === 'function') {
        await resetSessionState(res.userId);
      }
      if (typeof refreshAll === 'function') {
        await refreshAll(res.userId);
      }
      navigation.replace(res.isFirstLogin ? 'OnboardingMimo' : 'MainTabs');
    } catch (e) {
      Alert.alert(
        'No se pudo conectar / guardar',
        `${e?.message || 'Error desconocido'}\n\nRevisa que el backend esté corriendo en el puerto 3000.`
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGuest() {
    if (loading) return;
    setLoading(true);
    try {
      let guestId = Date.now();
      try {
        const res = await api.guest();
        if (res?.userId) guestId = res.userId;
      } catch (_) {
        // Si el backend no responde, entra en modo invitado local limpio
      }

      if (typeof resetSessionState === 'function') {
        await resetSessionState(guestId);
      }
      navigation.replace('OnboardingMimo');
    } catch (e) {
      Alert.alert('Error en invitado', e?.message || 'No se pudo iniciar modo invitado.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <Text style={[styles.brand, { color: theme.primaryDark }]}>mimo</Text>
      <MimoAvatar size={95} mood="happy" />
      <Text style={[styles.title, { color: theme.text }]}>
        {isRegister ? 'Crea tu espacio seguro' : 'Qué bueno verte'}
      </Text>
      <Text style={[styles.subtitle, { color: theme.textMuted }]}>
        Bienestar a tu ritmo, sin presiones.
      </Text>

      <View style={styles.form}>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.card,
              color: theme.text,
              borderColor: emailError ? '#D9534F' : theme.border,
            },
          ]}
          placeholder="Correo electrónico"
          placeholderTextColor={theme.textMuted}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={(txt) => {
            setEmail(txt);
            if (emailError) validateEmail(txt);
          }}
        />
        {!!emailError && <Text style={styles.errorText}>{emailError}</Text>}

        <View style={[styles.passRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <TextInput
            style={[styles.passInput, { color: theme.text }]}
            placeholder="Contraseña (mín. 4 caracteres)"
            placeholderTextColor={theme.textMuted}
            secureTextEntry={!showPass}
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity onPress={() => setShowPass(!showPass)}>
            <Ionicons
              name={showPass ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={theme.textMuted}
            />
          </TouchableOpacity>
        </View>

        {!isRegister && (
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Recuperación', 'Te enviaremos un enlace de restablecimiento a tu correo.')
            }
          >
            <Text style={[styles.linkRight, { color: theme.primaryDark }]}>
              ¿Olvidaste tu contraseña?
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: theme.accentMint, opacity: loading ? 0.6 : 1 }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={[styles.primaryBtnText, { color: theme.text }]}>
            {loading ? 'Procesando...' : isRegister ? 'Crear cuenta' : 'Iniciar sesión'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.guestBtn, { borderColor: theme.border, backgroundColor: theme.card, opacity: loading ? 0.6 : 1 }]}
          onPress={handleGuest}
          disabled={loading}
        >
          <Text style={[styles.guestBtnText, { color: theme.text }]}>
            Continuar como invitado
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setIsRegister(!isRegister)}>
          <Text style={[styles.switchText, { color: theme.primaryDark }]}>
            {isRegister ? '¿Ya tienes cuenta? Inicia sesión' : '¿Nuevo aquí? Crear cuenta'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setPrivacyVisible(true)}>
          <Text style={[styles.privacyLink, { color: theme.textMuted }]}>
            Aviso de Privacidad y Derechos ARCO
          </Text>
        </TouchableOpacity>
      </View>

      <Modal visible={privacyVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Aviso de Privacidad (ARCO)</Text>
            <Text style={[styles.modalBody, { color: theme.textMuted }]}>
              Tus registros emocionales y hábitos son confidenciales y se almacenan de forma segura. En Configuración puedes descargar o eliminar permanentemente todos tus datos en cualquier momento. MIMOCARE no sustituye atención psicológica profesional.
            </Text>
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.accentMint }]}
              onPress={() => setPrivacyVisible(false)}
            >
              <Text style={{ fontWeight: '700', color: theme.text }}>Entendido</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  brand: { fontSize: 26, fontWeight: '800', marginBottom: 8 },
  title: { fontSize: 24, fontWeight: '800', marginTop: 10 },
  subtitle: { fontSize: 14, marginBottom: 20 },
  form: { width: '100%' },
  input: { borderWidth: 1, borderRadius: 16, padding: 14, fontSize: 15, marginBottom: 10 },
  errorText: { color: '#D9534F', fontSize: 12, marginBottom: 8, marginLeft: 4 },
  passRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  passInput: { flex: 1, paddingVertical: 14, fontSize: 15 },
  linkRight: { textAlign: 'right', fontSize: 13, fontWeight: '600', marginBottom: 14 },
  primaryBtn: { borderRadius: 24, paddingVertical: 15, alignItems: 'center', marginBottom: 10 },
  primaryBtnText: { fontSize: 16, fontWeight: '700' },
  guestBtn: { borderWidth: 1, borderRadius: 24, paddingVertical: 14, alignItems: 'center', marginBottom: 14 },
  guestBtnText: { fontSize: 15, fontWeight: '600' },
  switchText: { textAlign: 'center', fontWeight: '700', fontSize: 14, marginBottom: 12 },
  privacyLink: { textAlign: 'center', fontSize: 12, textDecorationLine: 'underline' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 },
  modalCard: { borderRadius: 24, padding: 22 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 10 },
  modalBody: { fontSize: 14, lineHeight: 20, marginBottom: 18 },
});