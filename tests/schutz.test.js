const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');

test('Jede App-Seite legt die Ressourcenrichtlinie vor dem ersten Skript fest', () => {
  const root = join(__dirname,'..');
  const files = readdirSync(root).filter(name => name.endsWith('.html'));
  assert.ok(files.includes('index.html'));
  for (const file of files) {
    const html = readFileSync(join(root,file),'utf8');
    const header = html.split(/<script|<link|<\/head>/i)[0];
    const policy = header.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/i);
    assert.ok(policy,file);
    const directives = policy[1].split(';').map(item => item.trim());
    for (const rule of ["default-src 'self'", "script-src 'self'", "object-src 'none'",
      "base-uri 'none'", "form-action 'none'", "frame-src 'none'"]) {
      assert.ok(directives.includes(rule),file+' '+rule);
    }
    assert.doesNotMatch(policy[1],/unsafe-inline|unsafe-eval/);
    assert.doesNotMatch(html,/\sstyle\s*=|\son[a-z]+\s*=/i,file);
    assert.match(header,/<meta name="referrer" content="no-referrer">/i,file);
  }
});
