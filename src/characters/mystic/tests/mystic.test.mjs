import { testCharacter } from '../../../../tests/helpers/entity-contracts.mjs';
testCharacter('mystic', {
  guard: 2,
  skills: [
    { id: 'starburst', cost: 30, cooldown: 240 },
    { id: 'mend', cost: 50, cooldown: 600 },
    { id: 'starField', cost: 40, cooldown: 480 },
  ],
});
