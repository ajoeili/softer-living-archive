import { Button, StyleSheet, View } from 'react-native';

export default function HomeScreen({ navigation }) {
    return (
        <View style={styles.container}>
            <Button title="Scan QR code" onPress={() => navigation.navigate('Scan')} />
            <Button title="Photo archive" onPress={() => navigation.navigate('Archive')} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 24,
        gap: 16,
        justifyContent: 'center',
    },
});