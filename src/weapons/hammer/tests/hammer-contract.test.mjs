import { testWeapon } from '../../../../tests/helpers/entity-contracts.mjs';
testWeapon('hammer', {
  light1: { start: 15, end: 42, power: 2 },
  light2: { start: 18, end: 48, power: 2 },
  heavy: { start: 40, end: 84, power: 4 },
  air: { start: 15, end: 42, power: 2 },
});
