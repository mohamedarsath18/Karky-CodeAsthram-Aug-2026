
// SECTION 2: UNIVERSAL FUNDAMENTALS (Multi-language compatible)
// These modules work across Python, Java, and JavaScript
export const UNIVERSAL_MODULES = [
  {
    name: "Text",
    themeKey: "essentials",
    blocks: [
      { "type": "text_literal" },
      { "type": "text_multiline" },
      { "type": "text_concat" },
      { "type": "text_format" },
      { "type": "text_length" },
      { "type": "text_substring" },
      { "type": "text_search" },
      { "type": "text_transform" },
      { "type": "text_split_join" },
      { "type": "text_replace" },
      { "type": "text_html_transform" },
      { "type": "text_is_empty" },
      { "type": "text_newline" },
      { "type": "text_tab" },
      { "type": "text_print" },
      { "type": "text_print_fstring" },
    ],
  },
  {
    name: "Math",
    themeKey: "essentials",
    blocks: [
      { type: "essentials_num_literal" },
      { type: "essentials_num_arithmetic" },
      { type: "essentials_num_neg" },
      { type: "essentials_num_abs" },
      { type: "essentials_num_round" },
      { type: "essentials_num_clamp" },
      { type: "essentials_num_compare" },
      { type: "essentials_num_min" },
      { type: "essentials_num_max" },
      { type: "essentials_num_rand_int" },
      { type: "essentials_num_rand_float" },
      { type: "essentials_expr_group" },
      { type: "math_single" },
      { type: "math_ops_multi" },
      { type: "control_math_stats" },
      { type: "control_decimal_create" },
      { type: "control_fraction_create" },
      { type: "control_complex_create" },
      { type: "control_accumulate" },
    ],
  },
  {
    name: "Logic",
    themeKey: "essentials",
    blocks: [
      { type: "essentials_bool_true" },
      { type: "essentials_bool_false" },
      { type: "essentials_logic_and" },
      { type: "essentials_logic_or" },
      { type: "essentials_logic_not" },
      { type: "essentials_compare" },
      { type: "essentials_in_operator" },
      { type: "essentials_not_in_operator" },
      { type: "essentials_ternary" },
      { type: "essentials_assert" },
    ],
  },
  {
    name: "Loops",
    themeKey: "control_computation",
    blocks: [
      { type: "controls_repeat_ext" },
      { type: "controls_whileUntil" },
      { type: "controls_for" },
      { type: "controls_forEach" },
      { type: "controls_flow_statements" },
      { type: "control_for_indexed" },
      { type: "control_for_zip" },
      { type: "control_flow_break_continue" },
      { type: "control_while_true_inline" },
    ],
  },
  {
    name: "If/Else",
    themeKey: "control_computation",
    blocks: [
      { type: "if_block" },
      { type: "control_match" },
      { type: "control_condition_expr" },
      { type: "control_logical_combine" },
      { type: "control_if_truthy" },
      { type: "control_if_main" },
      { type: "control_pass_simple" }
    ],
  },
  {
    name: "Functions",
    themeKey: "control_computation",
    blocks: [
      { type: "essentials_function_def" },
      { type: "procedures_callnoreturn" },
      { type: "procedures_callreturn" },
      { type: "control_lambda_expr" },
      { type: "control_partial_apply" },
      { type: "control_function_decorator" },
      { type: "control_function_docstring" },
      { type: "functions_callable" },
      { type: "control_return" }
    ],
  },
  {
    name: "Sorting",
    themeKey: "essentials",
    blocks: [
      { type: "sorted_block" },
      { type: "list_sort_block" },
      { type: "key_builder_block" },
      { type: "multi_key_sort_block" },
      { type: "reverse_view_block" },
      { type: "argsort_helper_block" },
      { type: "stable_sort_info_block" },
      { type: "sorting_master_block" },
      { type: "reverse_toggle_block" },
      { type: "key_dict_item_block" },
      { type: "heapq_select_block" }
    ],
  },
  {
    name: "Lists",
    themeKey: "essentials",
    blocks: [
      { type: "essentials_list_create" },
      { type: "essentials_list_from_range" },
      { type: "essentials_list_length" },
      { type: "essentials_list_get" },
      { type: "essentials_list_set" },
      { type: "essentials_list_statements" },
      { type: "essentials_list_expressions" },
      { type: "essentials_list_index_of" },
      { type: "essentials_list_slice" },
      { type: "essentials_list_sort" },
      { type: "essentials_list_reverse" },
      { type: "essentials_list_map" },
      { type: "essentials_list_filter" },
      { type: "essentials_list_reduce" },
      { type: "essentials_list_flatten" },
      { type: "essentials_list_unique" },
      { type: "essentials_list_chunk" },
      { type: "essentials_list_enumerate" },
      { type: "lists_shuffle_in_place" },
    ],
  },
  {
    name: "Dictionaries",
    themeKey: "essentials",
    blocks: [
      { type: "essentials_dict_create" },
      { type: "essentials_dict_statements" },
      { type: "essentials_dict_expressions" },
      { type: "essentials_dict_update" },
      { type: "essentials_dict_merge_shallow" },
      { type: "essentials_dict_deep_merge" },
      { type: "essentials_dict_get_nested" },
      { type: "essentials_registry_register" },
      { type: "essentials_registry_call" },
    ],
  },
  {
    name: "Sets",
    themeKey: "essentials",
    blocks: [
      { type: "essentials_set_create" },
      { type: "essentials_set_add" },
      { type: "essentials_set_remove" },
      { type: "essentials_set_union" },
      { type: "essentials_set_intersection" },
      { type: "essentials_set_difference" },
      { type: "essentials_set_symmetric_difference" },
      { type: "essentials_set_contains" },
      { type: "essentials_set_is_subset" },
      { type: "essentials_set_is_superset" },
    ],
  },
  {
    name: "Scope & Types",
    themeKey: "essentials",
    blocks: [
      { type: "essentials_import_simple" },
      { type: "essentials_scope_keyword" },
      { type: "essentials_var_set" },
      { type: "essentials_var_get" },
      { type: "essentials_var_undefined" },
      { type: "essentials_is_instance" },
      { type: "essentials_type_of" },
      { type: "essentials_cast" },
      { type: "essentials_default_if_none" },
    ],
  },
  {
    name: "Classes",
    themeKey: "essentials",
    blocks: [
      { type: "oop_class" },
      { type: "oop_constructor" },
      { type: "oop_method" },
      { type: "oop_super_init" },
      { type: "oop_super_call" }
    ],
  },
  {
    name: "Files",
    themeKey: "essentials",
    blocks: [
      { type: "essentials_log_info" },
      { type: "essentials_log_warn" },
      { type: "essentials_log_error" },
      { type: "essentials_safe_input" },
      { type: "essentials_input_raw" },
      { type: "essentials_logging_basic_config" },
    ],
  },
  {
    name: "Tools",
    themeKey: "control_computation",
    blocks: [
      { type: "control_try_except" },
      { type: "control_try_except_finally" },
      { type: "control_try_except_else_finally" },
      { type: "control_raise_exception" },
      { type: "iterators_yield" },
      { type: "iterators_yield_from" },
      { type: "iterators_generator_function" },
      { type: "iterators_safe_next" },
      { type: "iterators_generator_expression" },
    ],
  },
]; // End of UNIVERSAL_MODULES

// SECTION 3: LANGUAGE-SPECIFIC MODULES
// PYTHON-SPECIFIC MODULES (Library-dependent, Python only)
export const PYTHON_MODULES = [
  {
    name: "Graphics",
    themeKey: "python_graphics",
    blocks: [
      { type: "graphics_turtle_create" },
      { type: "graphics_turtle_forward" },
      { type: "graphics_turtle_backward" },
      { type: "graphics_turtle_right" },
      { type: "graphics_turtle_left" },
      { type: "graphics_turtle_penup" },
      { type: "graphics_turtle_pendown" },
      { type: "graphics_turtle_done" }
    ],
  },
  // === PYTHON-SPECIFIC LANGUAGE FEATURES ===

  // Comprehensions - Python only
  {
    name: "Comprehensions",
    themeKey: "control_computation",
    blocks: [
      { type: "control_list_comp" },
      { type: "control_dict_comp" },
      { type: "control_dict_zip_comp" },
      { type: "control_set_comp" },
      { type: "control_gen_expr" }
    ],
  },
  // Tuples - Python only
  {
    name: "Tuples",
    themeKey: "essentials",
    blocks: [
      { type: "essentials_tuple_create" },
      { type: "essentials_tuple_from_list" },
      { type: "essentials_tuple_to_list" },
      { type: "essentials_tuple_unpack" },
      { type: "essentials_namedtuple_define" },
      { type: "essentials_dataclass_stub" },
      { type: "tuples_count" },
      { type: "tuples_index" },
    ],
  },

  // === ESSENTIAL PYTHON LIBRARIES FOR STUDENTS ===

  // Pandas - Data Analysis (essential blocks for students)
  {
    name: "Pandas",
    themeKey: "python_pandas",
    blocks: [
      { type: "pandas_io_format_transfer" },
      { type: "pandas_structure_factory" },
      { type: "dataframe_peek" },
      { type: "dataframe_property_or_metadata" },
      { type: "dataframe_data_selector" },
      { type: "pandas_sort_values" },
      { type: "pandas_groupby" },
      { type: "dataframe_simple_statistic" },
      { type: "pandas_plot" },
    ],
  },
  // NumPy - Numerical Computing
  {
    name: "NumPy",
    themeKey: "python_numpy",
    blocks: [
      { type: "numpy_array" },
      { type: "numpy_arange" },
      { type: "numpy_reshape" },
      { type: "numpy_zeros" },
      { type: "numpy_ones" },
      { type: "numpy_concatenate" },
      { type: "numpy_sum" },
      { type: "numpy_mean" },
      { type: "numpy_std" },
      { type: "numpy_dot" },
    ],
  },
  // Matplotlib - Data Visualization
  {
    name: "Matplotlib",
    themeKey: "python_matplotlib",
    blocks: [
      { type: "matplotlib_plot" },
      { type: "matplotlib_scatter" },
      { type: "matplotlib_bar" },
      { type: "matplotlib_hist" },
      { type: "matplotlib_pie" },
      { type: "matplotlib_show" },
      { type: "matplotlib_title" },
      { type: "matplotlib_xlabel" },
      { type: "matplotlib_ylabel" },
      { type: "matplotlib_legend" },
      { type: "matplotlib_savefig" },
    ],
  },
  // Scikit-learn - Machine Learning (basics for students)
  {
    name: "Scikit-learn",
    themeKey: "python_sklearn",
    blocks: [
      { type: "sklearn_train_test_split" },
      { type: "sklearn_standard_scaler" },
      { type: "sklearn_random_forest_classifier" },
      { type: "sklearn_logistic_regression" },
      { type: "sklearn_linear_regression" },
      { type: "sklearn_accuracy_score" },
      { type: "sklearn_confusion_matrix" },
      { type: "sklearn_mean_squared_error" },
    ],
  },
  // Requests - HTTP/Web (for API learning)
  {
    name: "Requests",
    themeKey: "python_requests",
    blocks: [
      { type: "requests_get" },
      { type: "http_request_simple" }, // Alternative simple request block
    ],
  },
];

// JAVA-SPECIFIC MODULES
// JAVA-SPECIFIC MODULES
export const JAVA_MODULES = [
  {
    name: "Variables & Types",
    themeKey: "java_basics",
    blocks: [
      { type: "java_var_declare" },
      { type: "java_var_assign" },
      { type: "java_primitive_type" },
      { type: "java_type_cast" },
      { type: "java_constant" },
      { type: "essentials_import_simple" },
      { type: "essentials_var_set" },
      { type: "essentials_var_get" },
      { type: "essentials_cast" },
      { type: "essentials_type_of" },
      { type: "essentials_is_instance" },
    ],
  },
  {
    name: "Control & Loops",
    themeKey: "java_control",
    blocks: [
      { type: "java_if_else" },
      { type: "java_for_loop" },
      { type: "java_foreach" },
      { type: "java_do_while" },
      { type: "java_break_continue" },
      { type: "controls_if" },
      { type: "controls_whileUntil" },
      { type: "controls_for" },
      { type: "controls_forEach" },
      { type: "controls_flow_statements" },
      { type: "control_switch" },
      { type: "control_while_true_inline" },
    ],
  },
  {
    name: "Methods & Functions",
    themeKey: "java_methods",
    blocks: [
      { type: "java_method_def" },
      { type: "essentials_function_def" },
      { type: "procedures_callnoreturn" },
      { type: "procedures_callreturn" },
      { type: "control_return" },
    ],
  },
  {
    name: "Arrays & Lists",
    themeKey: "java_collections",
    blocks: [
      { type: "java_array_create" },
      { type: "java_array_get_set" },
      { type: "java_array_length" },
      { type: "java_arraylist_create" },
      { type: "java_arraylist_add" },
      { type: "java_arraylist_get" },
      { type: "java_arraylist_size" },
      { type: "essentials_list_create" },
      { type: "essentials_list_length" },
      { type: "essentials_list_get" },
      { type: "essentials_list_set" },
      { type: "essentials_list_statements" },
      { type: "essentials_list_expressions" },
    ],
  },
  {
    name: "Maps & Sets",
    themeKey: "java_maps",
    blocks: [
      { type: "java_hashmap_create" },
      { type: "java_hashmap_put" },
      { type: "java_hashmap_get" },
      { type: "java_hashset_create" },
      { type: "java_hashset_add" },
      { type: "essentials_dict_create" },
      { type: "essentials_dict_statements" },
      { type: "essentials_dict_expressions" },
      { type: "essentials_dict_update" },
      { type: "essentials_set_create" },
      { type: "essentials_set_add" },
    ],
  },
  {
    name: "OOP & Classes",
    themeKey: "java_oop",
    blocks: [
      { type: "java_class_define" },
      { type: "java_field_define" },
      { type: "java_instantiate" },
      { type: "oop_class" },
      { type: "oop_constructor" },
      { type: "oop_method" },
      { type: "oop_super_init" },
      { type: "oop_super_call" },
    ],
  },
  {
    name: "I/O & System",
    themeKey: "java_io",
    blocks: [
      { type: "java_print" },
      { type: "java_printf" },
      { type: "java_scanner_init" },
      { type: "java_scanner_read" },
      { type: "text_print" },
      { type: "essentials_log_info" },
      { type: "essentials_safe_input" },
    ],
  },
  {
    name: "Exceptions & Utilities",
    themeKey: "java_exceptions",
    blocks: [
      { type: "java_try_catch" },
      { type: "java_throw" },
      { type: "java_math_pow" },
      { type: "java_math_sqrt" },
      { type: "java_string_contains" },
      { type: "java_string_split" },
      { type: "control_try_except" },
      { type: "control_try_except_finally" },
      { type: "control_raise_exception" },
      { type: "math_single" },
      { type: "math_ops_multi" },
      { type: "text_length" },
      { type: "text_substring" },
      { type: "text_replace" },
    ],
  },
];

// JAVASCRIPT-SPECIFIC MODULES
export const JAVASCRIPT_MODULES = [
  {
    name: "Variables & Types",
    themeKey: "js_basics",
    blocks: [
      { type: "js_var_let" },
      { type: "js_var_const" },
      { type: "js_var_assign" },
      { type: "js_typeof" },
      { type: "js_type_convert" },
      { type: "essentials_var_set" },
      { type: "essentials_var_get" },
      { type: "essentials_type_of" },
    ],
  },
  {
    name: "Operators & Logic",
    themeKey: "js_operators",
    blocks: [
      { type: "js_math_arithmetic" },
      { type: "js_logic_compare" },
      { type: "js_logic_operation" },
      { type: "js_nullish_coalescing" },
      { type: "js_optional_chaining" },
      { type: "essentials_num_arithmetic" },
      { type: "essentials_num_compare" },
      { type: "logic_compare" },
      { type: "logic_operation" },
      { type: "logic_negate" },
      { type: "logic_ternary" },
    ],
  },
  {
    name: "Control & Loops",
    themeKey: "js_control",
    blocks: [
      { type: "js_if_else" },
      { type: "js_switch" },
      { type: "js_for_loop" },
      { type: "js_for_of" },
      { type: "js_for_in" },
      { type: "js_while" },
      { type: "js_break_continue" },
      { type: "controls_if" },
      { type: "controls_whileUntil" },
      { type: "controls_for" },
      { type: "controls_forEach" },
      { type: "controls_flow_statements" },
      { type: "control_switch" },
    ],
  },
  {
    name: "Functions & Scope",
    themeKey: "js_functions",
    blocks: [
      { type: "js_function_decl" },
      { type: "js_arrow_function" },
      { type: "js_function_call" },
      { type: "js_return" },
      { type: "essentials_function_def" },
      { type: "procedures_callnoreturn" },
      { type: "procedures_callreturn" },
      { type: "control_return" },
    ],
  },
  {
    name: "Arrays & Methods",
    themeKey: "js_arrays",
    blocks: [
      { type: "js_array_create" },
      { type: "js_array_push_pop" },
      { type: "js_array_get_set" },
      { type: "js_array_length" },
      { type: "js_array_map_filter" },
      { type: "js_array_includes" },
      { type: "essentials_list_create" },
      { type: "essentials_list_length" },
      { type: "essentials_list_get" },
      { type: "essentials_list_set" },
    ],
  },
  {
    name: "Objects & JSON",
    themeKey: "js_objects",
    blocks: [
      { type: "js_object_create" },
      { type: "js_object_get_set" },
      { type: "js_json_stringify" },
      { type: "js_json_parse" },
      { type: "essentials_dict_create" },
      { type: "essentials_dict_statements" },
      { type: "essentials_dict_expressions" },
    ],
  },
  {
    name: "Maps & Sets",
    themeKey: "js_maps",
    blocks: [
      { type: "js_map_create" },
      { type: "js_map_set_get" },
      { type: "js_set_create" },
      { type: "js_set_add_has" },
      { type: "essentials_set_create" },
      { type: "essentials_set_add" },
    ],
  },
  {
    name: "OOP & Classes",
    themeKey: "js_classes",
    blocks: [
      { type: "js_class_define" },
      { type: "js_constructor" },
      { type: "js_class_method" },
      { type: "js_instantiate" },
      { type: "js_class_extends" },
      { type: "oop_class" },
      { type: "oop_constructor" },
      { type: "oop_method" },
    ],
  },
  {
    name: "Console & I/O",
    themeKey: "js_io",
    blocks: [
      { type: "js_console_log" },
      { type: "js_console_error" },
      { type: "js_prompt_input" },
      { type: "js_alert" },
      { type: "text_print" },
      { type: "essentials_safe_input" },
    ],
  },
  {
    name: "Async & Exceptions",
    themeKey: "js_async",
    blocks: [
      { type: "js_try_catch" },
      { type: "js_throw_error" },
      { type: "js_async_func" },
      { type: "js_await" },
      { type: "control_try_except" },
      { type: "control_try_except_finally" },
    ],
  },
];

// Visual Stage & Puzzle Sensor modules available in Core Visual mode across languages
export const STAGE_PLAYGROUND_MODULES = [
  {
    name: "Stage & Turtle",
    themeKey: "python_graphics",
    blocks: [
      { type: "turtle_move_turn" },
      { type: "turtle_goto" },
      { type: "turtle_home" },
      { type: "turtle_pen_control" },
      { type: "turtle_pen_color" },
      { type: "turtle_pen_size" },
      { type: "turtle_begin_fill" },
      { type: "turtle_end_fill" },
      { type: "turtle_clearscreen" },
      { type: "stage_play_note" },
      { type: "stage_rest" },
      { type: "stage_say" },
      { type: "stage_metric" },
    ],
  },
  {
    name: "Sensors & Maze",
    themeKey: "essentials",
    blocks: [
      { type: "stage_move_forward" },
      { type: "stage_turn" },
      { type: "stage_path_check" },
      { type: "stage_at_goal" },
      { type: "stage_heading" },
      { type: "stage_has_item" },
      { type: "stage_coord" },
    ],
  },
];

export const CORE_UNIVERSAL_MODULE_NAMES = new Set([
  "Text",
  "Math",
  "Logic",
  "Loops",
  "If/Else",
  "Functions",
  "Lists",
]);

export const CORE_LANGUAGE_MODULE_NAMES = {
  python: new Set(),
  javascript: new Set([
    "Variables & Types",
    "Operators & Logic",
    "Control & Loops",
    "Functions & Scope",
    "Arrays & Methods",
    "Console & I/O",
  ]),
  java: new Set([
    "Variables & Types",
    "Control & Loops",
    "Methods & Functions",
    "Arrays & Lists",
    "I/O & System",
  ]),
};

// Backwards compatibility: Combine all modules for theme
export const FUNDAMENTAL_MODULES = [
  ...UNIVERSAL_MODULES,
  ...STAGE_PLAYGROUND_MODULES,
  ...PYTHON_MODULES,
  ...JAVA_MODULES,
  ...JAVASCRIPT_MODULES,
];

// For the theme: wrap each module as a suite with one module inside
export const SUITES = FUNDAMENTAL_MODULES.map(module => ({
  name: module.name,
  themeKey: module.themeKey,
  modules: [module] // Wrap the module in an array so theme can iterate
}));



