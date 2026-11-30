import * as migration_20261126_081612_initial from './20261126_081612_initial';
import * as migration_20261130_091005_optional_seats from './20261130_091005_optional_seats';

export const migrations = [
  {
    up: migration_20261126_081612_initial.up,
    down: migration_20261126_081612_initial.down,
    name: '20261126_081612_initial',
  },
  {
    up: migration_20261130_091005_optional_seats.up,
    down: migration_20261130_091005_optional_seats.down,
    name: '20261130_091005_optional_seats'
  },
];
