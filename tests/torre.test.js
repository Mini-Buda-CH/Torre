import test from 'node:test';
import assert from 'node:assert/strict';

import { crearTorre, cima, permitidas, puedeSacar, sacar, fichasEn, PISOS } from '../src/torre/torre.js';

test('la torre empieza con 18 pisos llenos', () => {
  const torre = crearTorre();

  assert.equal(torre.length, PISOS);
  assert.ok(torre.every((piso) => fichasEn(piso) === 3));
  assert.equal(cima(torre), 17);
});

test('solo se saca desde el segundo piso hasta tres abajo de la cima', () => {
  const torre = crearTorre();
  const pisos = new Set(permitidas(torre).map((ficha) => ficha.piso));

  assert.equal(Math.min(...pisos), 1);
  assert.equal(Math.max(...pisos), 14);
  assert.equal(puedeSacar(torre, 0, 1), false);
  assert.equal(puedeSacar(torre, 15, 1), false);
  assert.equal(puedeSacar(torre, 14, 1), true);
});

test('la ficha sacada sube a la cima y abre piso nuevo', () => {
  let torre = crearTorre();

  torre = sacar(torre, 5, 1);

  assert.equal(torre.length, 19);
  assert.deepEqual(torre[5], [true, false, true]);
  assert.deepEqual(torre[18], [true, false, false]);

  // Con la cima incompleta, la zona permitida ya creció
  assert.equal(puedeSacar(torre, 15, 0), true);
  assert.equal(puedeSacar(torre, 16, 0), false);

  torre = sacar(torre, 6, 0);
  torre = sacar(torre, 7, 2);

  assert.equal(torre.length, 19);
  assert.deepEqual(torre[18], [true, true, true]);
});

test('cada piso conserva al menos una ficha', () => {
  let torre = crearTorre();

  torre = sacar(torre, 3, 0);
  torre = sacar(torre, 3, 1);

  assert.equal(fichasEn(torre[3]), 1);
  assert.equal(puedeSacar(torre, 3, 2), false);
  assert.ok(permitidas(torre).every((ficha) => ficha.piso !== 3));
});

test('sacar una ficha no permitida no cambia la torre', () => {
  const torre = crearTorre();

  assert.equal(sacar(torre, 0, 0), torre);
});

test('se acaban las fichas válidas', () => {
  let torre = crearTorre(5);

  torre = sacar(torre, 1, 0);
  torre = sacar(torre, 1, 1);
  torre = sacar(torre, 2, 0);

  // Cima en el piso 5 completo: solo quedan dos fichas del piso 2
  assert.equal(torre.length, 6);
  assert.deepEqual(permitidas(torre), [{ piso: 2, pos: 1 }, { piso: 2, pos: 2 }]);

  assert.deepEqual(permitidas(crearTorre(4)), []);
});
