import { testWeapon } from '../../../../tests/helpers/entity-contracts.mjs';
testWeapon('blade', {
  light1: { start: 5, end: 18, power: 1 },
  light2: { start: 6, end: 22, power: 1 },
  heavy: { start: 18, end: 42, power: 2 },
  air: { start: 5, end: 20, power: 1 },
});
