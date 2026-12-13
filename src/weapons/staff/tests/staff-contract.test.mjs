import { testWeapon } from '../../../../tests/helpers/entity-contracts.mjs';
testWeapon('staff', {
  light1: { start: 16, end: 34, power: 1 },
  light2: { start: 18, end: 36, power: 1 },
  heavy: { start: 36, end: 60, power: 2 },
  air: { start: 16, end: 34, power: 1 },
});
