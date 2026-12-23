import { pythonGenerator as Python } from 'blockly/python';

function addPyImport(stmt) {
  if (typeof Python.addImport === 'function') {
    Python.addImport(stmt);
  } else {
    Python.definitions_ = Python.definitions_ || Object.create(null);
    Python.definitions_[`import_${stmt.replace(/\W+/g, '_')}`] = stmt;
  }
}

Python.forBlock['essentials_bool_literal'] = function (block) {
  return [block.getFieldValue('BOOL') === 'FALSE' ? 'False' : 'True', Python.ORDER_ATOMIC];
};

Python.forBlock['essentials_in_check'] = function (block) {
  const a = Python.valueToCode(block, 'A', Python.ORDER_RELATIONAL) || 'None';
  const op = block.getFieldValue('OP') === 'NOT_IN' ? 'not in' : 'in';
  const b = Python.valueToCode(block, 'B', Python.ORDER_RELATIONAL) || '[]';
  return [`${a} ${op} ${b}`, Python.ORDER_RELATIONAL];
};

Python.forBlock['essentials_num_minmax'] = function (block) {
  const fn = block.getFieldValue('OP') === 'MAX' ? 'max' : 'min';
  const a = Python.valueToCode(block, 'A', Python.ORDER_NONE) || '0';
  const b = Python.valueToCode(block, 'B', Python.ORDER_NONE) || '0';
  return [`${fn}(${a}, ${b})`, Python.ORDER_FUNCTION_CALL];
};

Python.forBlock['essentials_num_random'] = function (block) {
  addPyImport('import random');
  if (block.getFieldValue('MODE') === 'FLOAT') {
    return ['random.random()', Python.ORDER_FUNCTION_CALL];
  }
  const a = Python.valueToCode(block, 'A', Python.ORDER_NONE) || '1';
  const b = Python.valueToCode(block, 'B', Python.ORDER_NONE) || '10';
  return [`random.randint(${a}, ${b})`, Python.ORDER_FUNCTION_CALL];
};

Python.forBlock['essentials_math_unary'] = function (block) {
  const op = block.getFieldValue('OP') || 'ABS';
  const num = Python.valueToCode(block, 'NUM', Python.ORDER_NONE) || '0';
  switch (op) {
    case 'NEG':
      return [`-${num}`, Python.ORDER_UNARY_SIGN];
    case 'ABS':
      return [`abs(${num})`, Python.ORDER_FUNCTION_CALL];
    case 'ROUND':
      return [`round(${num})`, Python.ORDER_FUNCTION_CALL];
    case 'FLOOR':
      addPyImport('import math');
      return [`math.floor(${num})`, Python.ORDER_FUNCTION_CALL];
    case 'CEIL':
      addPyImport('import math');
      return [`math.ceil(${num})`, Python.ORDER_FUNCTION_CALL];
    case 'SQRT':
      addPyImport('import math');
      return [`math.sqrt(${num})`, Python.ORDER_FUNCTION_CALL];
    default:
      return [`abs(${num})`, Python.ORDER_FUNCTION_CALL];
  }
};

Python.forBlock['essentials_math_special'] = function (block) {
  const kind = block.getFieldValue('KIND') || 'DECIMAL';
  if (kind === 'FRACTION') {
    addPyImport('from fractions import Fraction');
    const num = Python.valueToCode(block, 'NUM', Python.ORDER_NONE) || '1';
    const den = Python.valueToCode(block, 'DEN', Python.ORDER_NONE) || '2';
    return [`Fraction(${num}, ${den})`, Python.ORDER_FUNCTION_CALL];
  }
  if (kind === 'COMPLEX') {
    const r = Python.valueToCode(block, 'REAL', Python.ORDER_NONE) || '0';
    const i = Python.valueToCode(block, 'IMAG', Python.ORDER_NONE) || '1';
    return [`complex(${r}, ${i})`, Python.ORDER_FUNCTION_CALL];
  }
  addPyImport('from decimal import Decimal');
  const v = Python.valueToCode(block, 'VALUE', Python.ORDER_NONE) || "'0'";
  return [`Decimal(str(${v}))`, Python.ORDER_FUNCTION_CALL];
};

Python.forBlock['text_escape_char'] = function (block) {
  return [block.getFieldValue('CHAR') === 'TAB' ? "'\\t'" : "'\\n'", Python.ORDER_ATOMIC];
};

Python.forBlock['essentials_log'] = function (block) {
  addPyImport('import logging');
  const level = (block.getFieldValue('LEVEL') || 'INFO').toLowerCase();
  const msg = Python.valueToCode(block, 'MESSAGE', Python.ORDER_NONE) || "''";
  const fn = ['info', 'warning', 'error', 'debug'].includes(level) ? level : 'info';
  return `logging.${fn}(${msg})\n`;
};

Python.forBlock['essentials_list_op'] = function (block) {
  const op = block.getFieldValue('OP') || 'LENGTH';
  const list = Python.valueToCode(block, 'LIST', Python.ORDER_NONE) || '[]';
  switch (op) {
    case 'LENGTH':
      return [`len(${list})`, Python.ORDER_FUNCTION_CALL];
    case 'REVERSE':
      return [`list(reversed(${list}))`, Python.ORDER_FUNCTION_CALL];
    case 'UNIQUE':
      return [`list(dict.fromkeys(${list}))`, Python.ORDER_FUNCTION_CALL];
    case 'FLATTEN': {
      const sub = Python.nameDB_.getDistinctName('_sub', 'VARIABLE');
      const el = Python.nameDB_.getDistinctName('_el', 'VARIABLE');
      return [`[${el} for ${sub} in ${list} for ${el} in ${sub}]`, Python.ORDER_ATOMIC];
    }
    default:
      return [`len(${list})`, Python.ORDER_FUNCTION_CALL];
  }
};

Python.forBlock['essentials_set_op'] = function (block) {
  const s1 = Python.valueToCode(block, 'SET1', Python.ORDER_RELATIONAL) || 'set()';
  const s2 = Python.valueToCode(block, 'SET2', Python.ORDER_RELATIONAL) || 'set()';
  const opMap = { UNION: '|', INTERSECTION: '&', DIFF: '-', SYM_DIFF: '^' };
  const sym = opMap[block.getFieldValue('OP')] || '|';
  return [`(${s1} ${sym} ${s2})`, Python.ORDER_RELATIONAL];
};

Python.forBlock['essentials_set_check'] = function (block) {
  const a = Python.valueToCode(block, 'A', Python.ORDER_RELATIONAL) || 'None';
  const b = Python.valueToCode(block, 'B', Python.ORDER_RELATIONAL) || 'set()';
  const op = block.getFieldValue('OP') || 'CONTAINS';
  if (op === 'SUBSET') return [`${a}.issubset(${b})`, Python.ORDER_FUNCTION_CALL];
  if (op === 'SUPERSET') return [`${a}.issuperset(${b})`, Python.ORDER_FUNCTION_CALL];
  return [`${a} in ${b}`, Python.ORDER_RELATIONAL];
};

Python.forBlock['essentials_set_mutate'] = function (block) {
  const s = Python.valueToCode(block, 'SET', Python.ORDER_MEMBER) || 'set()';
  const item = Python.valueToCode(block, 'ITEM', Python.ORDER_NONE) || 'None';
  const method = block.getFieldValue('OP') === 'REMOVE' ? 'discard' : 'add';
  return `${s}.${method}(${item})\n`;
};

// Pro unified generators
Python.forBlock['matplotlib_chart_draw'] = function (block) {
  addPyImport('import matplotlib.pyplot as plt');
  const kind = block.getFieldValue('KIND') || 'LINE';
  const x = Python.valueToCode(block, 'X', Python.ORDER_NONE) || '[]';
  const y = Python.valueToCode(block, 'Y', Python.ORDER_NONE) || '[]';
  const bins = Python.valueToCode(block, 'BINS', Python.ORDER_NONE) || '10';
  const labels = Python.valueToCode(block, 'LABELS', Python.ORDER_NONE) || 'None';
  switch (kind) {
    case 'SCATTER':
      return `plt.scatter(${x}, ${y})\n`;
    case 'BAR':
      return `plt.bar(${x}, ${y})\n`;
    case 'HIST':
      return `plt.hist(${x}, bins=${bins})\n`;
    case 'PIE':
      return `plt.pie(${x}, labels=${labels})\n`;
    default:
      return `plt.plot(${x}, ${y})\n`;
  }
};

Python.forBlock['matplotlib_chart_setup'] = function (block) {
  addPyImport('import matplotlib.pyplot as plt');
  const opt = block.getFieldValue('OPTION') || 'TITLE';
  const val = Python.valueToCode(block, 'VALUE', Python.ORDER_NONE) || "''";
  if (opt === 'LEGEND') return 'plt.legend()\n';
  if (opt === 'GRID_ON') return 'plt.grid(True)\n';
  if (opt === 'XLABEL') return `plt.xlabel(${val})\n`;
  if (opt === 'YLABEL') return `plt.ylabel(${val})\n`;
  return `plt.title(${val})\n`;
};

Python.forBlock['matplotlib_chart_action'] = function (block) {
  addPyImport('import matplotlib.pyplot as plt');
  if (block.getFieldValue('ACTION') === 'SAVE') {
    const p = Python.valueToCode(block, 'PATH', Python.ORDER_NONE) || "'chart.png'";
    return `plt.savefig(${p})\n`;
  }
  return 'plt.show()\n';
};

Python.forBlock['numpy_fill_array'] = function (block) {
  addPyImport('import numpy as np');
  const fn = block.getFieldValue('FILL') === 'ONES' ? 'ones' : 'zeros';
  const shape = Python.valueToCode(block, 'SHAPE', Python.ORDER_NONE) || '(3, 3)';
  return [`np.${fn}(${shape})`, Python.ORDER_FUNCTION_CALL];
};

Python.forBlock['numpy_stat'] = function (block) {
  addPyImport('import numpy as np');
  const opMap = { SUM: 'sum', MEAN: 'mean', STD: 'std', MIN: 'min', MAX: 'max' };
  const fn = opMap[block.getFieldValue('OP')] || 'sum';
  const arr = Python.valueToCode(block, 'ARRAY', Python.ORDER_NONE) || 'np.array([])';
  return [`np.${fn}(${arr})`, Python.ORDER_FUNCTION_CALL];
};

Python.forBlock['numpy_combine_arrays'] = function (block) {
  addPyImport('import numpy as np');
  const arrays = Python.valueToCode(block, 'ARRAYS', Python.ORDER_NONE) || '[]';
  const mode = block.getFieldValue('MODE') || 'CONCAT';
  if (mode === 'VSTACK') return [`np.vstack(${arrays})`, Python.ORDER_FUNCTION_CALL];
  if (mode === 'HSTACK') return [`np.hstack(${arrays})`, Python.ORDER_FUNCTION_CALL];
  const axis = Python.valueToCode(block, 'AXIS', Python.ORDER_NONE) || '0';
  return [`np.concatenate(${arrays}, axis=${axis})`, Python.ORDER_FUNCTION_CALL];
};

Python.forBlock['sklearn_model_create'] = function (block) {
  const model = block.getFieldValue('MODEL') || 'LINEAR';
  if (model === 'SCALER') {
    addPyImport('from sklearn.preprocessing import StandardScaler');
    return ['StandardScaler()', Python.ORDER_FUNCTION_CALL];
  }
  if (model === 'LOGISTIC') {
    addPyImport('from sklearn.linear_model import LogisticRegression');
    return ['LogisticRegression()', Python.ORDER_FUNCTION_CALL];
  }
  if (model === 'RF') {
    addPyImport('from sklearn.ensemble import RandomForestClassifier');
    const est = Python.valueToCode(block, 'ESTIMATORS', Python.ORDER_NONE) || '100';
    return [`RandomForestClassifier(n_estimators=${est})`, Python.ORDER_FUNCTION_CALL];
  }
  addPyImport('from sklearn.linear_model import LinearRegression');
  return ['LinearRegression()', Python.ORDER_FUNCTION_CALL];
};

Python.forBlock['sklearn_evaluate_metric'] = function (block) {
  const metric = block.getFieldValue('METRIC') || 'ACCURACY';
  const yTrue = Python.valueToCode(block, 'Y_TRUE', Python.ORDER_NONE) || '[]';
  const yPred = Python.valueToCode(block, 'Y_PRED', Python.ORDER_NONE) || '[]';
  if (metric === 'CONFUSION') {
    addPyImport('from sklearn.metrics import confusion_matrix');
    return [`confusion_matrix(${yTrue}, ${yPred})`, Python.ORDER_FUNCTION_CALL];
  }
  if (metric === 'MSE') {
    addPyImport('from sklearn.metrics import mean_squared_error');
    return [`mean_squared_error(${yTrue}, ${yPred})`, Python.ORDER_FUNCTION_CALL];
  }
  addPyImport('from sklearn.metrics import accuracy_score');
  return [`accuracy_score(${yTrue}, ${yPred})`, Python.ORDER_FUNCTION_CALL];
};
