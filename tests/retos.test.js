import test from 'node:test';
import assert from 'node:assert/strict';

import { sortearReto, resolver, respuestaValida, TIPOS } from '../src/retos/retos.js';

// Azar fijo que devuelve los valores en orden
function fijo(...valores) {
  let i = 0;

  return () => valores[i++ % valores.length];
}

test('la multiplicación usa 5 a 9 por 11 a 19', () => {
  for (let i = 0; i < 300; i++) {
    const reto = sortearReto(fijo(0, Math.random(), Math.random()));

    assert.equal(reto.tipo, 'multiplicacion');
    assert.ok(reto.a >= 5 && reto.a <= 9);
    assert.ok(reto.b >= 11 && reto.b <= 19);
  }

  const menor = sortearReto(fijo(0, 0, 0));
  const mayor = sortearReto(fijo(0, 0.9999, 0.9999));

  assert.deepEqual([menor.a, menor.b], [5, 11]);
  assert.deepEqual([mayor.a, mayor.b], [9, 19]);
});

test('se sortean los tres tipos', () => {
  const vistos = new Set();

  for (let i = 0; i < 200; i++) {
    vistos.add(sortearReto().tipo);
  }

  assert.deepEqual([...vistos].sort(), [...TIPOS].sort());
});

test('multiplicación correcta e incorrecta', () => {
  const reto = { tipo: 'multiplicacion', a: 7, b: 13 };

  assert.equal(resolver(reto, '91').acierto, true);
  assert.equal(resolver(reto, 90).acierto, false);
  assert.equal(resolver(reto, null).acierto, false);
  assert.equal(resolver(reto, 90).correcta, 91);
});

test('volado se lanza después de apostar', () => {
  const reto = { tipo: 'volado' };

  assert.deepEqual(resolver(reto, 'cara', fijo(0.1)), { acierto: true, lado: 'cara' });
  assert.deepEqual(resolver(reto, 'cara', fijo(0.9)), { acierto: false, lado: 'cruz' });
});

test('dados suman dos caras', () => {
  const reto = { tipo: 'dados' };
  const par = resolver(reto, 'par', fijo(0, 0.4));
  const impar = resolver(reto, 'par', fijo(0, 0));

  assert.deepEqual(par.dados, [1, 3]);
  assert.equal(par.acierto, true);
  assert.deepEqual(impar.dados, [1, 1]);
  assert.equal(impar.acierto, true);
  assert.equal(resolver(reto, 'impar', fijo(0, 0)).acierto, false);
  assert.equal(resolver(reto, 'impar', fijo(0, 0.4)).paridad, 'par');
});

test('respuestas válidas por tipo', () => {
  assert.equal(respuestaValida({ tipo: 'volado' }, 'cara'), true);
  assert.equal(respuestaValida({ tipo: 'volado' }, 'par'), false);
  assert.equal(respuestaValida({ tipo: 'dados' }, 'impar'), true);
  assert.equal(respuestaValida({ tipo: 'multiplicacion' }, '120'), true);
  assert.equal(respuestaValida({ tipo: 'multiplicacion' }, 'abc'), false);
  assert.equal(respuestaValida({ tipo: 'multiplicacion' }, '-4'), false);
});
