import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import PreviousGames from "./src/PreviousGames";
import LocalGame from "./src/LocalGame";
import OnlineGame from "./src/OnlineGame";
import WifiGame from "./src/WifiGame";
import { Button, s } from "./src/ui";

const LEVEL_NAMES = { easy: "Easy", medium: "Medium", hard: "Hard", too_hard: "Too hard" };

export default function App() {
  const [screen, setScreen] = useState(null); // null is the menu
  const [level, setLevel] = useState("medium");
  const [size, setSize] = useState(10);
  const [computerSize, setComputerSize] = useState(10);

  const [saved, setSaved] = useState(null); // an old game being continued

  function resume(entry) {
    setSaved(entry);
    setScreen("resume");
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.screen}>
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          <Text style={s.title}>Dots and Boxes</Text>
          {!screen && (
            <>
              <Text style={s.heading}>Play the computer</Text>
              <View style={[s.row, { flexWrap: "wrap" }]}>
                {Object.entries(LEVEL_NAMES).map(([key, name]) => <Button key={key} title={name} plain={key !== level} onPress={() => setLevel(key)} />)}
              </View>
              <View style={s.row}>
                <Button title="5 x 5 dots" plain={computerSize !== 5} onPress={() => setComputerSize(5)} />
                <Button title="10 x 10 dots" plain={computerSize !== 10} onPress={() => setComputerSize(10)} />
              </View>
              <Button title="Play computer" onPress={() => setScreen("computer")} />

              <Text style={s.heading}>2 players, this phone</Text>
              <View style={s.row}>
                <Button title="5 x 5 dots" plain={size !== 5} onPress={() => setSize(5)} />
                <Button title="10 x 10 dots" plain={size !== 10} onPress={() => setSize(10)} />
              </View>
              <Button title="Play together" onPress={() => setScreen("local")} />

              <Text style={s.heading}>2 players, two phones (internet)</Text>
              <Button title="Play online" onPress={() => setScreen("online")} />

              {!!WifiGame && (
                <>
                  <Text style={s.heading}>2 players, two phones (Wi-Fi)</Text>
                  <Button title="Play over Wi-Fi" onPress={() => setScreen("wifi")} />
                </>
              )}

              <Button title="Previous games" plain onPress={() => setScreen("history")} />
            </>
          )}
          {screen === "history" && <PreviousGames onContinue={resume} />}
          {screen === "resume" && <LocalGame size={saved.size} level={saved.level} saved={saved} />}
          {screen === "computer" && <LocalGame size={computerSize} level={level} />}
          {screen === "local" && <LocalGame size={size} />}
          {screen === "online" && <OnlineGame />}
          {screen === "wifi" && <WifiGame />}
          {screen && <Button title="Menu" plain onPress={() => setScreen(null)} />}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
