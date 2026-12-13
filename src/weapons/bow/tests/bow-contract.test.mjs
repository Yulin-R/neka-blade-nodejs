import { testWeapon } from '../../../../tests/helpers/entity-contracts.mjs';
testWeapon('bow', {
  light1: { start: 12, end: 30, power: 1.5 },
  light2: { start: 14, end: 32, power: 1.5 },
  heavy: { start: 30, end: 54, power: 3 },
  air: { start: 12, end: 30, power: 1.5 },
});
