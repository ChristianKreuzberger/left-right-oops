import type { Language } from './i18n';
import type { LevelEntry } from './screens';

// English titles and hints come from the map itself.
type LevelText = { label: string; name?: string; hint: string };
export const levelText: Record<Exclude<Language, 'en'>, Record<LevelEntry['file'], LevelText>> = {
  de: {
    'level-1-open.json': { label: 'Erste Schritte', hint: 'Zum Goldtopf! ⬆️ geht vorwärts, ↩️ ↪️ drehen dich nur.' },
    'level-2-ice.json': { label: 'Ballons', name: 'Ballonparade!', hint: 'Ballons versperren den Weg. Geh um sie herum! 🎈' },
    'level-3-laser.json': { label: 'Plopp', name: 'Plopp, plopp!', hint: 'Mit 💥 lässt du den Ballon direkt vor dir platzen!' },
    'level-4-stone.json': { label: 'Steinmauern', name: 'Felsenfest', hint: '🪨 Steinmauern kannst du nicht platzen lassen!' },
    'level-5-crates.json': { label: 'Kisten', name: 'Schieb an!', hint: '📦 Lauf gegen eine Kiste, um sie zu schieben. Dahinter muss Platz sein!' },
    'level-6-write-open.json': { label: 'Programmieren', name: 'Schreib ein Programm!', hint: 'Zähle die Schritte bis zur Spalte mit dem Goldtopf. Dann dreh dich nach rechts!' },
    'level-6-write-mixed.json': { label: 'Hindernisse', name: 'Programm mit Hindernissen', hint: 'Lass die Ballons mit 💥 platzen und geh um die Steine herum.' },
    'level-7-frog.json': { label: 'Frosch-Trick', hint: '🐸 Bring dem Frosch ⬆️↪️⬆️↩️ bei und wiederhole das für jede Stufe!' },
    'level-8-fort.json': { label: 'Ballonburg', hint: 'Langer Weg mit einem Ballon oder Abkürzung mit ZWEI Ballons? 🏰' },
    'level-9-delivery.json': { label: 'Lieferung', name: 'Sonderlieferung', hint: 'Nur ein Weg führt hinein: Die 📦 ist die Tür!' },
    'level-10-snake.json': { label: 'Die Schlange', hint: 'Ein laaanger Weg! Dreh dich an einem Ende zweimal nach rechts, am anderen zweimal nach links.' },
    'level-11-frozen-stairs.json': { label: 'Ballontreppe', hint: '🐸 Auf jeder Stufe ist ein Ballon! Bring dem Frosch Plopp und Vorwärts bei.' },
    'level-12-loading-dock.json': { label: 'Laderampe', hint: 'Schau eine Kiste an. Mit Ziehen gehst du mit ihr rückwärts. Geh dann um sie herum!' },
    'level-13-ice-crossing.json': { label: 'Über die Ballons', hint: 'Spring über die Ballons oder lass sie platzen. Findest du mit beiden Karten eine Abkürzung?' },
    'level-14-double-lock.json': { label: 'Doppelschloss', hint: 'Zieh die Kisten aus dem Weg. Zwei Ballons hintereinander? Lass den ersten platzen.' },
    'level-15-fatal-bug.json': { label: 'Fataler Bug', hint: 'Stacheln bringen dein Programm zum Absturz! Schau vor jedem Sprung, wo du landest.' },
    'level-16-keep-going.json': { label: 'Immer weiter!', hint: '🔁 Wiederhole Vorwärts, bis der Weg versperrt ist. Wo hältst du an? Dann kommt die nächste Karte!' },
    'level-17-stretch.json': { label: 'Langer Weg', hint: 'Die Mauern stehen jetzt anders! Kommst du mit demselben Programm zum Gold?' },
    'level-18-early-turn.json': { label: 'Früh abbiegen', hint: 'Einmal musst du vor der Mauer abbiegen. Wo brauchst du einzelne Schritte statt 🔁?' },
  },
  it: {
    'level-1-open.json': { label: 'Primi passi', hint: 'Raggiungi la pentola d’oro! ⬆️ ti fa avanzare, ↩️ ↪️ ti fanno solo girare.' },
    'level-2-ice.json': { label: 'Palloncini', name: 'Sfilata di palloncini!', hint: 'I palloncini bloccano la strada. Giraci intorno! 🎈' },
    'level-3-laser.json': { label: 'Scoppia', name: 'Pop pop!', hint: 'Con 💥 fai scoppiare il palloncino proprio davanti a te!' },
    'level-4-stone.json': { label: 'Muri di pietra', name: 'Duro come la roccia', hint: '🪨 I muri di pietra non scoppiano!' },
    'level-5-crates.json': { label: 'Casse', name: 'Spingi!', hint: '📦 Vai contro una cassa per spingerla, se dietro c’è spazio!' },
    'level-6-write-open.json': { label: 'Programmiamo', name: 'Scrivi un programma!', hint: 'Conta i passi fino alla colonna della pentola d’oro, poi gira a destra!' },
    'level-6-write-mixed.json': { label: 'Ostacoli', name: 'Programma con ostacoli', hint: 'Fai scoppiare i palloncini con 💥 e aggira le pietre.' },
    'level-7-frog.json': { label: 'La Rana ripete', hint: '🐸 Insegna alla Rana ⬆️↪️⬆️↩️ e ripeti la sequenza a ogni gradino!' },
    'level-8-fort.json': { label: 'Forte di palloncini', hint: 'Giro lungo con un palloncino o scorciatoia con DUE palloncini? 🏰' },
    'level-9-delivery.json': { label: 'Consegna', name: 'Consegna speciale', hint: 'C’è un solo ingresso: la 📦 è la porta!' },
    'level-10-snake.json': { label: 'Il serpente', hint: 'Un percorso luuunghissimo! Gira due volte a destra a un’estremità e due volte a sinistra all’altra.' },
    'level-11-frozen-stairs.json': { label: 'Scala di palloncini', hint: '🐸 Un palloncino su ogni gradino! Insegna alla Rana a farlo scoppiare e ad avanzare.' },
    'level-12-loading-dock.json': { label: 'Zona di carico', hint: 'Guarda una cassa e usa Tira per fare un passo indietro con la cassa. Poi giraci intorno!' },
    'level-13-ice-crossing.json': { label: 'Oltre i palloncini', hint: 'Salta i palloncini o falli scoppiare. Trovi una scorciatoia usando entrambe le carte?' },
    'level-14-double-lock.json': { label: 'Doppia serratura', hint: 'Tira le casse per liberare il passaggio. Due palloncini di fila? Fai scoppiare il primo.' },
    'level-15-fatal-bug.json': { label: 'Bug fatale', hint: 'Le punte bloccano il programma! Controlla dove atterri prima di ogni salto.' },
    'level-16-keep-going.json': { label: 'Sempre avanti!', hint: '🔁 Ripeti Avanti finché la strada è libera. Dove ti fermerai? Poi gioca la carta successiva!' },
    'level-17-stretch.json': { label: 'Strada lunga', hint: 'I muri si sono spostati! Puoi raggiungere l’oro con lo stesso programma?' },
    'level-18-early-turn.json': { label: 'Gira prima', hint: 'Devi girare prima del muro. Dove servono passi singoli invece di 🔁?' },
  },
};
