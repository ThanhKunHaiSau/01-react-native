import { useState } from 'react';
import { View, TextInput, Button, StyleSheet, Text, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import { signInAnonymously, updateProfile } from 'firebase/auth';

export default function LoginScreen() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isFirebaseConfigured) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Setup required</Text>
        <Text style={{ textAlign: 'center' }}>
          Please fill your Firebase keys in the `.env` file or set Expo public env
          vars, then restart the dev server.
        </Text>
      </View>
    );
  }

  const handleLogin = async () => {
    try {
      setLoading(true);
      const cred = await signInAnonymously(auth!);
      if (displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      }
      router.replace('/');
    } catch (e: any) {
      Alert.alert('Login error', e?.message ?? 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome</Text>
      <TextInput
        placeholder="Display name (optional)"
        style={styles.input}
        value={displayName}
        onChangeText={setDisplayName}
        autoCapitalize="words"
      />
      <Button title={loading ? 'Signing in...' : 'Continue'} onPress={handleLogin} disabled={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, justifyContent: 'center', gap: 12 },
  title: { fontSize: 24, fontWeight: '600', marginBottom: 12, textAlign: 'center' },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
});