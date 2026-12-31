import { useEffect, useState } from "react";
import { Animated, Easing, Pressable, useWindowDimensions, View } from "react-native";
import { s } from "./ui";
import { boxDelay, DRAW_MS, useDrawDelays } from "./useDrawDelays";

// Goes from 0 to 1 once. With no delay (an old line or box) it starts at 1.
function useProgress(delay, duration) {
  const [progress] = useState(() => new Animated.Value(delay === undefined ? 1 : 0));
  useEffect(() => {
    if (delay === undefined) return;
    Animated.timing(progress, { toValue: 1, delay, duration, easing: Easing.linear, useNativeDriver: false }).start();
  }, []);
  return progress;
}

// The coloured stroke that grows along an empty line
function Ink({ down, delay, style }) {
  const progress = useProgress(delay, DRAW_MS);
  const length = progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });
  return <Animated.View style={[s.ink, style, down ? { width: "100%", height: length } : { height: "100%", width: length }]} />;
}

// Yellow highlighter border on a line: blinks 3 times, then stays
function Glow({ delay }) {
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const fade = (toValue) => Animated.timing(opacity, { toValue, duration: 350, useNativeDriver: false });
    const blinks = Animated.sequence([
      Animated.delay(delay),
      fade(1), fade(0), fade(1), fade(0), fade(1),
    ]);
    blinks.start();
    return () => blinks.stop();
  }, []);
  return <Animated.View pointerEvents="none" style={[s.glow, { opacity }]} />;
}

function Mark({ delay, style, children }) {
  const opacity = useProgress(delay, 300);
  return <Animated.Text style={[style, { opacity }]}>{children}</Animated.Text>;
}

// Draws the board. "latest" is the set of lines to highlight.
export default function Board({ size, board, boxes, latest, disabled, onLine }) {
  const delays = useDrawDelays(board);
  const { width, height } = useWindowDimensions();
  const boardSize = Math.min(width - 40, height * 0.75);
  const lineSize = Math.max(10, boardSize * 0.025); // dot size and line thickness
  const markSize = boardSize / (size * 2.2);
  const cells = Array.from({ length: size * 2 - 1 }, (_, i) => i);
  const b = size - 1, horizontal = size * b;

  return (
    <View style={[s.board, { width: boardSize, height: boardSize }]}>
      {cells.map((y) => (
        <View key={y} style={[s.boardRow, y % 2 ? s.tall : { height: lineSize }]}>
          {cells.map((x) => {
            const cell = x % 2 ? s.wide : { width: lineSize };
            if (y % 2 === 0 && x % 2 === 0) return <View key={x} style={[cell, s.dot]} />;
            if (y % 2 && x % 2) {
              const box = ((y - 1) / 2) * b + (x - 1) / 2;
              const owner = boxes[box];
              return (
                <View key={x} style={[cell, s.center]}>
                  {!!owner && <Mark delay={boxDelay(delays, size, box)} style={[s.mark, { fontSize: markSize }, owner === "x" ? s.x : s.o]}>{owner}</Mark>}
                </View>
              );
            }
            const i = y % 2 ? horizontal + ((y - 1) / 2) * size + x / 2 : (y / 2) * b + (x - 1) / 2;
            const mark = board[i];
            return (
              <Pressable key={x} hitSlop={5} disabled={disabled || mark !== ""}
                accessibilityLabel={`Line ${i + 1}: ${mark || "empty"}`}
                style={[cell, s.line]} onPress={() => onLine(i)}>
                {!!mark && <Ink down={y % 2 === 1} delay={delays[i]} style={mark === "x" ? s.lineX : s.lineO} />}
                {latest.has(i) && <Glow delay={(delays[i] ?? 0) + DRAW_MS} />}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
