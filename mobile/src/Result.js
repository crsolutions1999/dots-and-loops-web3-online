// A big emoji shown when a game ends: 😞 for a loss, 🎉 and falling confetti for a win.
// result is "win", "lose" or null (nothing is shown).
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

const HEIGHT = 170;
const CONFETTI = ["🎉", "🎊", "✨", "🎈"];

function Confetti() {
  const [pieces] = useState(() => Array.from({ length: 16 }, (_, i) => ({
    emoji: CONFETTI[i % CONFETTI.length],
    left: `${(i * 100) / 16 + Math.random() * 4}%`,
    delay: Math.random() * 800,
    size: 20 + Math.random() * 14,
    y: new Animated.Value(-40),
  })));

  useEffect(() => {
    pieces.forEach((p) => Animated.timing(p.y, {
      toValue: HEIGHT, duration: 2200, delay: p.delay, easing: Easing.in(Easing.quad), useNativeDriver: true,
    }).start());
  }, []);

  return pieces.map((p, i) => (
    <Animated.Text key={i} style={[styles.piece, { left: p.left, fontSize: p.size, transform: [{ translateY: p.y }] }]}>
      {p.emoji}
    </Animated.Text>
  ));
}

export default function Result({ result }) {
  const scale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!result) return;
    scale.setValue(0);
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 60, useNativeDriver: true }).start();
  }, [result]);

  if (!result) return null;

  return (
    <View style={styles.box}>
      {result === "win" && <Confetti />}
      <Animated.Text style={[styles.emoji, { transform: [{ scale }] }]}>
        {result === "win" ? "🎉" : "😞"}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { height: HEIGHT, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  emoji: { fontSize: 110 },
  piece: { position: "absolute", top: 0 },
});
