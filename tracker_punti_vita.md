# Life Tracker — Analisi e Feature Plan

Schermata per il tracciamento dei punti vita durante una partita di Magic: The Gathering.
Obiettivo: superare LifeTap in usabilità, estetica e profondità funzionale.

Il life tracker è un modulo **completamente autonomo**: nessun dato condiviso con il resto dell'app, nessun accesso al database. Persiste solo in locale (zustand + AsyncStorage). L'unico punto di contatto con il resto dell'app è il lancio da `MatchCard`, descritto nella sezione 3.

---

## 1. Feature core (parity con LifeTap)

### 1.1 Pannelli giocatore
- Pannello per ogni giocatore che occupa metà schermo (partita 1v1); il pannello superiore è ruotato di 180° per essere leggibile dall'avversario seduto di fronte
- Punti vita visualizzati al centro, grandi e ad alto contrasto
- Vita iniziale configurabile: 20 (Standard/Draft), 40 (Commander), 30 (Brawl), valore custom
- Tap su metà superiore/inferiore del pannello per +1/−1 (zona larga, non bottoni piccoli)
- Pressione lunga per incrementi di 5
- Swipe verticale rapido come alternativa ai tap per modifiche rapide
- Indicatore dell'ultimo delta applicato (es. "−3") che svanisce dopo 2 s
- Nome giocatore personalizzabile (tap sul nome)
- Sfondo del pannello personalizzabile per ogni giocatore (vedere sezione 1.5)

### 1.2 Contatori secondari
- **Veleno / Infect**: contatore da 0 a 10; a 10 il giocatore perde automaticamente (alert visivo)
- **Energia**: contatore libero (usato in alcune meccaniche)
- **Commander Damage**: per ogni avversario che gioca un Commander, tracciare i danni ricevuti (letali a 21); layout a sotto-pannello espandibile
- **Segni d'esperienza**: contatore libero per varianti che li usano

### 1.3 Modalità di gioco
- 1v1 (layout a due pannelli verticali)
- Multiplayer 3–6 giocatori (layout a griglia/cerchio, pannelli ridimensionati)
- Free-for-all Commander (supporto Commander Damage incrociato tra tutti)

### 1.4 Gestione partita
- Pulsante "Nuova partita" con conferma (reset vita e contatori)
- Pulsante "Ricomincia" (stessa configurazione, azzeramento rapido)
- Cronologia delle modifiche ai punti vita (log scrollabile per ogni giocatore)
- Indicatore vincitore automatico (vita ≤ 0 o veleno ≥ 10)
- Timer di partita opzionale (start/stop/reset)

### 1.5 Sfondo pannello giocatore
- Ogni pannello ha uno sfondo indipendente, gestito interamente nel life tracker
- **Opzioni di sfondo**:
  - Colore solido scelto da una palette (nessun legame con i colori mazzo dell'app)
  - Gradiente a due colori scelti dall'utente
  - Immagine selezionata da api scryfall, come per immagine profilo
- La scelta viene salvata localmente (AsyncStorage) associata al nome del giocatore nel tracker
- Il pannello superiore (ruotato 180°) applica le stesse opzioni in modo indipendente

---

## 2. Miglioramenti rispetto a LifeTap

### 2.1 UX / Interazione
- **Undo della ultima modifica** (shake to undo o pulsante discreto) — LifeTap non ce l'ha o è nascosto
- **Shortcut numerici**: tastierino numerico on-demand per inserire un valore esatto (es. "perdi 13 vita" in un colpo) invece di fare 13 tap
- **Animazione delta**: il numero della variazione (+X / −X) compare in overlay e sale/scende con animazione fluida (Reanimated)
- **Feedback visivo stato critico**: pannello che pulsa rosso quando la vita scende sotto 5, schermo flash rosso a 0, poi lo sfondo si sfuma e sparisce stile thanos snap.

### 2.2 Estetica
- Tema dark di default con l'identità visiva dell'app (palette `dark1`/`gold`/`blue` da `theme.ts`)
- Sfondo del pannello con un sottile pattern o texture (facoltativo, toggle nelle impostazioni)
- Tipografia: vita in font sans-serif bold molto grande (≥ 80sp), massima leggibilità anche a distanza
- Indicatori contatori secondari compatti e ben separati dalla vita principale
- Transizioni fluide tra stati (Reanimated `withTiming` / `withSpring`)
- Non si deve vedere la selezione delle tab sotto, che normalmente è visibile in tutte le altre schermate.
  - Da un pulsante del menu si può uscire dalla pagina life tracker e navigare per il resto dell'app.
- Il menu con le varie opzioni è centrale nella schermata e si apre (no pupup) come una barra tra i due giocatori premendo un piccolo pulsante tondo.

### 2.3 Accessibilità
- Testo ad alto contrasto sempre
- Supporto Dynamic Type (font scalabili)

---

## 3. Integrazione con MatchCard (unico punto di contatto con l'app)

Il life tracker è raggiungibile in due modi:
1. **Tab dedicata** — accesso diretto, tracker carica l'ultima sessione salvata
2. **Da `MatchCard`** — tap sul pulsante "VS" nella card del match, che dovrà essere ingrandito leggermente

### Flusso da MatchCard
1. L'utente preme "VS" su una `MatchCard`
2. Se esiste già una sessione in corso nel life tracker, appare un **alert di conferma**:
   > "Vuoi resettare la partita precedente e iniziarne una nuova?"
   - **"Sì, nuova partita"** → reset completo della sessione precedente; il tracker viene aperto con i nomi dei due giocatori del match pre-compilati e gli sfondi dei pannelli impostati automaticamente (uno sfondo diverso per ciascuno, scelto dalla palette predefinita in base all'indice del giocatore)
   - **"Continua partita"** → il tracker si apre sulla sessione esistente, ignorando i dati del match
3. Se non esiste nessuna sessione in corso, il tracker si apre direttamente con i nomi pre-compilati e gli sfondi assegnati automaticamente, senza alert

### Dati passati da MatchCard al tracker
- Nome giocatore 1 e 2 (stringhe)
- URL avatar giocatore 1 e 2 (stringhe, opzionali — già risolte dalla schermata chiamante, nessuna query DB dal tracker)
- Colori mazzo giocatore 1 e 2 (flags booleani `is_red`, `is_blue`, ecc. — opzionali)

### Sfondi assegnati automaticamente
La logica di assegnazione sfondo, applicata per ogni giocatore:
1. **Ha avatar** → l'immagine profilo diventa lo sfondo del pannello (tipo `scryfall` con l'URI già noto)
2. **Nessun avatar, ha colori mazzo** → si deriva un gradiente dai colori mana presenti (es. rosso+bianco → gradiente `#E74C3C` → `#FAFAFA`); se è un solo colore si usa un colore solido con il tono corrispondente
3. **Nessun avatar, nessun colore mazzo** → gradiente dalla palette predefinita del tracker assegnato per indice (giocatore 0 → preset A, giocatore 1 → preset B)

In tutti e tre i casi l'utente può cambiare lo sfondo dall'interno del tracker in qualsiasi momento.

---

## 4. Feature aggiuntive / idee future

### 4.1 Dado integrato
- Dado a 20 facce animato (roll 3D o solo numero con animazione di shuffle)
- Dado a 6 facce, dado a 2 facce (coin flip) — LifeTap ha solo D20
- Pulsante accessibile dalla barra inferiore senza uscire dal tracker

### 4.2 Storico sessioni locale
- Salvare automaticamente ogni partita completata (configurazione + log vita) in AsyncStorage
- Visualizzare lo storico dall'interno del tracker: chi ha vinto, vita finale, durata
- Nessun invio al database remoto

### 4.4 Counter library
- Pannello "counter universale": aggiungere token, segnalini e qualsiasi contatore custom con nome e icona
- Utile per mechanic come City's Blessing, Monarch, Initiative

---

## 5. Considerazioni di implementazione

| Aspetto | Scelta consigliata |
|---|---|
| Rotazione pannello superiore | `transform: [{ rotate: '180deg' }]` su `View` |
| Tap zone | `Pressable` con `hitSlop` generoso, no bottoni piccoli |
| Animazioni delta | `react-native-reanimated` `FadeInUp`/`FadeOutUp` |
| Haptics | `expo-haptics` (già disponibile in Expo SDK 56) |
| Persistenza | `zustand` con `AsyncStorage` persister — solo locale, no Supabase |
| Sfondi custom (galleria) | `expo-image-picker` + `expo-image-manipulator` per crop |
| Orientamento | Sbloccare landscape solo per questa schermata con `expo-screen-orientation` |
| Navigazione | Tab dedicata `(tabs)/tracker.tsx`; lancio da `MatchCard` via router params |
| Lancio da MatchCard | `router.push('/tracker', { params: { p1: 'Nome1', p2: 'Nome2' } })` |

---

## 6. Struttura file suggerita

```
src/
  app/(tabs)/tracker.tsx          # entry point schermata
  components/
    LifePanel.tsx                 # pannello singolo giocatore (vita + sfondo)
    LifeCounter.tsx               # display vita + tap zones
    DeltaOverlay.tsx              # animazione +X/−X
    SecondaryCounters.tsx         # veleno, energia, exp
    CommanderDamageSheet.tsx      # sotto-pannello danni commander
    PanelBackgroundPicker.tsx     # picker sfondo pannello (colore/gradiente/foto/preset)
    DiceRoller.tsx                # dado integrato
    LifeTrackerToolbar.tsx        # barra azioni (undo, dado, timer, reset)
  hooks/
    useLifeTracker.ts             # stato partita, undo stack, vincitore
  store/
    lifeTrackerStore.ts           # zustand store locale (AsyncStorage)
  types/
    lifeTracker.ts                # tipi GameConfig, PlayerState, LifeEvent, PanelBackground
```

---

## 7. Priorità di implementazione

1. **MVP** — pannelli 1v1, tap +/−, vita configurabile, reset, veleno, sfondi base
2. **V2** — undo, shortcut numerico, haptics, animazione delta, picker sfondo completo
3. **V3** — multiplayer 3–6, Commander Damage, dado, storico locale
4. **V4** — landscape, suoni, counter library
