// All screens in the app and how they are connected.
// One stack navigator: new screens are pushed on top, and the back button returns to the previous one.

import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

// Participant screens
import HomeScreen from "../screens/HomeScreen";
import ScanScreen from "../screens/ScanScreen";
import SurveyScreen from "../screens/SurveyScreen";
import ThanksScreen from "../screens/ThanksScreen";
import AddPhotoScreen from "../screens/AddPhotoScreen";
import ArchiveScreen from "../screens/ArchiveScreen";

// Staff screens
import StaffLoginScreen from "../screens/StaffLoginScreen";
import StaffSignUpScreen from "../screens/StaffSignUpScreen";
import StaffHomeScreen from "../screens/StaffHomeScreen";
import CreateEventScreen from "../screens/CreateEventScreen";
import StaffEventScreen from "../screens/StaffEventScreen";
import StaffMembersScreen from "../screens/StaffMembersScreen";

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        {/* Participants: scan → survey → thanks → photo → archive */}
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
        {/* The title is set to the event's name inside the screen */}
        <Stack.Screen name="Survey" component={SurveyScreen} />
        <Stack.Screen
          name="Thanks"
          component={ThanksScreen}
          // No back button, so you can't go back to a survey you've already sent
          options={{ title: "Thank you", headerBackVisible: false }}
        />
        <Stack.Screen
          name="AddPhoto"
          component={AddPhotoScreen}
          options={{ title: "Add a photo" }}
        />
        <Stack.Screen
          name="Archive"
          component={ArchiveScreen}
          options={{ title: "Photo archive" }}
        />

        {/* Staff: log in → events → QR code and results */}
        <Stack.Screen
          name="StaffLogin"
          component={StaffLoginScreen}
          options={{ title: "Staff login" }}
        />
        <Stack.Screen
          name="StaffSignUp"
          component={StaffSignUpScreen}
          options={{ title: "Apply for access" }}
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
          name="StaffMembers"
          component={StaffMembersScreen}
          options={{ title: "Staff members" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
