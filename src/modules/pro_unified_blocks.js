import { registerDropdownShapeExtension, resolveBlockly } from './essentials/dropdownShapeHelper.js';

const Blockly = resolveBlockly();

function registerProShapeExtension(extName, fieldName, onUpdate) {
  return registerDropdownShapeExtension(extName, fieldName, onUpdate);
}

registerProShapeExtension('matplotlib_chart_draw_shape', 'KIND', function (kind) {
  const yIn = this.getInput('Y');
  const binsIn = this.getInput('BINS');
  const labelsIn = this.getInput('LABELS');
  if (yIn) yIn.setVisible(kind === 'LINE' || kind === 'SCATTER' || kind === 'BAR');
  if (binsIn) binsIn.setVisible(kind === 'HIST');
  if (labelsIn) labelsIn.setVisible(kind === 'PIE');
});

registerProShapeExtension('matplotlib_chart_setup_shape', 'OPTION', function (opt) {
  const valIn = this.getInput('VALUE');
  if (valIn) valIn.setVisible(opt !== 'LEGEND' && opt !== 'GRID_ON');
});

registerProShapeExtension('matplotlib_chart_action_shape', 'ACTION', function (act) {
  const pathIn = this.getInput('PATH');
  if (pathIn) pathIn.setVisible(act === 'SAVE');
});

registerProShapeExtension('numpy_combine_arrays_shape', 'MODE', function (mode) {
  const axisIn = this.getInput('AXIS');
  if (axisIn) axisIn.setVisible(mode === 'CONCAT');
});

registerProShapeExtension('sklearn_model_create_shape', 'MODEL', function (model) {
  const estIn = this.getInput('ESTIMATORS');
  if (estIn) estIn.setVisible(model === 'RF');
});

Blockly.defineBlocksWithJsonArray([
  {
    type: 'matplotlib_chart_draw',
    message0: 'plot %1 x/data %2 y/vals %3 bins %4 labels %5',
    args0: [
      {
        type: 'field_dropdown',
        name: 'KIND',
        options: [
          ['line chart', 'LINE'],
          ['scatter plot', 'SCATTER'],
          ['bar chart', 'BAR'],
          ['histogram', 'HIST'],
          ['pie chart', 'PIE'],
        ],
      },
      { type: 'input_value', name: 'X' },
      { type: 'input_value', name: 'Y' },
      { type: 'input_value', name: 'BINS', check: 'Number' },
      { type: 'input_value', name: 'LABELS' },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    style: 'list_blocks',
    extensions: ['matplotlib_chart_draw_shape'],
    tooltip: 'Plot a line, scatter, bar, histogram, or pie chart using Matplotlib.',
  },
  {
    type: 'matplotlib_chart_setup',
    message0: 'chart %1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'OPTION',
        options: [
          ['set title', 'TITLE'],
          ['set x-axis label', 'XLABEL'],
          ['set y-axis label', 'YLABEL'],
          ['show legend', 'LEGEND'],
          ['enable grid', 'GRID_ON'],
        ],
      },
    ],
    message1: '%1',
    args1: [{ type: 'input_value', name: 'VALUE', check: 'String' }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    style: 'list_blocks',
    extensions: ['matplotlib_chart_setup_shape'],
    tooltip: 'Configure Matplotlib titles, axis labels, legend, or grid lines.',
  },
  {
    type: 'matplotlib_chart_action',
    message0: '%1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'ACTION',
        options: [
          ['show plot', 'SHOW'],
          ['save figure to', 'SAVE'],
        ],
      },
    ],
    message1: '%1',
    args1: [{ type: 'input_value', name: 'PATH', check: 'String' }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    style: 'list_blocks',
    extensions: ['matplotlib_chart_action_shape'],
    tooltip: 'Display the active chart or save it to a file.',
  },
  {
    type: 'numpy_fill_array',
    message0: 'numpy %1 array with shape %2',
    args0: [
      {
        type: 'field_dropdown',
        name: 'FILL',
        options: [
          ['zeros', 'ZEROS'],
          ['ones', 'ONES'],
        ],
      },
      { type: 'input_value', name: 'SHAPE' },
    ],
    inputsInline: true,
    output: 'Array',
    style: 'math_blocks',
    tooltip: 'Create a NumPy array filled with zeros or ones.',
  },
  {
    type: 'numpy_stat',
    message0: 'numpy %1 of %2',
    args0: [
      {
        type: 'field_dropdown',
        name: 'OP',
        options: [
          ['sum', 'SUM'],
          ['mean', 'MEAN'],
          ['std dev', 'STD'],
          ['min', 'MIN'],
          ['max', 'MAX'],
        ],
      },
      { type: 'input_value', name: 'ARRAY', check: 'Array' },
    ],
    inputsInline: true,
    output: 'Number',
    style: 'math_blocks',
    tooltip: 'Compute sum, mean, standard deviation, min, or max of a NumPy array.',
  },
  {
    type: 'numpy_combine_arrays',
    message0: 'combine numpy arrays %1 %2',
    args0: [
      { type: 'input_value', name: 'ARRAYS', check: 'Array' },
      {
        type: 'field_dropdown',
        name: 'MODE',
        options: [
          ['concatenate along', 'CONCAT'],
          ['stack vertically', 'VSTACK'],
          ['stack horizontally', 'HSTACK'],
        ],
      },
    ],
    message1: 'axis %1',
    args1: [{ type: 'input_value', name: 'AXIS', check: 'Number' }],
    inputsInline: true,
    output: 'Array',
    style: 'math_blocks',
    extensions: ['numpy_combine_arrays_shape'],
    tooltip: 'Concatenate or stack NumPy arrays vertically or horizontally.',
  },
  {
    type: 'sklearn_model_create',
    message0: 'ML %1',
    args0: [
      {
        type: 'field_dropdown',
        name: 'MODEL',
        options: [
          ['Linear Regression', 'LINEAR'],
          ['Logistic Regression', 'LOGISTIC'],
          ['Random Forest Classifier', 'RF'],
          ['Standard Scaler', 'SCALER'],
        ],
      },
    ],
    message1: 'estimators %1',
    args1: [{ type: 'input_value', name: 'ESTIMATORS', check: 'Number' }],
    inputsInline: true,
    output: null,
    style: 'math_blocks',
    extensions: ['sklearn_model_create_shape'],
    tooltip: 'Instantiate a Scikit-learn estimator or preprocessing scaler.',
  },
  {
    type: 'sklearn_evaluate_metric',
    message0: 'evaluate %1 y_true %2 y_pred %3',
    args0: [
      {
        type: 'field_dropdown',
        name: 'METRIC',
        options: [
          ['accuracy score', 'ACCURACY'],
          ['confusion matrix', 'CONFUSION'],
          ['mean squared error', 'MSE'],
        ],
      },
      { type: 'input_value', name: 'Y_TRUE' },
      { type: 'input_value', name: 'Y_PRED' },
    ],
    inputsInline: true,
    output: null,
    style: 'math_blocks',
    tooltip: 'Evaluate a model using classification or regression metrics.',
  },
]);
