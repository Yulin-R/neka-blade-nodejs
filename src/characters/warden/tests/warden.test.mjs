import { testCharacter } from '../../../../tests/helpers/entity-contracts.mjs';
testCharacter('warden', {
  guard: 3,
  skills: [
    { id: 'bulwark', cost: 30, cooldown: 360 },
    { id: 'restore', cost: 50, cooldown: 480 },
    { id: 'rootBind', cost: 35, cooldown: 540 },
  ],
});
