// 武器分类标签与索引工具；类别值用于筛选，中文名称仅用于界面显示。
export const WEAPON_TAGS = {
  combat: {
    type: 'type_combat',
    label: '战斗类别',
    values: {
      melee: '近战类',
      ranged: '远程类',
    },
  },
  family: {
    type: 'type_family',
    label: '武器大类',
    values: {
      blade: '刀类',
      sword: '剑类',
      hammer: '锤类',
      bow: '弓类',
      staff: '法杖类',
    },
  },
  weapon: {
    type: 'type_weapon',
    label: '武器细类',
    values: {
      blade: '刀',
      longblade: '长刀',
      rapier: '细剑',
      heavy_hammer: '重锤',
      piercing_bow: '穿透弓',
      three_way_staff: '三向法杖',
    },
  },
};

const dimensions = Object.entries(WEAPON_TAGS).map(([id, config]) => ({
  id,
  ...config,
}));

// 解析形如 type_combat:melee 的标签，并校验标签类别和值。
export function parseWeaponTag(tag) {
  if (typeof tag !== 'string') {
    return null;
  }
  const separator = tag.indexOf(':');
  if (separator < 0) {
    return null;
  }
  const type = tag.slice(0, separator);
  const value = tag.slice(separator + 1);
  const dimension = dimensions.find((entry) => entry.type === type);
  return dimension && Object.hasOwn(dimension.values, value)
    ? { dimension: dimension.id, type, value, label: dimension.values[value] }
    : null;
}

// 读取指定维度的唯一标签；校验通过后每个武器都必须存在该标签。
export function tagForDimension(weapon, dimensionId) {
  const dimension = WEAPON_TAGS[dimensionId];
  if (!dimension) {
    throw new Error(`未知武器标签维度：${dimensionId}`);
  }
  return weapon.tags.find((tag) => tag.startsWith(dimension.type + ':'));
}

// 按已登记的标签构建索引，不依赖武器ID或武器名称中的分类信息。
export function buildWeaponTagIndex(weapons, dimensionId) {
  const dimension = WEAPON_TAGS[dimensionId];
  if (!dimension) {
    throw new Error(`未知武器标签维度：${dimensionId}`);
  }
  const grouped = new Map();
  for (const [id, weapon] of Object.entries(weapons)) {
    const tag = tagForDimension(weapon, dimensionId);
    const { value } = parseWeaponTag(tag);
    if (!grouped.has(value)) {
      grouped.set(value, []);
    }
    grouped.get(value).push(id);
  }
  return Object.entries(dimension.values)
    .filter(([value]) => grouped.has(value))
    .map(([value, label]) => ({
      type: dimension.type,
      value,
      label,
      weaponIds: grouped.get(value),
    }));
}

// 同时筛选多个标签维度时取交集；未选择的维度不缩小结果。
export function weaponsForTagFilters(weapons, filters) {
  const included = new Set(Object.keys(weapons));
  for (const [dimensionId, selected] of Object.entries(filters)) {
    if (!selected || selected === 'all') {
      continue;
    }
    const group = buildWeaponTagIndex(weapons, dimensionId).find(
      (entry) => entry.value === selected,
    );
    const matching = new Set(group?.weaponIds || []);
    for (const id of included) {
      if (!matching.has(id)) {
        included.delete(id);
      }
    }
  }
  return Object.fromEntries(Object.entries(weapons).filter(([id]) => included.has(id)));
}

// 保证每把武器恰有一个战斗类别、大类和细类标签，且标签没有拼写错误。
export function validateWeaponTags(weapons) {
  for (const [id, weapon] of Object.entries(weapons)) {
    if (!Array.isArray(weapon.tags)) {
      throw new Error(`${id} 缺少武器分类标签`);
    }
    const parsed = weapon.tags.map(parseWeaponTag);
    if (parsed.some((tag) => !tag)) {
      throw new Error(`${id} 包含无效武器分类标签`);
    }
    for (const dimension of dimensions) {
      const matches = parsed.filter((tag) => tag.dimension === dimension.id);
      if (matches.length !== 1) {
        throw new Error(`${id} 必须且只能有一个${dimension.label}标签`);
      }
    }
    if (new Set(weapon.tags).size !== weapon.tags.length) {
      throw new Error(`${id} 存在重复武器分类标签`);
    }
  }
  return true;
}
