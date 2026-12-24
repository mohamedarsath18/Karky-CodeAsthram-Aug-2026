import * as Blockly from 'blockly';
import { mixHexColors } from '../utils/colorUtils.js';

const RENDERER_NAME = 'asthram';

/**
 * Tailored constant provider grounded in Blockly's sculpted Geras architecture:
 * crisp 5px corners, geometric interlocking notches and puzzle tabs, compact row rhythm,
 * and structured 4px-radius field chips instead of oversized rounded pills.
 */
class AsthramConstantProvider extends Blockly.geras.ConstantProvider {
  constructor() {
    super();

    this.CORNER_RADIUS = 5;
    this.NO_PADDING = 0;
    this.SMALL_PADDING = 4;
    this.MEDIUM_PADDING = 7;
    this.MEDIUM_LARGE_PADDING = 10;
    this.LARGE_PADDING = 13;

    this.MIN_BLOCK_HEIGHT = 28;
    this.TOP_ROW_MIN_HEIGHT = 6;
    this.TOP_ROW_PRECEDES_STATEMENT_MIN_HEIGHT = 10;
    this.BOTTOM_ROW_MIN_HEIGHT = 6;
    this.BOTTOM_ROW_AFTER_STATEMENT_MIN_HEIGHT = 10;

    this.NOTCH_WIDTH = 15;
    this.NOTCH_HEIGHT = 4;
    this.NOTCH_OFFSET_LEFT = 15;
    this.STATEMENT_INPUT_NOTCH_OFFSET = 15;
    this.STATEMENT_INPUT_PADDING_LEFT = 20;
    this.EMPTY_STATEMENT_INPUT_HEIGHT = 24;
    this.BETWEEN_STATEMENT_PADDING_Y = 5;

    this.TAB_WIDTH = 8;
    this.TAB_HEIGHT = 15;
    this.TAB_OFFSET_FROM_TOP = 6;
    this.TAB_VERTICAL_OVERLAP = 2.5;

    this.EMPTY_INLINE_INPUT_PADDING = 14;
    this.EMPTY_INLINE_INPUT_HEIGHT = 24;
    this.EXTERNAL_VALUE_INPUT_PADDING = 4;
    this.TALL_INPUT_FIELD_OFFSET_Y = 5;

    this.DARK_PATH_OFFSET = 1.25;

    this.FIELD_TEXT_FONTSIZE = 11.5;
    this.FIELD_TEXT_FONTWEIGHT = '600';
    this.FIELD_TEXT_HEIGHT = 16;
    this.FIELD_BORDER_RECT_RADIUS = 4;
    this.FIELD_BORDER_RECT_HEIGHT = 19;
    this.FIELD_BORDER_RECT_X_PADDING = 6;
    this.FIELD_BORDER_RECT_Y_PADDING = 3;
    this.FIELD_DROPDOWN_BORDER_RECT_HEIGHT = 19;
    this.FIELD_DROPDOWN_NO_BORDER_RECT_SHADOW = true;
    this.FIELD_TEXTINPUT_BOX_SHADOW = false;
    this.FIELD_BORDER_RECT_COLOUR = 'rgba(255, 255, 255, 0.94)';
  }
}

class AsthramHighlightConstantProvider extends Blockly.geras.HighlightConstantProvider {
  constructor(constants) {
    super(constants);
    this.OFFSET = 0.5;
  }
}

/**
 * Custom 3-layer path object painting a crisp specular top-left rim (colourTertiary)
 * and a slate-tinted bottom-right architectural lip (colourDark) around every block.
 */
class AsthramPathObject extends Blockly.geras.PathObject {
  setStyle(style) {
    super.setStyle(style);
    if (style?.colourPrimary) {
      this.colourDark = mixHexColors(style.colourPrimary, '#0F172A', 0.28);
    }
  }

  _resolveShadowOwner(block) {
    let cursor = block?.getParent?.() || block?.getSurroundParent?.() || null;
    let guard = 0;
    while (cursor && cursor.isShadow?.() && guard < 12) {
      cursor = cursor.getParent?.() || cursor.getSurroundParent?.() || null;
      guard += 1;
    }
    return cursor && !cursor.isShadow?.() ? cursor : null;
  }

  applyColour(block) {
    super.applyColour(block);
    if (block.isShadow?.()) {
      const owner = this._resolveShadowOwner(block);
      const ownerPrimary =
        owner?.style?.colourPrimary ||
        (typeof owner?.getColour === 'function' ? owner.getColour() : null);
      const shadowFill =
        owner?.style?.colourSecondary ||
        (ownerPrimary ? mixHexColors(ownerPrimary, '#FFFFFF', 0.22) : this.style?.colourSecondary);
      if (shadowFill) {
        this.svgPath.setAttribute('fill', shadowFill);
        this.svgPathDark?.setAttribute('fill', mixHexColors(shadowFill, '#0F172A', 0.14));
      }
      this.svgPathLight.style.display = 'none';
      return;
    }

    this.svgPathLight.style.display = '';
    this.svgPathDark.style.display = '';
    this.svgPathLight.setAttribute('stroke', this.style.colourTertiary || 'rgba(255, 255, 255, 0.4)');
    this.svgPathDark.setAttribute('fill', this.colourDark || this.style.colourPrimary);

    if (!this._propagatingShadows && typeof block.getChildren === 'function') {
      this._propagatingShadows = true;
      try {
        const queue = [...block.getChildren(false)];
        while (queue.length) {
          const child = queue.shift();
          if (child?.isShadow?.()) {
            child.applyColour?.();
            if (typeof child.getChildren === 'function') {
              queue.push(...child.getChildren(false));
            }
          }
        }
      } finally {
        this._propagatingShadows = false;
      }
    }
  }
}

/**
 * Sculpted modern architectural Blockly renderer (`asthram`) built on Geras geometry.
 */
export class AsthramRenderer extends Blockly.geras.Renderer {
  constructor(name = RENDERER_NAME) {
    super(name);
  }

  makeConstants_() {
    return new AsthramConstantProvider();
  }

  makeHighlightConstants_() {
    return new AsthramHighlightConstantProvider(this.getConstants());
  }

  makePathObject(root, style) {
    return new AsthramPathObject(root, style, this.getConstants());
  }
}

let registered = false;

export function registerAsthramRenderer() {
  if (registered) return RENDERER_NAME;
  try {
    Blockly.blockRendering.unregister?.(RENDERER_NAME);
  } catch {
    // Not previously registered
  }
  Blockly.blockRendering.register(RENDERER_NAME, AsthramRenderer);
  registered = true;
  return RENDERER_NAME;
}

registerAsthramRenderer();

export { RENDERER_NAME as ASTHRAM_RENDERER_NAME };
