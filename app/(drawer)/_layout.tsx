import Sidebar from "@/components/ui/sidebar";
import { Drawer } from "expo-router/drawer";

export default function DrawerLayout() {
  return (
    <>
      <Drawer
        drawerContent={(props) => <Sidebar {...props} />}
        screenOptions={{
          headerShown: false,
          drawerType: "front",
          overlayColor: "rgba(11,18,16,0.45)",
          drawerStyle: { width: "82%", maxWidth: 360, backgroundColor: "#FFFFFF" },
          swipeEdgeWidth: 24,
        }}
      >
        <Drawer.Screen
          name="index"
          options={{
            drawerLabel: "Home",
            title: "Home",
          }}
        />
        <Drawer.Screen
          name="history"
          options={{
            drawerLabel: "Activity",
            title: "Activity",
          }}
        />
        <Drawer.Screen
          name="history/[id]"
          options={{
            drawerItemStyle: { display: "none" },
          }}
        />
        <Drawer.Screen
          name="history/track"
          options={{
            drawerItemStyle: { display: "none" },
          }}
        />
        <Drawer.Screen
          name="report"
          options={{
            drawerLabel: "Report an Issue",
            title: "Report an Issue",
          }}
        />
        <Drawer.Screen
          name="settings"
          options={{
            drawerLabel: "Settings",
            title: "Settings",
          }}
        />
      </Drawer>
    </>
  );
}
