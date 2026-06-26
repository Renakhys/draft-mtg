# Life Tracker — Piano di Sviluppo

Riferimento feature: `tracker_punti_vita.md`

---

## Note architetturali preliminari

### Navigazione — perché il tracker va fuori da `(tabs)/`

Il tracker deve nascondere la tab bar. Il modo più pulito in Expo Router è piazzare il file a **`src/app/tracker.tsx`** (livello radice, fuori dal gruppo `(tabs)/`). Essendo uno Stack screen del root layout, non ha mai la tab bar. Si raggiunge con `router.push('/tracker')` da qualunque punto dell'app.

Per il **pulsante nel tab bar** si usa un `tabBarButton` custom nell'`_layout.tsx` delle tabs: alla pressione fa `router.push('/tracker')` invece di navigare a uno schermo interno al gruppo — l'icona appare nella tab bar ma la schermata è a livello radice.

### MatchCard — il badge VS

Il badge VS in `MatchCard.tsx` è attualmente `pointerEvents="none"` (solo decorativo). Diventerà un `Pressable` tappabile. Serve una nuova prop `onTrackerPress?: () => void` che il parent passa al componente.

### Scryfall — riuso di `ScryfallSearch.tsx`

Il componente esiste già ed espone `onSelect: (url: string) => void`. Viene riusato direttamente nel `PanelBackgroundPicker` per la selezione dell'immagine di sfondo senza modifiche.

### Sfondi assegnati automaticamente da MatchCard

Quando il tracker viene lanciato da MatchCard, i dati di sfondo vengono passati come params (URL e colori già risolti dal chiamante — nessuna query DB dal tracker). La logica di assegnazione per ogni giocatore è:

1. **Ha avatar URL** → sfondo di tipo `scryfall` con quell'URI
2. **Nessun avatar, ha colori mazzo** → gradiente derivato dai colori mana presenti; tabella di mapping:
   - `is_white` → `#F8F8E8`
   - `is_blue` → `#4A90D9`
   - `is_black` → `#2C2C2C`
   - `is_red` → `#C0392B`
   - `is_green` → `#27AE60`
   - Con un solo colore → sfondo solido; con più colori → gradiente tra i primi due
3. **Nessun dato** → gradiente dalla palette predefinita dello store (indice 0 → viola/blu, indice 1 → rosso/arancio)

---

## File da creare / modificare

```
src/
  app/
    tracker.tsx                    # NUOVO — schermata root del tracker (no tab bar)
    (tabs)/_layout.tsx             # MODIFICA — aggiungere tab button custom per tracker
  components/
    LifePanel.tsx                  # NUOVO — pannello giocatore (vita + sfondo + overlay)
    LifeCounter.tsx                # NUOVO — tap zone +/− con Pressable a larghezza piena
    DeltaOverlay.tsx               # NUOVO — animazione delta "+X / −X" con Reanimated
    SecondaryCounters.tsx          # NUOVO — veleno, energia, segni d'esperienza
    CommanderDamageSheet.tsx       # NUOVO — danni commander per avversario
    PanelBackgroundPicker.tsx      # NUOVO — sheet per scegliere sfondo pannello
    LifeTrackerToolbar.tsx         # NUOVO — barra centrale espandibile tra i pannelli
    MatchCard.tsx                  # MODIFICA — prop onTrackerPress + VS badge tappabile
  hooks/
    useLifeTracker.ts              # NUOVO — stato partita, undo stack, logica vincitore
  store/
    lifeTrackerStore.ts            # NUOVO — zustand + AsyncStorage, solo locale
  types/
    lifeTracker.ts                 # NUOVO — tipi del dominio tracker
```

---

## Fase 0 — Foundation (tipi, store, navigazione)

> Prerequisito per tutte le fasi successive. Nessuna UI.

### 0.1 Tipi (`src/types/lifeTracker.ts`)

```ts
type PanelBackground =
  | { type: 'color'; value: string }
  | { type: 'gradient'; colors: [string, string] }
  | { type: 'scryfall'; uri: string };

interface PlayerState {
  name: string;
  life: number;
  poison: number;
  energy: number;
  experience: number;
  commanderDamage: Record<string, number>; // chiave: nome avversario
  background: PanelBackground;
}

interface LifeEvent {
  playerId: number;      // 0 o 1
  delta: number;
  field: 'life' | 'poison' | 'energy' | 'experience';
  timestamp: number;
}

interface GameConfig {
  mode: '1v1' | 'multiplayer' | 'commander';
  startingLife: 20 | 30 | 40 | number;
  playerCount: number;
}

interface LifeTrackerSession {
  config: GameConfig;
  players: PlayerState[];
  log: LifeEvent[];
  startedAt: number;
  elapsedMs: number;      // per il timer persistito
  active: boolean;
}
```

### 0.2 Store (`src/store/lifeTrackerStore.ts`)

- Zustand con `persist` su AsyncStorage (stesso pattern di `draftStore.ts`)
- Azioni: `startSession`, `resetSession`, `applyDelta`, `undo`, `setBackground`, `setName`, `tick` (timer)
- Undo stack: array di `LifeEvent[]` parallelo al log, max 20 entry
- `PRESET_GRADIENTS`: array di almeno 6 gradienti predefiniti usati per l'assegnazione automatica da MatchCard

### 0.3 Navigazione

**`src/app/tracker.tsx`** — schermata root vuota (placeholder per ora):
```tsx
export default function TrackerScreen() {
  return <View style={{ flex: 1, backgroundColor: '#000' }} />;
}
```

**`src/app/(tabs)/_layout.tsx`** — aggiungere tab con `tabBarButton` custom:
- Il tab non corrisponde a nessuno schermo interno — il bottone fa `router.push('/tracker')`
- Icona: `heart.fill` (SF Symbols)
- Il tab non deve avere un `name` che corrisponda a un file esistente; usare un nome placeholder e gestire tutto nel `tabBarButton`

---

## Fase 1 — MVP 1v1

> Al termine: due pannelli, tap +/−, pressione lunga ±5, delta animato, nomi modificabili, reset.

### 1.1 `LifeCounter.tsx`

- `Pressable` che copre tutta la metà superiore/inferiore del pannello
- `onPress` → ±1, `onLongPress` → ±5 (con intervallo ripetuto ogni 150ms con `setInterval`)
- Nessun bottone visibile: l'intera area è la zona tap
- Freccia direzionale semitrasparente come hint visivo (↑ per +, ↓ per −)

### 1.2 `DeltaOverlay.tsx`

- Testo "+X" o "−X" che compare sopra il pannello al centro
- Animazione con Reanimated: `FadeInDown` per positive, `FadeInUp` per negative
- Scompare dopo 1.5s con `FadeOut`
- Accumula delta rapidi: se arrivano altri eventi entro 300ms aggiorna il numero senza rifare l'animazione dall'inizio

### 1.3 `LifePanel.tsx`

Layout verticale interno al pannello:
```
┌─────────────────────┐
│   [zona tap + ]     │  ← Pressable metà alta
│                     │
│    [ vita: 20 ]     │  ← al centro, tipografia grande (≥ 80sp)
│  [DeltaOverlay]     │
│                     │
│   [zona tap − ]     │  ← Pressable metà bassa
│ [nome] [contatori]  │  ← riga bassa, piccola
└─────────────────────┘
```

- `transform: [{ rotate: '180deg' }]` applicato al pannello superiore dall'esterno (`tracker.tsx`)
- Sfondo: `ImageBackground` o `View` con colore/gradiente/immagine (`PanelBackground` type)
- Overlay scuro semitrasparente sul pannello per garantire leggibilità del testo

### 1.4 `LifeTrackerToolbar.tsx`

Barra centrale posizionata **assolutamente** tra i due pannelli:
- Bottone tondo piccolo (≈ 36px) sempre visibile
- Tap sul bottone: espande una barra orizzontale con le azioni disponibili (animazione `withSpring`)
- Nessun modal/popup: la barra appare in-place come overlay tra i pannelli
- Azioni nella barra: Undo, Tastierino, Timer, Nuova Partita, Esci

Il pulsante "Esci" chiama `router.back()` per tornare alla tab precedente.

### 1.5 `tracker.tsx` — layout completo Fase 1

```tsx
// struttura:
<View style={{ flex: 1 }}>
  {/* pannello giocatore 2 — ruotato */}
  <View style={{ flex: 1, transform: [{ rotate: '180deg' }] }}>
    <LifePanel playerIndex={1} />
  </View>

  {/* toolbar centrale — posizione assoluta */}
  <LifeTrackerToolbar />

  {/* pannello giocatore 1 */}
  <View style={{ flex: 1 }}>
    <LifePanel playerIndex={0} />
  </View>
</View>
```

### 1.6 Modal configurazione iniziale

Quando non esiste una sessione attiva, prima di mostrare i pannelli appare un bottom sheet (o schermata sovrapposta) per scegliere:
- Punti vita iniziali: 20 / 30 / 40 / Custom
- (In Fase 1 solo 1v1 — il numero giocatori è fisso a 2)

---

## Fase 2 — UX e polish

> Al termine: esperienza fluida, feedback sensoriale, stati critici visivi.

### 2.1 Undo

- `useLifeTracker.ts` mantiene un undo stack (max 20 eventi)
- Pulsante Undo nella toolbar annulla l'ultimo evento e aggiorna vita/contatori
- Shake gesture (via `expo-sensors` accelerometro) come shortcut alternativo

### 2.2 Tastierino numerico

- Tap sull'icona tastierino nella toolbar apre un input numerico modale (bottom sheet)
- L'utente digita il valore e sceglie "Aggiungi" o "Rimuovi" — il delta viene applicato come evento singolo
- Permette di inserire "perdi 13 vita" in un colpo invece di 13 tap

### 2.3 Haptic feedback

Usare `expo-haptics`:
- `Haptics.impactAsync(Light)` per ±1
- `Haptics.impactAsync(Medium)` per ±5 e undo
- `Haptics.notificationAsync(Error)` quando la vita scende a 0 o veleno raggiunge 10

### 2.4 Stato critico — vita bassa

- **Vita < 5**: bordo del pannello che pulsa rosso (`withRepeat(withTiming(...))` con Reanimated)
- **Vita = 0**: animazione "Thanos snap" — il pannello si disintegra in particelle che svaniscono; implementabile con Reanimated `useAnimatedStyle` + `withSequence`: flash bianco → opacità a 0 su più step randomizzati simulando dissoluzione. Per semplicità MVP: flash rosso forte → fade a nero con schermata vittoria sovrapposta

### 2.5 Schermata vincitore

- Overlay semitrasparente sull'intero schermo quando un giocatore perde
- Mostra il nome del vincitore in grande
- Pulsanti: "Ricomincia" (stesso config) / "Nuova Partita" (torna al config)

---

## Fase 3 — Sfondi pannello

> Al termine: ogni pannello ha uno sfondo personalizzabile scelto dall'utente.

### 3.1 `PanelBackgroundPicker.tsx`

Bottom sheet con tre tab:
1. **Colore** — palette di ~16 colori solidi + selezione hex custom
2. **Gradiente** — picker a due colori con anteprima in tempo reale
3. **Scryfall** — riusa `ScryfallSearch` direttamente; `onSelect` salva l'URI nello store

### 3.2 Rendering dello sfondo in `LifePanel`

```tsx
// colore solido
<View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: bg.value }} />

// gradiente
<LinearGradient colors={bg.colors} style={StyleSheet.absoluteFillObject} />

// immagine Scryfall
<Image source={{ uri: bg.uri }} style={StyleSheet.absoluteFillObject} contentFit="cover" />
```

Sopra qualsiasi sfondo: overlay `rgba(0,0,0,0.45)` per garantire leggibilità.

### 3.3 Apertura del picker

Pressione lunga sullo sfondo del pannello (al di fuori delle tap zone +/−) apre il `PanelBackgroundPicker` per quel giocatore.

---

## Fase 4 — Contatori secondari

> Al termine: veleno, energia, segni d'esperienza visibili e modificabili.

### 4.1 `SecondaryCounters.tsx`

Riga orizzontale compatta nella parte bassa di ogni pannello (sopra il nome):
- Icona + numero per: veleno (☠), energia (⚡), esperienza (✦)
- Tap sull'icona → +1, pressione lunga → −1
- Il contatore veleno a 10 triggera l'animazione di sconfitta

I contatori sono collassabili: di default mostrano solo veleno; tap sull'area li espande tutti.

---

## Fase 5 — Commander Damage

> Al termine: supporto completo alla modalità Commander.

### 5.1 `CommanderDamageSheet.tsx`

- Si apre swipe-up dal basso del pannello
- Per ogni avversario: riga con nome + contatore danno commander
- A 21 → sconfitta del giocatore che riceve (stessa animazione Fase 2)
- In modalità Commander la vita iniziale viene automaticamente impostata a 40

---

## Fase 6 — Multiplayer (3–6 giocatori)

> Complessità più alta: layout adattivo.

- 3 giocatori: due pannelli in alto (split verticale) + uno in basso, o layout a Y
- 4 giocatori: griglia 2×2, ognuno ruotato verso il proprio lato
- 5–6 giocatori: cerchio/esagono con pannelli trapezoidali
- Il Commander Damage diventa una matrice N×N

---

## Fase 7 — Extra

### 7.1 Dado integrato (`DiceRoller.tsx`)

- Accessibile dalla toolbar
- D20, D6, coin flip — animazione di "shuffle" con `withSequence` su numeri random
- Il risultato viene mostrato in overlay centrale per 2s

### 7.2 Storico sessioni locale

- Al termine di ogni partita (vittoria o "Nuova partita") la sessione viene serializzata e salvata in AsyncStorage in una lista `completedSessions[]`
- Schermata storico accessibile dalla toolbar: lista delle sessioni con data, nomi, vita finale

---

## Tabella riepilogativa fasi

| Fase | Contenuto principale | Dipende da | Complessità |
|------|---------------------|------------|-------------|
| 0 | Tipi, store, navigazione | — | Bassa |
| 1 | Layout 1v1, tap +/−, delta, toolbar | 0 | Media |
| 2 | Undo, tastierino, haptics, critici | 1 | Media |
| 3 | Sfondi (colore, gradiente, Scryfall) | 1 | Bassa |
| 4 | Contatori secondari | 1 | Bassa |
| 5 | Commander Damage | 4 | Media |
| 6 | Multiplayer 3–6 | 5 | Alta |
| 7 | Dado, storico | 2 | Bassa |

---

## Modifica a MatchCard (da fare insieme alla Fase 0)

In `MatchCard.tsx`:
1. Aggiungere prop `onTrackerPress?: () => void`
2. Il badge VS diventa un `Pressable` (rimuovere `pointerEvents="none"` dal wrapper, wrappare il badge in `Pressable`)
3. Il parent (schermata draft) passa `onTrackerPress` che chiama:
```ts
router.push({
  pathname: '/tracker',
  params: {
    p1: player1Name,
    p2: player2Name,
    p1Avatar: player1AvatarUrl ?? '',
    p2Avatar: player2AvatarUrl ?? '',
    // colori mazzo serializzati come stringa CSV, es. "red,blue"
    p1Colors: deckColorsToString(player1DeckColors),
    p2Colors: deckColorsToString(player2DeckColors),
  },
});
```

In `tracker.tsx`, leggere i params con `useLocalSearchParams()`. Se `p1`/`p2` sono presenti e lo store ha una sessione attiva, mostrare l'alert di conferma prima di sovrascriverla. La funzione `resolveBackground(avatarUrl, colorsString)` implementa la logica dei tre casi descritti sopra e restituisce un `PanelBackground`.
