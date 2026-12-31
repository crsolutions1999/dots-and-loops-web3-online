// The signing library needs secure random numbers, which phones do not provide by default
import { getRandomValues } from "expo-crypto";

if (!globalThis.crypto?.getRandomValues) {
  globalThis.crypto = { ...globalThis.crypto, getRandomValues };
}
