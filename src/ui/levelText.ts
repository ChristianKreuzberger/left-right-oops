import type { Language } from './i18n';
import type { LevelEntry } from './screens';

// English titles and hints come from the map itself.
type LevelText = { label: string; name?: string; hint: string };
export const levelText: Record<Exclude<Language, 'en'>, Record<LevelEntry['file'], LevelText>> = {
  de: {
    'level-1-open.json': { label: 'Erste Schritte', hint: 'Zum Goldtopf! ⬆️ geht vorwärts, ↩️ ↪️ drehen dich nur.' },
    'level-2-ice.json': { label: 'Eiswände', name: 'Eiskalt!', hint: 'Eiswände versperren den Weg. Geh um sie herum! 🧊' },
    'level-3-laser.json': { label: 'Laser', name: 'Zisch, zisch!', hint: '⚡ schmilzt die Eiswand direkt vor dir!' },
    'level-4-stone.json': { label: 'Steinmauern', name: 'Felsenfest', hint: '🪨 Steinmauern bleiben stehen, auch bei Lasern!' },
    'level-5-crates.json': { label: 'Kisten', name: 'Schieb an!', hint: '📦 Lauf gegen eine Kiste, um sie zu schieben. Dahinter muss Platz sein!' },
    'level-6-write-open.json': { label: 'Programmieren', name: 'Schreib ein Programm!', hint: 'Zähle die Schritte bis zur Spalte mit dem Goldtopf. Dann dreh dich nach rechts!' },
    'level-6-write-mixed.json': { label: 'Hindernisse', name: 'Programm mit Hindernissen', hint: 'Alle Hindernisse sind zurück! Schmilz das Eis mit ⚡ und umgehe die Steine.' },
    'level-7-frog.json': { label: 'Frosch-Trick', hint: '🐸 Bring dem Frosch ⬆️↪️⬆️↩️ bei und wiederhole das für jede Stufe!' },
    'level-8-fort.json': { label: 'Eisburg', hint: 'Zwei Wege hinein: ein langer Weg mit einem ⚡ oder direkt durch ZWEI Eiswände! 🏰' },
    'level-9-delivery.json': { label: 'Lieferung', name: 'Sonderlieferung', hint: 'Nur ein Weg führt hinein: Die 📦 ist die Tür!' },
    'level-10-snake.json': { label: 'Die Schlange', hint: 'Ein laaanger Weg! Dreh dich an einem Ende zweimal nach rechts, am anderen zweimal nach links.' },
    'level-11-frozen-stairs.json': { label: 'Eistreppe', hint: '🐸+⚡ Jede Stufe ist vereist! Bring dem Frosch bei, das Eis zu schmelzen und hinabzusteigen.' },
    'level-12-loading-dock.json': { label: 'Laderampe', hint: 'Schau eine Kiste an. Mit Ziehen gehst du mit ihr rückwärts. Geh dann um sie herum!' },
    'level-13-ice-crossing.json': { label: 'Über das Eis', hint: 'Spring über das Eis oder schmilz es mit dem Laser. Findest du mit beiden Karten eine Abkürzung?' },
    'level-14-double-lock.json': { label: 'Doppelschloss', hint: 'Zieh die Kisten aus dem Weg. Zwei Eiswände hintereinander? Schmilz die erste mit dem Laser.' },
    'level-15-fatal-bug.json': { label: 'Fataler Bug', hint: 'Stacheln bringen dein Programm zum Absturz! Schau vor jedem Sprung, wo du landest.' },
    'level-16-keep-going.json': { label: 'Immer weiter!', hint: '🔁 Wiederhole Vorwärts, bis der Weg versperrt ist. Wo hältst du an? Dann kommt die nächste Karte!' },
    'level-17-stretch.json': { label: 'Langer Weg', hint: 'Die Mauern stehen jetzt anders! Kommst du mit demselben Programm zum Gold?' },
    'level-18-early-turn.json': { label: 'Früh abbiegen', hint: 'Einmal musst du vor der Mauer abbiegen. Wo brauchst du einzelne Schritte statt 🔁?' },
  },
  it: {
    'level-1-open.json': { label: 'Primi passi', hint: 'Raggiungi la pentola d’oro! ⬆️ ti fa avanzare, ↩️ ↪️ ti fanno solo girare.' },
    'level-2-ice.json': { label: 'Muri di ghiaccio', name: 'Che freddo!', hint: 'I muri di ghiaccio bloccano la strada. Giraci intorno! 🧊' },
    'level-3-laser.json': { label: 'Laser', name: 'Zap zap!', hint: '⚡ scioglie il muro di ghiaccio proprio davanti a te!' },
    'level-4-stone.json': { label: 'Muri di pietra', name: 'Duro come la roccia', hint: '🪨 I muri di pietra non si muovono, neanche con il laser!' },
    'level-5-crates.json': { label: 'Casse', name: 'Spingi!', hint: '📦 Vai contro una cassa per spingerla, se dietro c’è spazio!' },
    'level-6-write-open.json': { label: 'Programmiamo', name: 'Scrivi un programma!', hint: 'Conta i passi fino alla colonna della pentola d’oro, poi gira a destra!' },
    'level-6-write-mixed.json': { label: 'Ostacoli', name: 'Programma con ostacoli', hint: 'Tornano tutti gli ostacoli! Sciogli il ghiaccio con ⚡ e aggira la pietra.' },
    'level-7-frog.json': { label: 'La Rana ripete', hint: '🐸 Insegna alla Rana ⬆️↪️⬆️↩️ e ripeti la sequenza a ogni gradino!' },
    'level-8-fort.json': { label: 'Forte di ghiaccio', hint: 'Due ingressi: fai il giro lungo con un solo ⚡ o sciogli DUE muri da vicino! 🏰' },
    'level-9-delivery.json': { label: 'Consegna', name: 'Consegna speciale', hint: 'C’è un solo ingresso: la 📦 è la porta!' },
    'level-10-snake.json': { label: 'Il serpente', hint: 'Un percorso luuunghissimo! Gira due volte a destra a un’estremità e due volte a sinistra all’altra.' },
    'level-11-frozen-stairs.json': { label: 'Scale gelate', hint: '🐸+⚡ Ogni gradino è gelato! Insegna alla Rana a sciogliere il ghiaccio e a scendere.' },
    'level-12-loading-dock.json': { label: 'Zona di carico', hint: 'Guarda una cassa e usa Tira per fare un passo indietro con la cassa. Poi giraci intorno!' },
    'level-13-ice-crossing.json': { label: 'Oltre il ghiaccio', hint: 'Salta oltre il ghiaccio o scioglilo con il Laser. Trovi una scorciatoia usando entrambe le carte?' },
    'level-14-double-lock.json': { label: 'Doppia serratura', hint: 'Tira le casse per liberare il passaggio. Due muri di ghiaccio di fila? Sciogli il primo con il Laser.' },
    'level-15-fatal-bug.json': { label: 'Bug fatale', hint: 'Le punte bloccano il programma! Controlla dove atterri prima di ogni salto.' },
    'level-16-keep-going.json': { label: 'Sempre avanti!', hint: '🔁 Ripeti Avanti finché la strada è libera. Dove ti fermerai? Poi gioca la carta successiva!' },
    'level-17-stretch.json': { label: 'Strada lunga', hint: 'I muri si sono spostati! Puoi raggiungere l’oro con lo stesso programma?' },
    'level-18-early-turn.json': { label: 'Gira prima', hint: 'Devi girare prima del muro. Dove servono passi singoli invece di 🔁?' },
  },
};
