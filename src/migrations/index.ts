import * as migration_20261126_081612_initial from './20261126_081612_initial';
import * as migration_20261130_091005_optional_seats from './20261130_091005_optional_seats';
import * as migration_20261201_071346_sales_module from './20261201_071346_sales_module';

export const migrations = [
  {
    up: migration_20261126_081612_initial.up,
    down: migration_20261126_081612_initial.down,
    name: '20261126_081612_initial',
  },
  {
    up: migration_20261130_091005_optional_seats.up,
    down: migration_20261130_091005_optional_seats.down,
    name: '20261130_091005_optional_seats',
  },
  {
    up: migration_20261201_071346_sales_module.up,
    down: migration_20261201_071346_sales_module.down,
    name: '20261201_071346_sales_module'
  },
];
