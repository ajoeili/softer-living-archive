import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import HomeScreen from "../screens/HomeScreen";
import ScanScreen from "../screens/ScanScreen";
import SurveyScreen from "../screens/SurveyScreen";
import ArchiveScreen from "../screens/ArchiveScreen";
import ThanksScreen from "../screens/ThanksScreen";
import AddPhotoScreen from "../screens/AddPhotoScreen";
import StaffLoginScreen from "../screens/StaffLoginScreen";
import StaffHomeScreen from "../screens/StaffHomeScreen";
import CreateEventScreen from "../screens/CreateEventScreen";
import StaffEventScreen from "../screens/StaffEventScreen";
import StaffSignUpScreen from "../screens/StaffSignUpScreen";
import StaffMembersScreen from "../screens/StaffMembersScreen";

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
        <Stack.Screen
          name="StaffLogin"
          component={StaffLoginScreen}
          options={{ title: "Staff login" }}
        />
        <Stack.Screen
          name="StaffHome"
          component={StaffHomeScreen}
          options={{ title: "Staff" }}
        />
        <Stack.Screen
          name="CreateEvent"
          component={CreateEventScreen}
          options={{ title: "New event" }}
        />
        <Stack.Screen
          name="StaffEvent"
          component={StaffEventScreen}
          options={{ title: "Event" }}
        />
        <Stack.Screen
          name="StaffSignUp"
          component={StaffSignUpScreen}
          options={{ title: "Apply for access" }}
        />
        <Stack.Screen
          name="StaffMembers"
          component={StaffMembersScreen}
          options={{ title: "Staff members" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
