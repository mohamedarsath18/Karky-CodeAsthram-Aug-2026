// Core Visual Studio initializer: loads essentials, core Python, Stage, Turtle & Matplotlib synchronously.
// Pro ML/Enterprise libraries, Java, and JavaScript load on demand via lazyModuleLoader.js.
import './field-shims.js';
import './essentials/text.js';
import './essentials/numbers.js';
import './essentials/lists.js';
import './essentials/tuples.js';
import './essentials/sets.js';
import './essentials/dicts.js';
import './essentials/variables.js';
import './essentials/logic.js';
import './essentials/logging.js';
import './essentials/definitions.js';
import './essentials/mutators.js';
import './essentials/tooltips.js';
import './essentials/list_operations.js';
import './essentials/dict_operations.js';
import './essentials/imports.js';
import './essentials/oop_extended.js';
import './essentials/builtin_methods.js';
import './essentials/special_blocks.js';

import './data_structures/sequences.js';
import './data_structures/mappings.js';
import './data_structures/records.js';
import './data_structures/immutable.js';
import './data_structures/registry.js';

import './essentials/sorting.js';
import '../generators/python/sorting.js';

import './control_computation/conditionals.js';
import './control_computation/loops.js';
import './control_computation/functions.js';
import './control_computation/comprehensions.js';
import './control_computation/adv_math.js';
import './control_computation/error_handling.js';

import './text_localization/core_text.js';
import './text_localization/regex.js';
import './text_localization/templating.js';
import './text_localization/i18n.js';
import './text_localization/text_utils.js';

import './io_formats/file_system.js';
import './io_formats/data_formats.js';
import './io_formats/streams.js';
import './io_formats/serialization.js';

import './matplotlib/blocks.js';

import './core_fundamentals/builtins.js';
import './core_fundamentals/definitions.js';
import './strings_text_processing/definitions.js';
import './math_numeric/definitions.js';
import './control_flow_logic/assert.js';
import './control_flow_logic/definitions.js';
import './variables_basic_types/definitions.js';
import './lists_sequences/definitions.js';
import './tuples_structs/definitions.js';
import './dicts_maps/definitions.js';
import './loops_iteration/definitions.js';
import './functions_callables/definitions.js';
import './iterators_generators/definitions.js';
import './filesystem_io/definitions.js';
import './collections/definitions.js';
import './datetime/definitions.js';
import '../generators/python/builtins.js';
import './re/definitions.js';
import '../generators/python/text.js';
import '../generators/python/variables.js';
import '../generators/python/system.js';

import './system/os.js';
import './system/sys.js';
import './system/io.js';
import './system/pathlib.js';
import './graphics/turtle.js';

import '../generators/python/oop.js';
import './essentials/oop.js';

import './turtle/blocks.js';
import '../generators/python/turtle.js';
import './stage_blocks.js';
import '../generators/python/stage.js';
import './essentials/unified_blocks.js';
import '../generators/python/unified.js';

import * as Blockly from 'blockly/core';
import { FieldMultilineInput } from '@blockly/field-multilineinput';

Blockly.fieldRegistry.register('field_multilineinput', FieldMultilineInput);

export const initializeAllModules = () => {
  // Core modules initialized via static imports above
};
