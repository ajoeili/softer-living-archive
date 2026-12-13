import { StyleSheet, Text, View } from 'react-native';

export default function SurveyScreen({ route }) {
    const { eventId } = route.params;

return (
        <View style={styles.container}>
            <Text>Survey screen</Text>
            <Text>Event ID: {eventId}</Text>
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