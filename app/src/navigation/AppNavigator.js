import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import HomeScreen from "../screens/HomeScreen";
import ScanScreen from "../screens/ScanScreen";
import SurveyScreen from "../screens/SurveyScreen";
import ArchiveScreen from "../screens/ArchiveScreen";
import ThanksScreen from "../screens/ThanksScreen";
import AddPhotoScreen from "../screens/AddPhotoScreen";

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ title: "My events" }}
        />
        <Stack.Screen
          name="Scan"
          component={ScanScreen}
          options={{ title: "Scan QR code" }}
        />
        <Stack.Screen name="Survey" component={SurveyScreen} />
        <Stack.Screen
          name="Archive"
          component={ArchiveScreen}
          options={{ title: "Photo archive" }}
        />
        <Stack.Screen
          name="Thanks"
          component={ThanksScreen}
          options={{ title: "Thank you", headerBackVisible: false }}
        />
        <Stack.Screen
          name="AddPhoto"
          component={AddPhotoScreen}
          options={{ title: "Add a photo" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
