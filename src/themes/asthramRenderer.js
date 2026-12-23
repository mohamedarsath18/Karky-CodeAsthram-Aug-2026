import * as Blockly from 'blockly';

const RENDERER_NAME = 'asthram';

/**
 * Custom modern architectural constant provider extending Blockly's Thrasos renderer
 * (eliminating legacy 2012 Geras beveled edges) while preserving lean structural proportions:
 * crisp 10px corners, smooth bezier puzzle notches, breathable paddings, and frosted pill fields.
 */
class AsthramConstantProvider extends Blockly.blockRendering.ConstantProvider {
  constructor() {
    super();

    this.CORNER_RADIUS = 10;
    this.NO_PADDING = 0;
    this.SMALL_PADDING = 5;
    this.MEDIUM_PADDING = 9;
    this.MEDIUM_LARGE_PADDING = 13;
    this.LARGE_PADDING = 17;

    this.MIN_BLOCK_HEIGHT = 36;
    this.TOP_ROW_MIN_HEIGHT = 12;
    this.TOP_ROW_PRECEDES_STATEMENT_MIN_HEIGHT = 12;
    this.BOTTOM_ROW_MIN_HEIGHT = 12;
    this.BOTTOM_ROW_AFTER_STATEMENT_MIN_HEIGHT = 12;

    this.NOTCH_WIDTH = 18;
    this.NOTCH_HEIGHT = 5;
    this.NOTCH_OFFSET_LEFT = 16;
    this.STATEMENT_INPUT_PADDING_LEFT = 22;
    this.EMPTY_STATEMENT_INPUT_HEIGHT = 28;
    this.BETWEEN_STATEMENT_PADDING_Y = 7;

    this.TAB_WIDTH = 7;
    this.TAB_HEIGHT = 16;
    this.TAB_OFFSET_FROM_TOP = 8;

    this.EMPTY_INLINE_INPUT_PADDING = 14;
    this.EMPTY_INLINE_INPUT_HEIGHT = 26;
    this.EXTERNAL_VALUE_INPUT_PADDING = 6;
    this.TALL_INPUT_FIELD_OFFSET_Y = 6;

    this.FIELD_TEXT_FONTSIZE = 12.5;
    this.FIELD_TEXT_FONTWEIGHT = '600';
    this.FIELD_TEXT_HEIGHT = 18;
    this.FIELD_BORDER_RECT_RADIUS = 9;
    this.FIELD_BORDER_RECT_HEIGHT = 22;
    this.FIELD_BORDER_RECT_X_PADDING = 7;
    this.FIELD_BORDER_RECT_Y_PADDING = 3;
    this.FIELD_DROPDOWN_BORDER_RECT_HEIGHT = 22;
    this.FIELD_DROPDOWN_NO_BORDER_RECT_SHADOW = true;
    this.FIELD_TEXTINPUT_BOX_SHADOW = false;
    this.FIELD_BORDER_RECT_COLOUR = 'rgba(255, 255, 255, 0.94)';
  }

  /**
   * Smooth sine-curve saddle notch (left-to-right & right-to-left) replacing sharp polygon teeth.
   */
  makeNotch() {
    const width = 18;
    const height = 5;
    return {
      type: this.SHAPES.NOTCH,
      width,
      height,
      pathLeft: ' c 3.5,0 4.5,5 7.5,5 h 3 c 3,0 4,-5 7.5,-5 ',
      pathRight: ' c -3.5,0 -4.5,5 -7.5,5 h -3 c -3,0 -4,-5 -7.5,-5 ',
    };
  }

  /**
   * Soft geometric interlocking tab for inline value blocks.
   */
  makePuzzleTab() {
    const width = 7;
    const height = 16;
    return {
      type: this.SHAPES.PUZZLE_TAB,
      width,
      height,
      pathDown: ' c 0,5.5 -7,-1.5 -7,8 s 7,2.5 7,8 ',
      pathUp: ' c 0,-5.5 -7,1.5 -7,-8 s 7,-2.5 7,-8 ',
    };
  }
}

/**
 * Lean modern satin-card Blockly renderer (`asthram`) registered once on module load.
 */
export class AsthramRenderer extends Blockly.thrasos.Renderer {
  constructor(name = RENDERER_NAME) {
    super(name);
  }

  makeConstants_() {
    return new AsthramConstantProvider();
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
