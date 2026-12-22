// src/plugins/custom-toolbox/CustomCollapsibleCategory.js
import * as Blockly from 'blockly';

export class CustomCollapsibleCategory extends Blockly.CollapsibleToolboxCategory {
  /** @override */
  createDom_() {
    super.createDom_();

    this.rowDiv_.classList.add('custom-category-row');

    const iconContainer = document.createElement('div');
    iconContainer.classList.add('custom-category-icon-container');

    const iconBar1 = document.createElement('div');
    iconBar1.classList.add('custom-category-icon-bar', 'bar1');
    const iconBar2 = document.createElement('div');
    iconBar2.classList.add('custom-category-icon-bar', 'bar2');

    iconContainer.appendChild(iconBar1);
    iconContainer.appendChild(iconBar2);

    const defaultIcon = this.rowDiv_.querySelector('.blocklyTreeIcon');
    if (defaultIcon) {
      defaultIcon.style.display = 'none';
      this.rowDiv_.insertBefore(iconContainer, this.label_.nextSibling);
    }

    return this.rowDiv_;
  }

  /** @override */
  setSelected(isSelected) {
    super.setSelected(isSelected);
    const iconContainer = this.rowDiv_.querySelector('.custom-category-icon-container');
    if (!iconContainer) return;
    if (isSelected) {
      iconContainer.classList.add('is-open');
      // Only scroll within the vertical toolbox scroller itself — never trigger ancestor scrollIntoView
      const toolboxScroller = this.rowDiv_.closest('.blocklyToolbox, .blocklyToolboxDiv');
      if (toolboxScroller) {
        const rowTop = this.rowDiv_.offsetTop;
        const rowBottom = rowTop + this.rowDiv_.offsetHeight;
        const viewTop = toolboxScroller.scrollTop;
        const viewBottom = viewTop + toolboxScroller.clientHeight;
        if (rowTop < viewTop + 8) {
          toolboxScroller.scrollTop = Math.max(0, rowTop - 12);
        } else if (rowBottom > viewBottom - 8) {
          toolboxScroller.scrollTop = rowBottom - toolboxScroller.clientHeight + 12;
        }
      }
    } else {
      iconContainer.classList.remove('is-open');
    }
  }
}

Blockly.registry.register(
  Blockly.registry.Type.TOOLBOX_ITEM,
  'custom_collapsible_category',
  CustomCollapsibleCategory
);
