import test from 'node:test';
import assert from 'node:assert/strict';
import { esperarPDF, esperarConCancelacion, DocumentPreviewError } from '../src/utils/documentPreviewPolling.js';

test('waits through queued and processing responses, then returns the PDF unchanged', async () => {
  const pdf = new Blob(['%PDF-ready'], { type:'application/pdf' });
  const responses = [
    { status:202, data:new Blob([JSON.stringify({ status:'pending', retry_after:2, message:'Preparando documento…' })]) },
    { status:202, data:{ status:'processing', retry_after:1 } },
    { status:200, data:pdf },
  ];
  const first = [], waits = [], states = [];
  const result = await esperarPDF(async (initial) => { first.push(initial); return responses.shift(); }, {
    esperar:async (milliseconds) => waits.push(milliseconds), onStatus:(message) => states.push(message),
  });
  assert.equal(result, pdf);
  assert.deepEqual(first, [true, false, false]);
  assert.deepEqual(waits, [2000, 1000]);
  assert.equal(states.length, 2);
});

test('closing the modal cancels its wait and prevents any further requests', async () => {
  const controller = new AbortController();
  let calls = 0;
  const operation = esperarPDF(async () => {
    calls++;
    return { status:202, data:{ status:'pending' } };
  }, { signal:controller.signal, esperar:async (_, signal) => {
    controller.abort();
    await esperarConCancelacion(1000, signal);
  } });
  await assert.rejects(operation, { name:'AbortError' });
  assert.equal(calls, 1);
});

test('conversion errors stop polling and reach the retry UI', async () => {
  let calls = 0;
  await assert.rejects(esperarPDF(async () => { calls++; throw new Error('Conversor no disponible'); }), /Conversor no disponible/);
  assert.equal(calls, 1);
});

test('a stopped worker does not leave the UI polling forever', async () => {
  let clock = 0, calls = 0;
  await assert.rejects(esperarPDF(async () => {
    calls++;
    return { status:202, data:{ status:'pending', retry_after:2 } };
  }, { now:() => clock, maxWaitMs:3000, esperar:async (ms) => { clock += ms; } }), DocumentPreviewError);
  assert.equal(calls, 2);
  assert.equal(clock, 3000);
});

test('an already prepared PDF never schedules another poll', async () => {
  let waits = 0;
  const pdf = new Blob(['%PDF-ready']);
  assert.equal(await esperarPDF(async () => ({ status:200, data:pdf }), { esperar:async () => waits++ }), pdf);
  assert.equal(waits, 0);
});
