import { resolveCategorySpec } from './categoryPalette.js';
import {
  UNIVERSAL_MODULES,
  PYTHON_MODULES,
  JAVA_MODULES,
  JAVASCRIPT_MODULES,
  STAGE_PLAYGROUND_MODULES,
} from '../toolbox/suites.js';

const EXPLICIT_BLOCK_OVERRIDES = {
  // Variables & Types
  variables_get: 'variable_blocks',
  variables_set: 'variable_blocks',
  variables_get_dynamic: 'variable_blocks',
  variables_set_dynamic: 'variable_blocks',
  math_change: 'variable_blocks',
  essentials_var_set: 'variable_blocks',
  essentials_var_get: 'variable_blocks',
  essentials_var_undefined: 'variable_blocks',
  essentials_import_simple: 'variable_blocks',
  essentials_scope_keyword: 'variable_blocks',
  essentials_is_instance: 'variable_blocks',
  essentials_type_of: 'variable_blocks',
  essentials_cast: 'variable_blocks',
  essentials_default_if_none: 'variable_blocks',
  essentials_type_as_string: 'variable_blocks',
  essentials_is_none: 'variable_blocks',
  essentials_is_not_none: 'variable_blocks',
  js_var_let: 'variable_blocks',
  js_var_const: 'variable_blocks',
  js_var_assign: 'variable_blocks',
  js_typeof: 'variable_blocks',
  js_type_convert: 'variable_blocks',
  java_var_declare: 'variable_blocks',
  java_var_assign: 'variable_blocks',
  java_primitive_type: 'variable_blocks',
  java_type_cast: 'variable_blocks',
  java_constant: 'variable_blocks',

  // Text
  text: 'text_blocks',
  text_literal: 'text_blocks',
  text_multiline: 'text_blocks',
  text_concat: 'text_blocks',
  text_concat_item: 'text_blocks',
  text_join: 'text_blocks',
  text_create_join_container: 'text_blocks',
  text_create_join_item: 'text_blocks',
  text_append: 'text_blocks',
  text_format: 'text_blocks',
  text_format_item: 'text_blocks',
  text_format_spec: 'text_blocks',
  text_length: 'text_blocks',
  text_ord: 'text_blocks',
  text_substring: 'text_blocks',
  text_getSubstring: 'text_blocks',
  text_search: 'text_blocks',
  text_transform: 'text_blocks',
  text_split_join: 'text_blocks',
  text_replace: 'text_blocks',
  text_html_transform: 'text_blocks',
  text_is_empty: 'text_blocks',
  text_newline: 'text_blocks',
  text_tab: 'text_blocks',
  text_escape_char: 'text_blocks',
  text_check_type: 'text_blocks',
  text_alignment: 'text_blocks',
  text_partition: 'text_blocks',
  java_string_contains: 'text_blocks',
  java_string_split: 'text_blocks',

  // Console, I/O & Web Requests
  text_print: 'io_blocks',
  text_print_fstring: 'io_blocks',
  text_print_with_newline: 'io_blocks',
  essentials_print: 'io_blocks',
  essentials_print_to_console: 'io_blocks',
  essentials_log: 'io_blocks',
  essentials_log_info: 'io_blocks',
  essentials_log_warn: 'io_blocks',
  essentials_log_error: 'io_blocks',
  essentials_log_custom: 'io_blocks',
  essentials_logging_basic_config: 'io_blocks',
  logging_basic_container: 'io_blocks',
  essentials_safe_input: 'io_blocks',
  essentials_input_raw: 'io_blocks',
  text_prompt_ext: 'io_blocks',
  text_prompt: 'io_blocks',
  js_console_log: 'io_blocks',
  js_console_error: 'io_blocks',
  js_prompt_input: 'io_blocks',
  js_alert: 'io_blocks',
  java_print: 'io_blocks',
  java_printf: 'io_blocks',
  java_scanner_init: 'io_blocks',
  java_scanner_read: 'io_blocks',
  requests_get: 'io_blocks',
  http_request_simple: 'io_blocks',

  // Math, NumPy & Scikit-learn
  math_number: 'math_blocks',
  math_arithmetic: 'math_blocks',
  math_single: 'math_blocks',
  math_trig: 'math_blocks',
  math_constant: 'math_blocks',
  math_round: 'math_blocks',
  math_modulo: 'math_blocks',
  math_constrain: 'math_blocks',
  math_random_int: 'math_blocks',
  math_random_float: 'math_blocks',
  math_ops_multi: 'math_blocks',
  essentials_num_literal: 'math_blocks',
  essentials_num_arithmetic: 'math_blocks',
  essentials_math_unary: 'math_blocks',
  essentials_math_special: 'math_blocks',
  essentials_num_neg: 'math_blocks',
  essentials_num_abs: 'math_blocks',
  essentials_num_round: 'math_blocks',
  essentials_num_clamp: 'math_blocks',
  essentials_num_min: 'math_blocks',
  essentials_num_max: 'math_blocks',
  essentials_num_minmax: 'math_blocks',
  essentials_num_rand_int: 'math_blocks',
  essentials_num_rand_float: 'math_blocks',
  essentials_num_random: 'math_blocks',
  essentials_expr_group: 'math_blocks',
  control_math_stats: 'math_blocks',
  control_decimal_create: 'math_blocks',
  control_fraction_create: 'math_blocks',
  control_complex_create: 'math_blocks',
  control_accumulate: 'math_blocks',
  js_math_arithmetic: 'math_blocks',
  java_math_pow: 'math_blocks',
  java_math_sqrt: 'math_blocks',
  numpy_array: 'math_blocks',
  numpy_arange: 'math_blocks',
  numpy_reshape: 'math_blocks',
  numpy_fill_array: 'math_blocks',
  numpy_zeros: 'math_blocks',
  numpy_ones: 'math_blocks',
  numpy_concatenate: 'math_blocks',
  numpy_combine_arrays: 'math_blocks',
  numpy_sum: 'math_blocks',
  numpy_mean: 'math_blocks',
  numpy_std: 'math_blocks',
  numpy_stat: 'math_blocks',
  numpy_dot: 'math_blocks',
  sklearn_train_test_split: 'math_blocks',
  sklearn_model_create: 'math_blocks',
  sklearn_evaluate_metric: 'math_blocks',
  sklearn_standard_scaler: 'math_blocks',
  sklearn_random_forest_classifier: 'math_blocks',
  sklearn_logistic_regression: 'math_blocks',
  sklearn_linear_regression: 'math_blocks',
  sklearn_accuracy_score: 'math_blocks',
  sklearn_confusion_matrix: 'math_blocks',
  sklearn_mean_squared_error: 'math_blocks',

  // Logic, Decisions & Error Handling
  logic_boolean: 'logic_blocks',
  logic_compare: 'logic_blocks',
  logic_operation: 'logic_blocks',
  logic_negate: 'logic_blocks',
  logic_null: 'logic_blocks',
  logic_ternary: 'logic_blocks',
  math_number_property: 'logic_blocks',
  controls_if: 'logic_blocks',
  controls_ifelse: 'logic_blocks',
  controls_if_if: 'logic_blocks',
  controls_if_elseif: 'logic_blocks',
  controls_if_else: 'logic_blocks',
  if_block: 'logic_blocks',
  control_match: 'logic_blocks',
  control_case: 'logic_blocks',
  control_switch: 'logic_blocks',
  control_condition_expr: 'logic_blocks',
  control_logical_combine: 'logic_blocks',
  control_if_truthy: 'logic_blocks',
  control_if_main: 'logic_blocks',
  control_pass_simple: 'logic_blocks',
  control_try_except: 'logic_blocks',
  control_try_except_finally: 'logic_blocks',
  control_try_except_else_finally: 'logic_blocks',
  control_raise_exception: 'logic_blocks',
  essentials_bool_literal: 'logic_blocks',
  essentials_bool_true: 'logic_blocks',
  essentials_bool_false: 'logic_blocks',
  essentials_logic_and: 'logic_blocks',
  essentials_logic_or: 'logic_blocks',
  essentials_logic_not: 'logic_blocks',
  essentials_compare: 'logic_blocks',
  essentials_num_compare: 'logic_blocks',
  essentials_in_operator: 'logic_blocks',
  essentials_not_in_operator: 'logic_blocks',
  essentials_in_check: 'logic_blocks',
  essentials_ternary: 'logic_blocks',
  essentials_assert: 'logic_blocks',
  js_if_else: 'logic_blocks',
  js_switch: 'logic_blocks',
  js_logic_compare: 'logic_blocks',
  js_logic_operation: 'logic_blocks',
  js_nullish_coalescing: 'logic_blocks',
  js_optional_chaining: 'logic_blocks',
  js_try_catch: 'logic_blocks',
  js_throw_error: 'logic_blocks',
  js_async_func: 'logic_blocks',
  js_await: 'logic_blocks',
  java_if_else: 'logic_blocks',
  java_try_catch: 'logic_blocks',
  java_throw: 'logic_blocks',
  iterators_yield: 'logic_blocks',
  iterators_yield_from: 'logic_blocks',
  iterators_generator_function: 'logic_blocks',
  iterators_safe_next: 'logic_blocks',
  iterators_generator_expression: 'logic_blocks',

  // Loops
  controls_for: 'loop_blocks',
  controls_forEach: 'loop_blocks',
  controls_repeat: 'loop_blocks',
  controls_repeat_ext: 'loop_blocks',
  controls_whileUntil: 'loop_blocks',
  controls_flow_statements: 'loop_blocks',
  control_for_indexed: 'loop_blocks',
  control_for_zip: 'loop_blocks',
  control_flow_break_continue: 'loop_blocks',
  control_while_true_inline: 'loop_blocks',
  js_for_loop: 'loop_blocks',
  js_for_of: 'loop_blocks',
  js_for_in: 'loop_blocks',
  js_while: 'loop_blocks',
  js_break_continue: 'loop_blocks',
  java_for_loop: 'loop_blocks',
  java_foreach: 'loop_blocks',
  java_do_while: 'loop_blocks',
  java_break_continue: 'loop_blocks',

  // Functions & Comprehensions
  procedures_defnoreturn: 'procedure_blocks',
  procedures_defreturn: 'procedure_blocks',
  procedures_callnoreturn: 'procedure_blocks',
  procedures_callreturn: 'procedure_blocks',
  procedures_ifreturn: 'procedure_blocks',
  procedures_mutatorcontainer: 'procedure_blocks',
  procedures_mutatorarg: 'procedure_blocks',
  essentials_function_def: 'procedure_blocks',
  essentials_function_def_container: 'procedure_blocks',
  essentials_function_def_param: 'procedure_blocks',
  control_lambda_expr: 'procedure_blocks',
  control_partial_apply: 'procedure_blocks',
  control_function_decorator: 'procedure_blocks',
  control_function_docstring: 'procedure_blocks',
  control_return: 'procedure_blocks',
  functions_callable: 'procedure_blocks',
  control_list_comp: 'procedure_blocks',
  control_dict_comp: 'procedure_blocks',
  control_dict_zip_comp: 'procedure_blocks',
  control_set_comp: 'procedure_blocks',
  control_gen_expr: 'procedure_blocks',
  js_function_decl: 'procedure_blocks',
  js_arrow_function: 'procedure_blocks',
  js_function_call: 'procedure_blocks',
  js_return: 'procedure_blocks',
  java_method_def: 'procedure_blocks',

  // Lists, Arrays, Tuples, Sorting, Pandas & Matplotlib
  lists_create_with: 'list_blocks',
  lists_create_with_container: 'list_blocks',
  lists_create_with_item: 'list_blocks',
  lists_length: 'list_blocks',
  lists_isEmpty: 'list_blocks',
  lists_indexOf: 'list_blocks',
  lists_getIndex: 'list_blocks',
  lists_setIndex: 'list_blocks',
  lists_range: 'list_blocks',
  essentials_list_op: 'list_blocks',
  sorted_block: 'list_blocks',
  list_sort_block: 'list_blocks',
  sorting_master_block: 'list_blocks',
  reverse_toggle_block: 'list_blocks',
  key_builder_block: 'list_blocks',
  multi_key_sort_block: 'list_blocks',
  reverse_view_block: 'list_blocks',
  argsort_helper_block: 'list_blocks',
  key_dict_item_block: 'list_blocks',
  heapq_select_block: 'list_blocks',
  js_array_create: 'list_blocks',
  js_array_push_pop: 'list_blocks',
  js_array_get_set: 'list_blocks',
  js_array_length: 'list_blocks',
  js_array_map_filter: 'list_blocks',
  js_array_includes: 'list_blocks',
  java_array_create: 'list_blocks',
  java_array_get_set: 'list_blocks',
  java_array_length: 'list_blocks',
  java_arraylist_create: 'list_blocks',
  java_arraylist_add: 'list_blocks',
  java_arraylist_get: 'list_blocks',
  java_arraylist_size: 'list_blocks',
  matplotlib_chart_draw: 'list_blocks',
  matplotlib_chart_setup: 'list_blocks',
  matplotlib_chart_action: 'list_blocks',

  // Dictionaries, Objects, Maps & Sets
  essentials_set_op: 'dict_blocks',
  essentials_set_check: 'dict_blocks',
  essentials_set_mutate: 'dict_blocks',
  js_object_create: 'dict_blocks',
  js_object_get_set: 'dict_blocks',
  js_json_stringify: 'dict_blocks',
  js_json_parse: 'dict_blocks',
  js_map_create: 'dict_blocks',
  js_map_mutate: 'dict_blocks',
  js_map_set_get: 'dict_blocks',
  js_set_create: 'dict_blocks',
  js_set_mutate: 'dict_blocks',
  js_set_add_has: 'dict_blocks',
  java_hashmap_create: 'dict_blocks',
  java_hashmap_put: 'dict_blocks',
  java_hashmap_get: 'dict_blocks',
  java_hashset_create: 'dict_blocks',
  java_hashset_add: 'dict_blocks',

  // Classes & OOP
  oop_class: 'oop_blocks',
  oop_constructor: 'oop_blocks',
  oop_method: 'oop_blocks',
  oop_super_init: 'oop_blocks',
  oop_super_call: 'oop_blocks',
  oop_magic_method: 'oop_blocks',
  js_class_define: 'oop_blocks',
  js_constructor: 'oop_blocks',
  js_class_method: 'oop_blocks',
  js_instantiate: 'oop_blocks',
  js_class_extends: 'oop_blocks',
  java_class_define: 'oop_blocks',
  java_field_define: 'oop_blocks',
  java_instantiate: 'oop_blocks',

  // Stage & Turtle vs Sensors & Maze
  stage_play_note: 'stage_blocks',
  stage_rest: 'stage_blocks',
  stage_say: 'stage_blocks',
  stage_metric: 'stage_blocks',
  stage_move_forward: 'sensor_blocks',
  stage_turn: 'sensor_blocks',
  stage_path_check: 'sensor_blocks',
  stage_at_goal: 'sensor_blocks',
  stage_heading: 'sensor_blocks',
  stage_has_item: 'sensor_blocks',
  stage_coord: 'sensor_blocks',
};

const BLOCK_STYLE_INDEX = new Map(Object.entries(EXPLICIT_BLOCK_OVERRIDES));

for (const mod of [
  ...UNIVERSAL_MODULES,
  ...STAGE_PLAYGROUND_MODULES,
  ...PYTHON_MODULES,
  ...JAVA_MODULES,
  ...JAVASCRIPT_MODULES,
]) {
  const mappedStyle = resolveCategorySpec(mod?.name).style;
  if (!mappedStyle) continue;
  for (const item of mod.blocks || []) {
    if (item?.type && !BLOCK_STYLE_INDEX.has(item.type)) {
      BLOCK_STYLE_INDEX.set(item.type, mappedStyle);
    }
  }
}

const PREFIX_FALLBACKS = [
  [/^(?:core_dataclass|core_enum|oop_|java_class|java_field|java_instantiate|js_class|js_constructor|js_instantiate|enterprise_odoo_)/, 'oop_blocks'],
  [/^(?:variables_|js_var|java_var|java_primitive|java_type_cast|java_constant|js_typeof|js_type_convert|essentials_var|essentials_scope|essentials_cast|essentials_type_of|essentials_is_instance|essentials_import|core_|builtins_|pydantic_)/, 'variable_blocks'],
  [/^(?:text_print|essentials_print|essentials_log|essentials_safe_input|essentials_input|js_console|js_prompt|js_alert|java_print|java_printf|java_scanner|requests_|http_|io_|file_|csv_|filesystem_|system_|pathlib_|os_|sys_|net_|async_http_|argparse_|logging_|monitoring_|serialization_|storage_|db_|sqlite_|beautifulsoup_|automation_)/, 'io_blocks'],
  [/^(?:text|java_string|python_text|i18n_|re_|media_nlp)/, 'text_blocks'],
  [/^(?:math_number_property|python_boolean|logic|if_|js_if|java_if|js_logic|js_switch|js_nullish|js_optional|js_try|js_throw|js_async|js_await|java_try|java_throw|control_if|control_condition|control_logical|control_match|control_case|control_switch|control_try|control_raise|control_pass|control_assert|essentials_bool|essentials_logic|essentials_num_compare|essentials_in|essentials_ternary|essentials_assert|async_|testing_|tools_|unittest_|security_)/, 'logic_blocks'],
  [/^(?:math|python_number|num_|essentials_num|essentials_math|js_math|java_math|numpy_|sklearn_|torch_|tensorflow_|keras_|transformers_|control_math|control_decimal|control_fraction|control_complex|control_accumulate|enterprise_quant_)/, 'math_blocks'],
  [/^(?:controls_|loops_|control_for|control_while|control_loop|control_flow|js_for|js_while|js_break|java_for|java_do_while|java_break|concurrency_|asyncio_|itertools_)/, 'loop_blocks'],
  [/^(?:procedures_|functions_|js_function|js_arrow|js_return|java_method|essentials_function|control_return|control_lambda|control_partial|control_function|control_list_comp|control_dict_comp|control_dict_zip|control_set_comp|control_gen|dict_zip_comp_|fastapi_)/, 'procedure_blocks'],
  [/^(?:data_structures_frozen_list|lists_|list_|tuples_|tuple_|python_list|essentials_list|essentials_tuple|essentials_range|js_array|java_array|collections_|pandas_|matplotlib_|seaborn_|dataframe_|series_|timeseries_|missing_data_|combine_dataframes|validate_property|sorted_|stable_sort_|list_sort|key_|multi_key|reverse_|argsort|sorting_|heapq_)/, 'list_blocks'],
  [/^(?:python_dict|python_key_value|essentials_dict|essentials_set|essentials_registry|dicts_|dict_|set_|data_structures_|datetime_|time_|js_object|js_json|js_map|js_set|java_hashmap|java_hashset|sqlalchemy_|json_)/, 'dict_blocks'],
  [/^(?:turtle_|graphics_|pillow_|cv2_|media_|stage_play|stage_rest|stage_say|stage_metric)/, 'stage_blocks'],
  [/^(?:stage_|enterprise_ros_)/, 'sensor_blocks'],
];

/**
 * Resolves the canonical Glass Horizon blockStyle name matching a block type's category icon.
 */
export function resolveBlockStyleForType(blockType = '') {
  const type = String(blockType || '');
  if (!type) return null;
  if (BLOCK_STYLE_INDEX.has(type)) {
    return BLOCK_STYLE_INDEX.get(type);
  }
  for (const [rx, styleName] of PREFIX_FALLBACKS) {
    if (rx.test(type)) {
      BLOCK_STYLE_INDEX.set(type, styleName);
      return styleName;
    }
  }
  return null;
}

/**
 * Hooks Blockly Workspace.newBlock and BlockSvg.initSvg once so every block —
 * including XML-loaded blocks, toolbox flyout blocks, and mutator sub-blocks —
 * consistently renders its cohesive studio color instead of hardcoded legacy colors.
 */
export function installBlockColorHarmonizer(BlocklyNS) {
  if (!BlocklyNS) return;

  const wsProto = BlocklyNS.Workspace?.prototype;
  if (wsProto && typeof wsProto.newBlock === 'function' && !wsProto.__asthramHarmonized) {
    const origNewBlock = wsProto.newBlock;
    wsProto.newBlock = function (prototypeName, opt_id) {
      const block = origNewBlock.call(this, prototypeName, opt_id);
      const styleName = resolveBlockStyleForType(prototypeName);
      if (styleName && typeof block?.setStyle === 'function') {
        block.setStyle(styleName);
      }
      return block;
    };
    wsProto.__asthramHarmonized = true;
  }

  const blockSvgProto = BlocklyNS.BlockSvg?.prototype;
  if (blockSvgProto && typeof blockSvgProto.initSvg === 'function' && !blockSvgProto.__asthramHarmonized) {
    const origInitSvg = blockSvgProto.initSvg;
    blockSvgProto.initSvg = function () {
      const styleName = resolveBlockStyleForType(this.type);
      if (styleName && typeof this.setStyle === 'function' && this.getStyleName?.() !== styleName) {
        this.setStyle(styleName);
      }
      return origInitSvg.call(this);
    };
    blockSvgProto.__asthramHarmonized = true;
  }
}
