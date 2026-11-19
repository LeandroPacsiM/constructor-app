import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';




const TOKEN_KEY = '@constructor_token';
const SECURE_TOKEN_KEY = 'constructor_token';
const USER_KEY = '@constructor_user';
const REMEMBER_KEY = '@constructor_recordar';
const CART_KEY = '@constructor_cart';

async function readSecureToken() {
  try {
    const current = await SecureStore.getItemAsync(SECURE_TOKEN_KEY);
    if (current) return current;
  } catch {
    return AsyncStorage.getItem(TOKEN_KEY);
  }
  const legacy = await AsyncStorage.getItem(TOKEN_KEY);
  if (legacy) {
    try {
      await SecureStore.setItemAsync(SECURE_TOKEN_KEY, legacy);
    } catch {

    }
    await AsyncStorage.removeItem(TOKEN_KEY);
  }
  return legacy;
}

async function writeSecureToken(token) {
  try {
    await SecureStore.setItemAsync(SECURE_TOKEN_KEY, token);
    await AsyncStorage.removeItem(TOKEN_KEY);
  } catch {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  }
}

async function deleteSecureToken() {
  try {
    await SecureStore.deleteItemAsync(SECURE_TOKEN_KEY);
  } catch {

  }
  await AsyncStorage.removeItem(TOKEN_KEY);
}

export async function saveSession(token, user) {
  await writeSecureToken(token);
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
}

export async function getSession() {
  if (!(await getRemember())) return { token: null, user: null };
  const token = await readSecureToken();
  const raw = await AsyncStorage.getItem(USER_KEY);
  return { token, user: raw ? JSON.parse(raw) : null };
}

export async function setRemember(v) {
  await AsyncStorage.setItem(REMEMBER_KEY, v ? '1' : '0');
}

export async function getRemember() {
  const v = await AsyncStorage.getItem(REMEMBER_KEY);
  return v !== '0';
}

export async function clearSession() {
  await deleteSecureToken();
  await AsyncStorage.removeItem(USER_KEY);
}



export async function saveCart(userId, lines) {
  await AsyncStorage.setItem(CART_KEY, JSON.stringify({ userId, lines }));
}

export async function getCart() {
  const raw = await AsyncStorage.getItem(CART_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.userId == null || !Array.isArray(parsed.lines)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function clearCart() {
  await AsyncStorage.removeItem(CART_KEY);
}
