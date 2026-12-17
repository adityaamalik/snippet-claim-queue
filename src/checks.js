const MAX_LINE_LENGTH = 100;

function runChecks(code) {
  const warnings = [];
  code.split('\n').forEach((line, i) => {
    const at = `line ${i + 1}`;
    if (line.length > MAX_LINE_LENGTH) warnings.push(`${at}: longer than ${MAX_LINE_LENGTH} characters`);
    if (/console\.log\(/.test(line)) warnings.push(`${at}: leftover console.log`);
    if (/(\/\/|\/\*|#).*\b(TODO|FIXME)\b/.test(line)) warnings.push(`${at}: TODO comment`);
  });
  return warnings;
}

module.exports = { runChecks };
