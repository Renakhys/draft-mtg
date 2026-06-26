@AGENTS.md

# Draft MTG — Applicazione React Native / Expo

Gestisce un draft di Magic: The Gathering (sessioni di pick di carte, statistiche per giocatore, ecc).

## Stack tecnologico

- **Expo** ~56.0.12 — leggere SEMPRE la documentazione versionata su https://docs.expo.dev/versions/v56.0.0/
- **React** 19.2.3 / **React Native** 0.85.3
- **Expo Router** ~56.2.11 — routing file-based dentro `src/app/`
- **TypeScript** ~6.0.3
- **react-native-reanimated** 4.3.1 per animazioni
- **react-native-gesture-handler** ~2.31.1 per gesture
- **@expo/ui** ~56.0.18 — componenti UI nativi di Expo
- **expo-glass-effect** ~56.0.4 — effetti vetro per UI

## Struttura del progetto

```
src/
  app/
    _layout.tsx      # layout radice (Stack ora, da convertire in Tabs)
    index.tsx        # schermata principale (placeholder)
  components/        # da creare — un file per componente
  constants/         # da creare — file tema (colori, font, ecc.)
  hooks/             # da creare — hook custom
assets/
  images/            # icone e splash screen
```

## Architettura target

Navigazione a tab native (Expo Router `<Tabs>`), con almeno:
- `(tabs)/draft.tsx` — draft attuale / creazione nuovo draft
- `(tabs)/stats.tsx` — statistiche per giocatore (win rate, preferenze mazzo)

Ogni schermata aggiuntiva va aggiunta come file in `src/app/(tabs)/`.

## Convenzioni obbligatorie

- **Un componente per file** in `src/components/`
- **Tema centralizzato** in `src/constants/theme.ts` (colori, font, spaziature) — ogni componente deve usare solo valori da lì
- **Nessun stile hardcoded** nei componenti: riferirsi sempre al tema
- `userInterfaceStyle: "automatic"` — supportare dark mode e light mode
- `typedRoutes: true` — usare i tipi generati da Expo Router per i link
- `reactCompiler: true` — NON aggiungere `useMemo`/`useCallback` manualmente dove non servono

## Comandi

```bash
npm start          # avvia dev server (Expo Go / dev build)
npm run android    # apre su emulatore/device Android
npm run ios        # apre su simulatore/device iOS
npm run web        # apre nel browser
npm run lint       # lint con expo lint
```

## Configurazione app

- **Orientamento**: portrait only
- **Schema URL**: `draftmtg://`
- **Splash**: sfondo `#208AEF`