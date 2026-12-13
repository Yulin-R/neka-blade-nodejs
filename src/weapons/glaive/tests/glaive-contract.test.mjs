import { testWeapon } from '../../../../tests/helpers/entity-contracts.mjs';
testWeapon('glaive', {
  light1: { start: 10, end: 30, power: 1.5 },
  light2: { start: 14, end: 38, power: 1.5 },
  heavy: { start: 26, end: 56, power: 3 },
  air: { start: 9, end: 28, power: 1.5 },
});
