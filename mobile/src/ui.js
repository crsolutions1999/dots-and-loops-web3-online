import { Pressable, StyleSheet, Text } from "react-native";

export function Button({ title, onPress, plain }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[s.button, plain && s.plain]}>
      <Text style={[s.buttonText, plain && s.plainText]}>{title}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fbfdff" },
  content: { padding: 20, gap: 12 },
  title: { fontSize: 30, fontWeight: "700", color: "#1d2a4d" },
  heading: { fontSize: 20, fontWeight: "600", color: "#1d2a4d" },
  text: { fontSize: 16, color: "#1d2a4d" },
  error: { fontSize: 16, color: "#c93636" },
  bold: { fontWeight: "700" },
  grow: { flex: 1 },
  input: { borderWidth: 2, borderColor: "#1d2a4d", borderRadius: 4, padding: 10, fontSize: 16, color: "#1d2a4d", backgroundColor: "#fff" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  button: { backgroundColor: "#1d2a4d", borderWidth: 2, borderColor: "#1d2a4d", borderRadius: 4, paddingVertical: 10, paddingHorizontal: 16, alignItems: "center" },
  buttonText: { color: "#fff", fontSize: 16 },
  plain: { backgroundColor: "#fbfdff" },
  plainText: { color: "#1d2a4d" },
  board: { alignSelf: "center" },
  boardRow: { flexDirection: "row" },
  tall: { flex: 1 },
  wide: { flex: 1 },
  dot: { backgroundColor: "#1d2a4d", borderRadius: 100 },
  center: { alignItems: "center", justifyContent: "center" },
  line: { backgroundColor: "#dbe3f3", borderRadius: 3 },
  ink: { position: "absolute", top: 0, left: 0, borderRadius: 3 },
  glow: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, borderRadius: 3, borderWidth: 3, borderColor: "#ffd83d" },
  lineX: { backgroundColor: "#c9342b" }, lineO: { backgroundColor: "#2453c9" },
  mark: { fontWeight: "700" },
  x: { color: "#c93636" },
  o: { color: "#2453c9" },
  item: { flexDirection: "row", justifyContent: "space-between", padding: 12, borderWidth: 2, borderColor: "#1d2a4d", borderRadius: 4 },
  on: { borderColor: "#2453c9" },
});
