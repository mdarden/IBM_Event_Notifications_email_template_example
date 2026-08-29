const fs = require('fs');
const path = require('path');

const [, , templatePath, dataPath, outPath] = process.argv;

function fail(msg, hint) {
  console.error(`\n  ${msg}`);
  if (hint) console.error(`  → ${hint}`);
  console.error('');
  process.exit(1);
}

if (!templatePath || !dataPath || !outPath) {
  fail('Usage: node render.js <template.html> <data.json> <out.html>', 'Try: npm run preview');
}

let Handlebars;
try {
  Handlebars = require('handlebars');
} catch {
  fail("Can't find the 'handlebars' package.", 'Run: npm install handlebars');
}

if (!fs.existsSync(templatePath)) {
  fail(
    `No compiled template at '${templatePath}'.`,
    'Run "npm run build" first — preview fills the compiled HTML, not the .mjml source.'
  );
}
if (!fs.existsSync(dataPath)) {
  fail(`No data file at '${dataPath}'.`, 'sample-data.json belongs at the project root.');
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });

let data;
try {
  data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
} catch (err) {
  fail(`'${dataPath}' is not valid JSON: ${err.message}`);
}

// Handlebars escapes {{ }} output by default, so a helper emitting markup must
// return a SafeString — otherwise the tags arrive as visible &lt;br /&gt;.
// The input is escaped first so the data itself still can't inject HTML.
Handlebars.registerHelper('newlineToBr', (value) => {
  const escaped = Handlebars.Utils.escapeExpression(String(value == null ? '' : value));
  return new Handlebars.SafeString(escaped.replace(/\r?\n/g, '<br />'));
});

let html;
try {
  // strict:true throws on any missing property — the equivalent of Liquid's
  // strictVariables. Without it, missing values render as empty strings.
  const template = Handlebars.compile(fs.readFileSync(templatePath, 'utf8'), { strict: true });
  html = template(data);
} catch (err) {
  fail(
    `Render failed: ${err.message}`,
    'A missing value? strict mode is on, so every token must exist in the data.'
  );
}

fs.writeFileSync(outPath, html);

const leftover = html.match(/\{\{[^}]*\}\}/g) || [];

console.log(`rendered -> ${outPath} (${Buffer.byteLength(html)} bytes)`);
if (leftover.length) {
  fail(`Unresolved tokens: ${leftover.join(', ')}`, 'Add them to your data file.');
}
console.log('OK: no unresolved tokens');
