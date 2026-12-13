import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { supabase } from './src/lib/supabase';

export default function App() {
    const [session, setSession] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
    async function startSession() {
    // 1. Er brugeren allerede logget ind?
    const { data } = await supabase.auth.getSession();
    if (data.session) {
        setSession(data.session);
        return;
    }

    // 2. Hvis ikke: log ind anonymt
    const { data: signInData, error: signInError } =
        await supabase.auth.signInAnonymously();

    if (signInError) {
        setError(signInError.message);
        return;
    }

    setSession(signInData.session);
    }

    startSession();
    }, []);

    if (error) {
        return (
            <View style={styles.container}>
                <Text>Something went wrong: {error}</Text>
            </View>
        );
    }

    if (!session) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text>Signed in as: {session.user.id}</Text>
            <StatusBar style="auto" />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
