import { PigeonQuest3DGame } from './game';

window.addEventListener('DOMContentLoaded', () => {
  const stage = document.getElementById('game-stage');
  if (!stage) throw new Error('Missing #game-stage element');
  new PigeonQuest3DGame(stage);
});
