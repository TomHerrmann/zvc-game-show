import * as migration_20261208_050420_initial from './20261208_050420_initial';

export const migrations = [
  {
    up: migration_20261208_050420_initial.up,
    down: migration_20261208_050420_initial.down,
    name: '20261208_050420_initial'
  },
];
