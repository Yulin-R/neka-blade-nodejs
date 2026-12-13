import { testCharacter } from '../../../../tests/helpers/entity-contracts.mjs';
testCharacter('wanderer', {
  guard: 2,
  skills: [
    { id: 'focus', cost: 50, cooldown: 180 },
    { id: 'windstep', cost: 25, cooldown: 300 },
    { id: 'windWave', cost: 30, cooldown: 420 },
    { id: 'bladeWave', cost: 30, cooldown: 240 },
    { id: 'windBind', cost: 35, cooldown: 480 },
  ],
});
