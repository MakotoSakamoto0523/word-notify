/**
 * アプリ全体のデータ（AppState）を持ち、どの画面からでも読み書きできるようにする仕組み。
 *
 *   ・起動時に端末の保存領域（AsyncStorage）から読み込み、変更のたびに保存する
 *   ・表示中の日（viewDay）までの導入日を、自動で確定させる
 *   ・データを変える操作は、すべてこのファイルの actions にまとめる
 *
 * 画面側では useAppStore() で { state, viewDay, actions } を受け取って使う。
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';

import { defaultState, isValidState } from '@/logic/defaultState';
import { dayIndex, ensureIntroductions } from '@/logic/schedule';
import type { AppState, Deck, IntroOrder, Slot, Word } from '@/logic/types';

const STORAGE_KEY = 'word-notify/state/v1';

/** 一意の ID を作る（端末内で重ならなければよい） */
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

type Actions = ReturnType<typeof makeActions>;
type Store = { state: AppState; viewDay: number; today: number; actions: Actions };

const StoreContext = createContext<Store | null>(null);

/** データを変える操作の一覧。update には「今の state を受け取って新しい state を返す関数」を渡す */
function makeActions(update: (fn: (s: AppState) => AppState) => void, today: () => number) {
  const mapDeck = (s: AppState, id: string, fn: (d: Deck) => Deck): AppState => ({
    ...s,
    decks: s.decks.map((d) => (d.id === id ? fn(d) : d)),
  });
  return {
    // 日付の移動（テスト用）
    shiftDay: (delta: number) => update((s) => ({ ...s, dayOffset: s.dayOffset + delta })),
    resetDay: () => update((s) => ({ ...s, dayOffset: 0 })),

    // 通知設定
    setNotiEnabled: (on: boolean) => update((s) => ({ ...s, notiEnabled: on })),
    setNewPerDay: (n: number) => update((s) => ({ ...s, newPerDay: Math.min(30, Math.max(1, Math.floor(n) || 1)) })),
    setIntroOrder: (order: IntroOrder) => update((s) => ({ ...s, introOrder: order })),
    setIntervals: (intervals: number[]) => update((s) => ({ ...s, intervals })),
    addSlot: () => update((s) => ({ ...s, slots: [...s.slots, { time: '18:00', on: true }] })),
    updateSlot: (index: number, patch: Partial<Slot>) =>
      update((s) => ({ ...s, slots: s.slots.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)) })),
    removeSlot: (index: number) => update((s) => ({ ...s, slots: s.slots.filter((_, i) => i !== index) })),

    // 単語帳
    addDeck: (name: string, words: Word[], startDay: number) =>
      update((s) => ({
        ...s,
        decks: [...s.decks, { id: newId(), name, enabled: true, startDay, introducedThrough: startDay - 1, words }],
      })),
    toggleDeck: (id: string, enabled: boolean) => update((s) => mapDeck(s, id, (d) => ({ ...d, enabled }))),
    removeDeck: (id: string) => update((s) => ({ ...s, decks: s.decks.filter((d) => d.id !== id) })),

    // 単語
    addWord: (deckId: string, en: string, ja: string) =>
      update((s) =>
        mapDeck(s, deckId, (d) => {
          const order = d.words.reduce((m, w) => Math.max(m, w.order), -1) + 1;
          return { ...d, words: [...d.words, { id: newId(), en, ja, order, seed: Math.random(), introducedOn: null }] };
        }),
      ),
    removeWord: (deckId: string, wordId: string) =>
      update((s) => mapDeck(s, deckId, (d) => ({ ...d, words: d.words.filter((w) => w.id !== wordId) }))),

    // その他
    finishOnboarding: () => update((s) => ({ ...s, onboarded: true })),
    resetAll: () => update(() => ({ ...defaultState(today()), onboarded: true })),
    newId,
  };
}

/** 表示中の日（今日 ＋ ずらした日数）までの導入日を確定させた state を返す。確定済みなら同じ state が返る */
const withIntroductions = (s: AppState, today: number) => ensureIntroductions(s, today + s.dayOffset);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [rawState, setState] = useState<AppState | null>(null);
  const [today, setToday] = useState(dayIndex);
  // update の中から最新の「今日」を読むための入れ物（update を作り直さずに済む）。today と同時に更新する
  const todayRef = useRef(today);

  // 起動時に保存データを読み込む。ない・壊れている場合は初期データで始める
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        setState(isValidState(parsed) ? parsed : defaultState(dayIndex()));
      } catch (e) {
        console.warn('保存データを読み込めなかったため初期化します', e);
        setState(defaultState(dayIndex()));
      }
    })();
  }, []);

  // アプリが前面に戻ったときに「今日」を取り直す（日付をまたいで開きっぱなしの場合に備える）
  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      todayRef.current = dayIndex();
      setToday(todayRef.current);
    });
    return () => sub.remove();
  }, []);

  // 画面に渡す state は、常に「表示中の日までの導入日が確定した」もの。
  // 読み込み直後や日付が変わったときも、ここで計算されるので effect で直す必要がない
  const state = useMemo(() => (rawState ? withIntroductions(rawState, today) : null), [rawState, today]);
  const viewDay = today + (state?.dayOffset ?? 0);

  // 変更のたびに端末へ保存する（React の外にある保存領域へ書き出すだけなので effect でよい）
  useEffect(() => {
    if (state) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch((e) => console.warn('保存に失敗しました', e));
  }, [state]);

  // 更新の前後で導入日を確定させる。前: 確定した状態に対して操作する / 後: 日付をずらした場合などに新しい日の分を確定する
  const update = useCallback(
    (fn: (s: AppState) => AppState) =>
      setState((s) => (s ? withIntroductions(fn(withIntroductions(s, todayRef.current)), todayRef.current) : s)),
    [],
  );
  const actions = useMemo(() => makeActions(update, dayIndex), [update]);

  // 読み込みが終わるまでは何も描かない（一瞬なので画面には出ない）
  if (!state) return null;
  return <StoreContext.Provider value={{ state, viewDay, today, actions }}>{children}</StoreContext.Provider>;
}

/** 画面からストアを使うためのフック */
export function useAppStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useAppStore は AppStoreProvider の内側で使ってください');
  return store;
}
