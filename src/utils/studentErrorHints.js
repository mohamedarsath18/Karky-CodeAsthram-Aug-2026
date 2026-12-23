/**
 * Translates raw compiler/runtime tracebacks into calm, student-friendly 1-line action hints
 * shown cleanly above detailed diagnostics.
 */
export function getStudentErrorHint(rawError = '', language = 'python') {
  const msg = String(rawError || '');
  if (!msg) return '';

  if (/TimeoutError|Timed out after/i.test(msg)) {
    return 'Tip: Your loop may be repeating forever. Check your exit condition or click Stop.';
  }
  if (/Cannot find symbol\s+"([^"]+)"/i.test(msg)) {
    const [, sym] = msg.match(/Cannot find symbol\s+"([^"]+)"/i) || [];
    return `Tip: "${sym}" hasn't been created yet — add a variable block for "${sym}" above this line.`;
  }
  if (/NameError:\s+name\s+'([^']+)'/i.test(msg) || /([A-Za-z_]\w*)\s+is not defined/i.test(msg)) {
    const m = msg.match(/name\s+'([^']+)'/i) || msg.match(/([A-Za-z_]\w*)\s+is not defined/i);
    return `Tip: Create or assign "${m?.[1] || 'the variable'}" before using it here.`;
  }
  if (/ZeroDivisionError|divide by zero|Infinity/i.test(msg)) {
    return 'Tip: You are dividing by zero — check that your divisor number or variable is not 0.';
  }
  if (/IndexOutOfBounds|IndexError|RangeError:\s*Index/i.test(msg)) {
    return 'Tip: That list index is outside the valid range (items start at position 0).';
  }
  if (/TypeError|Unsupported operand/i.test(msg)) {
    return 'Tip: You might be mixing text with a number — try converting one with String / Number / int.';
  }
  if (/SyntaxError|IndentationError|Unexpected token/i.test(msg)) {
    return `Tip: One of the ${language === 'javascript' ? 'JavaScript' : language === 'java' ? 'Java' : 'Python'} blocks has an empty slot or missing value.`;
  }
  return '';
}
