// 存档槽只展示编号、名称和状态，不显示角色、武器或天赋数据预览。
import {
  PRESETS,
  activateSaveSlot,
  copyPresetToSlot,
  deleteSaveSlot,
  readSaveSlots,
  saveProfileToSlot,
} from '../../save/save-slots.js';

export function createSaveManagerUI(context) {
  const { $ } = context;
  let state = null;
  let selectedId = 1;
  let pending = null;

  function slotLabel(slot) {
    if (PRESETS[slot.id]) return PRESETS[slot.id].name;
    if (slot.id === state.activeId) return '当前存档';
    return slot.profile ? slot.name || `存档 ${String(slot.id).padStart(2, '0')}` : '空槽';
  }

  function render() {
    try {
      state = readSaveSlots();
    } catch (error) {
      $('save-slot-message').textContent = error.message;
      $('save-slot-grid').replaceChildren();
      $('save-slot-use').disabled = true;
      $('save-slot-save').disabled = true;
      $('save-slot-delete').disabled = true;
      return;
    }
    if (!state.slots.some((slot) => slot.id === selectedId)) selectedId = state.activeId;
    $('save-current-label').textContent = `当前存档：${String(state.activeId).padStart(2, '0')}`;
    const grid = $('save-slot-grid');
    grid.replaceChildren();
    for (const slot of state.slots) {
      const card = document.createElement('button');
      const active = slot.id === state.activeId;
      const isPreset = !!PRESETS[slot.id];
      const isEmpty = !slot.profile && !isPreset;
      card.type = 'button';
      card.className = `save-slot-card${active ? ' is-current' : ''}${selectedId === slot.id ? ' is-selected' : ''}${isEmpty ? ' is-empty' : ''}`;
      card.dataset.slotId = String(slot.id);
      card.setAttribute('aria-pressed', String(selectedId === slot.id));
      card.setAttribute(
        'aria-label',
        `存档格 ${String(slot.id).padStart(2, '0')}，${slotLabel(slot)}${active ? '，当前使用' : ''}`,
      );
      const heading = document.createElement('span');
      heading.className = 'save-slot-heading';
      const number = document.createElement('small');
      number.textContent = `存档格 ${String(slot.id).padStart(2, '0')}`;
      heading.append(number);
      const badge = document.createElement('small');
      badge.className = `save-slot-badge${active ? ' current' : ''}${slot.id === 3 ? ' debug' : ''}`;
      badge.textContent = active ? '当前使用' : isPreset ? '默认' : slot.profile ? '已存档' : '空';
      heading.append(badge);
      const name = document.createElement('strong');
      name.textContent = slotLabel(slot);
      card.append(heading, name);
      if (isPreset) {
        const description = document.createElement('span');
        description.className = 'save-slot-description';
        description.textContent = PRESETS[slot.id].description;
        card.append(description);
      } else if (isEmpty) {
        const emptyHint = document.createElement('span');
        emptyHint.className = 'save-slot-description';
        emptyHint.textContent = '选择后保存当前进度';
        card.append(emptyHint);
      }
      grid.append(card);
    }
    const selected = state.slots[selectedId - 1];
    const isPreset = !!PRESETS[selectedId];
    $('save-slot-use').textContent = isPreset ? '复制并使用' : '使用此存档';
    $('save-slot-save').textContent = selectedId === state.activeId ? '保存当前存档' : '保存到此格';
    $('save-slot-use').disabled = isPreset
      ? false
      : !selected.profile || selectedId === state.activeId;
    $('save-slot-save').disabled = isPreset;
    $('save-slot-delete').disabled = isPreset || !selected.profile || selectedId === state.activeId;
  }

  function open() {
    if (context.started) {
      context.toast('请先返回营地，再切换存档');
      return;
    }
    $('menu').classList.add('hidden');
    $('save-dialog').classList.remove('hidden');
    render();
    if (state) {
      selectedId = state.activeId;
      render();
    }
    $('save-slot-close').focus();
    context.input.clear();
  }

  function close() {
    $('save-confirm-dialog').classList.add('hidden');
    $('save-dialog').classList.add('hidden');
    $('menu').classList.remove('hidden');
    pending = null;
    $('save-manager-open').focus();
    context.input.clear();
  }

  function back() {
    if (!$('save-confirm-dialog').classList.contains('hidden')) {
      $('save-confirm-dialog').classList.add('hidden');
      $('save-dialog').classList.remove('hidden');
      pending = null;
      render();
      $('save-slot-close').focus();
    } else if (!$('save-dialog').classList.contains('hidden')) {
      close();
    }
  }

  function confirm(action) {
    pending = { action, id: selectedId };
    const slot = state.slots[selectedId - 1];
    const isSaved = !!slot.profile;
    const deleting = action === 'delete';
    $('save-confirm-title').textContent = deleting
      ? '删除这份存档？'
      : isSaved
        ? '确认覆盖存档？'
        : '确认保存到此格？';
    $('save-confirm-message').textContent = deleting
      ? `将删除 ${String(selectedId).padStart(2, '0')} 号存档“${slotLabel(slot)}”。此操作无法撤销。`
      : selectedId === state.activeId
        ? `将更新当前使用的 ${String(selectedId).padStart(2, '0')} 号存档，其他存档不会受影响。`
        : isSaved
          ? `将用当前进度覆盖 ${String(selectedId).padStart(2, '0')} 号存档。原当前档会保留在原位置。`
          : `将当前进度保存到 ${String(selectedId).padStart(2, '0')} 号空槽。默认档与当前档不会被删除。`;
    $('save-confirm-submit').textContent = deleting ? '确认删除' : '确认存档';
    $('save-confirm-submit').classList.toggle('save-danger', deleting);
    $('save-dialog').classList.add('hidden');
    $('save-confirm-dialog').classList.remove('hidden');
    $('save-confirm-cancel').focus();
  }

  function submit() {
    if (!pending || !state) return;
    try {
      if (pending.action === 'delete') {
        state = deleteSaveSlot(pending.id);
        $('save-slot-message').textContent =
          `已删除 ${String(pending.id).padStart(2, '0')} 号存档。`;
      } else {
        state = saveProfileToSlot(pending.id, context.profile);
        context.setActiveProfile(state.slots[state.activeId - 1].profile);
        $('save-slot-message').textContent =
          `进度已保存到 ${String(pending.id).padStart(2, '0')} 号存档。`;
      }
      pending = null;
      $('save-confirm-dialog').classList.add('hidden');
      $('save-dialog').classList.remove('hidden');
      render();
    } catch (error) {
      $('save-confirm-message').textContent = error.message;
    }
  }

  $('save-manager-open').addEventListener('click', open);
  $('save-slot-close').addEventListener('click', close);
  $('save-confirm-cancel').addEventListener('click', () => {
    $('save-confirm-dialog').classList.add('hidden');
    pending = null;
    $('save-dialog').classList.remove('hidden');
    render();
    $('save-slot-save').focus();
  });
  $('save-confirm-submit').addEventListener('click', submit);
  $('save-slot-grid').addEventListener('click', (event) => {
    const card = event.target.closest('[data-slot-id]');
    if (!card) return;
    selectedId = Number(card.dataset.slotId);
    $('save-slot-message').textContent = '';
    render();
    $('save-slot-grid').querySelector(`[data-slot-id="${selectedId}"]`)?.focus();
  });
  $('save-slot-use').addEventListener('click', () => {
    try {
      if (PRESETS[selectedId]) {
        state = copyPresetToSlot(selectedId, context.profile);
        selectedId = state.activeId;
        context.setActiveProfile(state.slots[state.activeId - 1].profile);
        $('save-slot-message').textContent =
          `预设已复制到 ${String(state.activeId).padStart(2, '0')} 号并设为当前存档。`;
      } else {
        state = activateSaveSlot(selectedId, context.profile);
        context.setActiveProfile(state.slots[state.activeId - 1].profile);
        $('save-slot-message').textContent =
          `已切换到 ${String(state.activeId).padStart(2, '0')} 号存档。`;
      }
      render();
    } catch (error) {
      $('save-slot-message').textContent = error.message;
    }
  });
  $('save-slot-save').addEventListener('click', () => confirm('save'));
  $('save-slot-delete').addEventListener('click', () => confirm('delete'));

  function isOpen() {
    return (
      !$('save-dialog').classList.contains('hidden') ||
      !$('save-confirm-dialog').classList.contains('hidden')
    );
  }

  // Capture modal keys before the game's input layer turns Tab into the help shortcut.
  window.addEventListener(
    'keydown',
    (event) => {
      if (!isOpen()) return;
      const dialog = !$('save-confirm-dialog').classList.contains('hidden')
        ? $('save-confirm-dialog')
        : $('save-dialog');
      if (event.code === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        back();
      } else if (event.code === 'Tab') {
        event.preventDefault();
        event.stopImmediatePropagation();
        const controls = [...dialog.querySelectorAll('button:not(:disabled)')];
        const current = controls.indexOf(document.activeElement);
        const next = (current + (event.shiftKey ? -1 : 1) + controls.length) % controls.length;
        controls[next]?.focus();
      } else if (dialog.id === 'save-dialog' && event.code.startsWith('Arrow')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 };
        selectedId = Math.max(1, Math.min(20, selectedId + offsets[event.code]));
        render();
        $('save-slot-grid').querySelector(`[data-slot-id="${selectedId}"]`)?.focus();
      } else if (dialog.id === 'save-dialog' && event.code === 'Delete') {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!$('save-slot-delete').disabled) confirm('delete');
      }
    },
    true,
  );
  return { open, close, back, render, isOpen };
}
