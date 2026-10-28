'use strict';

const POSITIONS = ['UTG', 'MP', 'CO', 'BTN', 'SB', 'BB'];
const PLAYER_NAMES = [
  'Alex',
  'Ana',
  'André',
  'Beatriz',
  'Bruno',
  'Carla',
  'Carlos',
  'Catarina',
  'Daniel',
  'David',
  'Diogo',
  'Eduardo',
  'Fábio',
  'Filipa',
  'Gabriel',
  'Gonçalo',
  'Hugo',
  'Inês',
  'Igor',
  'Joana',
  'João',
  'Leonardo',
  'Mariana',
  'Marta',
  'Miguel',
  'Nuno',
  'Pedro',
  'Rafael',
  'Sofia',
  'Tiago',
];
const STANDARD_PRACTICE_TARGET = 500;
const STORAGE_KEY = 'preflopRangeTrainer.v1';
const SCENARIOS_KEY = 'preflopRangeTrainer.scenarios.v1';
const PROGRESS_KEY = 'preflopRangeTrainer.progress.v1';
const INTERVALS = [
  30 * 1000,
  2 * 60 * 1000,
  10 * 60 * 1000,
  60 * 60 * 1000,
  6 * 60 * 60 * 1000,
  24 * 60 * 60 * 1000,
  3 * 24 * 60 * 60 * 1000,
  7 * 24 * 60 * 60 * 1000,
];

const COMMON_COLORS = {
  fold: '#2b3138',
  raise: '#1b7f3b',
  open: '#1b7f3b',
  rfi: '#1b7f3b',
  call: '#1f5fa8',
  '3bet': '#b3261e',
  '4bet': '#7b1fa2',
  '5bet': '#5e167d',
  squeeze: '#c2185b',
  allin: '#e65100',
  jam: '#e65100',
  shove: '#e65100',
};
const FALLBACK_COLORS = [
  '#1b7f3b',
  '#1f5fa8',
  '#b3261e',
  '#c2185b',
  '#7b1fa2',
  '#e65100',
  '#2b3138',
];
const POSTFLOP_ORDER = ['SB', 'BB', 'UTG', 'MP', 'CO', 'BTN'];
const ACTION_ORDER = ['Fold', 'Call', 'Raise', 'All-in'];
