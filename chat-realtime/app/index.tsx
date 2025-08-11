import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { View, ActivityIndicator, Button, Text } from 'react-native';
import { GiftedChat, IMessage } from 'react-native-gifted-chat';
import { useRouter, useNavigation } from 'expo-router';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';

interface FirestoreMessage {
  text: string;
  createdAt: any;
  user: { _id: string; name?: string };
}

export default function ChatScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<IMessage[]>([]);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth!, (user) => {
      if (!user) {
        router.replace('/login');
      }
      setLoading(false);
    });
    return unsub;
  }, [router]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Button title="Logout" onPress={() => signOut(auth!).catch(() => {})} />
      ),
    });
  }, [navigation]);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const q = query(collection(db!, 'messages'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => {
        const d = doc.data() as FirestoreMessage;
        return {
          _id: doc.id,
          text: d.text,
          createdAt: d.createdAt?.toDate?.() ?? new Date(),
          user: { _id: d.user._id, name: d.user.name },
        } as IMessage;
      });
      setMessages(data);
    });
    return unsubscribe;
  }, []);

  const onSend = useCallback(async (newMessages: IMessage[] = []) => {
    if (!isFirebaseConfigured) return;
    const m = newMessages[0];
    const user = auth!.currentUser;
    if (!user) return;
    await addDoc(collection(db!, 'messages'), {
      text: m.text,
      createdAt: serverTimestamp(),
      user: { _id: user.uid, name: user.displayName ?? 'Anonymous' },
    } as FirestoreMessage);
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!isFirebaseConfigured) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <Text style={{ textAlign: 'center' }}>
          Please configure Firebase in `.env` to use the chat.
        </Text>
      </View>
    );
  }

  const user = auth!.currentUser;

  return (
    <GiftedChat
      messages={messages}
      onSend={(msgs) => onSend(msgs)}
      user={{ _id: user?.uid ?? 'unknown', name: user?.displayName ?? 'Anonymous' }}
    />
  );
}