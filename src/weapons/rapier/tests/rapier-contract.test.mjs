import { testWeapon } from '../../../../tests/helpers/entity-contracts.mjs';
testWeapon('rapier', {
  light1: { start: 3, end: 13, power: 1 },
  light2: { start: 4, end: 15, power: 1 },
  heavy: { start: 10, end: 29, power: 1.8 },
  air: { start: 3, end: 15, power: 1 },
});
