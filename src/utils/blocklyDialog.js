/**
 * Modern native <dialog> overrides for Blockly v13 (`setAlert`, `setConfirm`, `setPrompt`),
 * replacing unstyled browser/OS popups with Glass Horizon top-layer accessible dialogs.
 */

function deriveDialogTitle(kind, message = '') {
  const lower = String(message || '').toLowerCase();
  if (kind === 'prompt') {
    if (lower.includes('rename')) return 'Rename Variable';
    if (lower.includes('variable')) return 'Create Variable';
    return 'Enter Value';
  }
  if (kind === 'confirm') {
    if (lower.includes('delete') || lower.includes('remove')) return 'Confirm Removal';
    return 'Confirm Action';
  }
  return 'Workspace Notice';
}

function attachLightDismissFallback(dialogEl) {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  const isOutside = (e) => {
    const rect = dialogEl.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };
  let pressedOutside = false;
  dialogEl.addEventListener('pointerdown', (e) => {
    pressedOutside = isOutside(e);
  });
  dialogEl.addEventListener('pointerup', (e) => {
    if (pressedOutside && isOutside(e)) {
      dialogEl.returnValue = '';
      dialogEl.close();
    }
  });
}

function openModernBlocklyDialog({ kind, message, defaultValue = '' }, onResolve) {
  if (typeof document === 'undefined' || typeof HTMLDialogElement === 'undefined') {
    if (kind === 'prompt' && typeof window !== 'undefined' && typeof window.prompt === 'function') {
      onResolve?.(window.prompt(message, defaultValue));
    } else if (kind === 'confirm' && typeof window !== 'undefined' && typeof window.confirm === 'function') {
      onResolve?.(window.confirm(message));
    } else if (kind === 'alert' && typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert(message);
      onResolve?.();
    } else {
      onResolve?.(kind === 'prompt' ? null : kind === 'confirm' ? false : undefined);
    }
    return;
  }

  // Ensure any stale Blockly dialog node is closed and removed cleanly
  document.querySelectorAll('dialog.blockly-modern-dialog').forEach((existing) => {
    try {
      existing.close();
    } catch {
      // ignore if not open
    }
    existing.remove();
  });

  const dialog = document.createElement('dialog');
  dialog.className = 'native-modal-dialog blockly-modern-dialog';
  dialog.setAttribute('closedby', 'any');

  const titleId = `ca-blockly-dialog-${Math.random().toString(36).slice(2, 9)}`;
  dialog.setAttribute('aria-labelledby', titleId);

  const form = document.createElement('form');
  form.method = 'dialog';
  form.className = 'blockly-dialog-form';

  const header = document.createElement('div');
  header.className = 'blockly-dialog-header';

  const titleEl = document.createElement('h1');
  titleEl.id = titleId;
  titleEl.className = 'blockly-dialog-title';
  titleEl.textContent = deriveDialogTitle(kind, message);
  header.appendChild(titleEl);

  const msgEl = document.createElement('p');
  msgEl.className = 'blockly-dialog-message';
  msgEl.textContent = String(message || '');

  form.appendChild(header);
  form.appendChild(msgEl);

  let inputEl = null;
  if (kind === 'prompt') {
    const inputWrap = document.createElement('div');
    inputWrap.className = 'blockly-dialog-field';

    inputEl = document.createElement('input');
    inputEl.type = 'text';
    inputEl.className = 'blockly-dialog-input';
    inputEl.value = String(defaultValue ?? '');
    inputEl.placeholder = String(message || '').toLowerCase().includes('variable')
      ? 'e.g. score, player_name, total_items'
      : 'Enter a value...';
    inputEl.setAttribute('aria-label', String(message || titleEl.textContent));
    inputEl.autofocus = true;
    inputEl.autocomplete = 'off';
    inputWrap.appendChild(inputEl);
    form.appendChild(inputWrap);
  }

  const actions = document.createElement('div');
  actions.className = 'blockly-dialog-actions';

  if (kind !== 'alert') {
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'blockly-dialog-btn secondary';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', () => {
      try {
        dialog.close('cancel');
      } catch {
        dialog.remove();
      }
    });
    if (kind === 'confirm') {
      cancelBtn.autofocus = true;
    }
    actions.appendChild(cancelBtn);
  }

  const okBtn = document.createElement('button');
  okBtn.type = 'submit';
  okBtn.value = 'ok';
  okBtn.className = `blockly-dialog-btn ${kind === 'confirm' ? 'danger' : 'primary'}`;
  okBtn.textContent = kind === 'confirm' ? 'Confirm' : kind === 'prompt' ? 'Create' : 'Got it';
  if (kind === 'prompt' && String(message || '').toLowerCase().includes('rename')) {
    okBtn.textContent = 'Rename';
  }
  if (kind === 'alert') {
    okBtn.autofocus = true;
  }
  actions.appendChild(okBtn);

  form.appendChild(actions);
  dialog.appendChild(form);
  attachLightDismissFallback(dialog);

  let settled = false;
  dialog.addEventListener('close', () => {
    if (settled) return;
    settled = true;
    const outcome = dialog.returnValue || '';
    dialog.returnValue = '';
    const entered = inputEl ? inputEl.value : '';
    dialog.remove();

    if (kind === 'prompt') {
      onResolve?.(outcome === 'ok' ? entered : null);
    } else if (kind === 'confirm') {
      onResolve?.(outcome === 'ok');
    } else {
      onResolve?.();
    }
  });

  document.body.appendChild(dialog);
  dialog.showModal();

  if (inputEl) {
    requestAnimationFrame(() => {
      inputEl.focus();
      inputEl.select();
    });
  }
}

/**
 * Installs modern Glass Horizon dialogs onto a Blockly instance (`Blockly.dialog`).
 * @param {typeof import('blockly/core')} BlocklyNS
 * @returns {boolean}
 */
export function installBlocklyModernDialogs(BlocklyNS) {
  const dlg = BlocklyNS?.dialog;
  if (!dlg || typeof dlg.setPrompt !== 'function') return false;

  dlg.setAlert((message, callback) => {
    openModernBlocklyDialog({ kind: 'alert', message }, callback);
  });

  dlg.setConfirm((message, callback) => {
    openModernBlocklyDialog({ kind: 'confirm', message }, callback);
  });

  dlg.setPrompt((message, defaultValue, callback) => {
    openModernBlocklyDialog({ kind: 'prompt', message, defaultValue }, callback);
  });

  return true;
}
