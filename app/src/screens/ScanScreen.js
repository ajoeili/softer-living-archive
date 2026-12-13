import { Button, StyleSheet, Text, View } from 'react-native';

export default function ScanScreen({ navigation }) {
    return (
        <View style={styles.container}>
            <Text>Scan screen</Text>
            {/* midlertidig knap intil scanner er bygget */}
            <Button
                title="Go to survey"
                onPress={() => navigation.navigate('Survey', { eventId: '123' })}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 24,
        gap: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
});