import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import postcss from 'postcss';

async function styles(directory = 'src') {
  const entries = await readdir(directory, { withFileTypes:true });
  const nested = await Promise.all(entries.map(entry => entry.isDirectory() ? styles(join(directory,entry.name)) : entry.name.endsWith('.css') ? [join(directory,entry.name)] : []));
  return nested.flat();
}

test('modal animations stay isolated when several modules have been opened', async () => {
  const definitions = new Map();
  for (const file of await styles()) {
    const source = await readFile(file,'utf8');
    if (!source.includes('data-ui-component')) continue;
    postcss.parse(source).walkAtRules(/keyframes$/, rule => {
      const previous = definitions.get(rule.params);
      assert.ok(!previous || previous === file, `${rule.params} is shared by ${previous} and ${file}`);
      definitions.set(rule.params,file);
    });
  }
});

test('dark theme selectors remain reachable for dialogs portaled to body', async () => {
  for (const file of await styles()) {
    const source = await readFile(file,'utf8');
    if (!source.includes('data-ui-component')) continue;
    postcss.parse(source).walkRules(rule => {
      assert.doesNotMatch(rule.selector, /:where\(\[data-ui-component=[^)]+\)\s+(?:body\.)?modo-oscuro\b/, file);
      assert.doesNotMatch(rule.selector, /:where\(\[data-ui-component=[^)]+\)\s+\.modo-oscuro\b/, file);
    });
  }
});

test('service page and client lead actions are styled before a lazy dialog opens', async () => {
  const page = await readFile('src/pages/Ventas/Servicios/ServiciosCliente.css','utf8');
  assert.doesNotMatch(page,/data-ui-component/);
  const clients = await readFile('src/pages/Ventas/Clientes/TablaClientes.css','utf8');
  const rules = [];
  postcss.parse(clients).walkRules(rule => {
    if (rule.selector.includes('.clientes-servicios-lead')) rules.push(rule);
  });
  assert.ok(rules.some(rule => rule.nodes.some(node => node.prop === 'display' && node.value === 'flex')));
  assert.ok(rules.every(rule => !rule.selector.includes('data-ui-component')));
});
