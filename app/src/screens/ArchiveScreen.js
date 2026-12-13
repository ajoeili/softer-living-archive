import { StyleSheet, Text, View } from 'react-native';

export default function ArchiveScreen() {
    return (
        <View style={styles.container}>
            <Text>Archive screen</Text>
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