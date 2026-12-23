import * as BlocklyNs from 'blockly/core';

export function resolveBlockly(ns = BlocklyNs) {
  if (ns && ns.Extensions) return ns;
  const nested = Object.values(ns || {}).find((v) => v && typeof v === 'object' && v.Extensions);
  return nested || ns;
}

const Blockly = resolveBlockly(BlocklyNs);

/**
 * Registers a synchronous FieldDropdown validator-driven shape extension
 * so toggling dropdown modes immediately shows/hides dependent block inputs
 * across UI edits, XML/JSON restore, and headless tests.
 */
export function registerDropdownShapeExtension(extName, fieldName, onUpdate) {
  if (Blockly.Extensions.isRegistered(extName)) {
    Blockly.Extensions.unregister(extName);
  }
  Blockly.Extensions.register(extName, function () {
    const field = this.getField(fieldName);
    const apply = (val) => {
      onUpdate.call(this, val ?? field?.getValue());
      if (this.rendered) this.render();
    };
    if (field) {
      field.setValidator((newVal) => {
        apply(newVal);
        return newVal;
      });
    }
    apply(field?.getValue());
  });
}
