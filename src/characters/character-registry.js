// 注册可玩角色、主动技能和被动技能；新增职业在此登记。
import { characterData as wanderer } from './wanderer/wanderer-data.js';
import { characterSkills as wandererSkills } from './wanderer/wanderer-skills.js';
import { characterPassives as wandererPassive } from './wanderer/wanderer-passives.js';
import { characterData as warden } from './warden/warden-data.js';
import { characterSkills as wardenSkills } from './warden/warden-skills.js';
import { characterPassives as wardenPassive } from './warden/warden-passives.js';
import { characterData as mystic } from './mystic/mystic-data.js';
import { characterSkills as mysticSkills } from './mystic/mystic-skills.js';
import { characterPassives as mysticPassive } from './mystic/mystic-passives.js';
export const CHARACTERS = { wanderer, warden, mystic };
export const SKILLS = { ...wandererSkills, ...wardenSkills, ...mysticSkills };
export const PASSIVES = { ...wandererPassive, ...wardenPassive, ...mysticPassive };
