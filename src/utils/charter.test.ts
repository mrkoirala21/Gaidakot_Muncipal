import test from 'node:test';
import assert from 'node:assert/strict';
import rawData from '../data/badapatraData.json';
import type { BadapatraData } from '../types/badapatra';
import {
  filterServices,
  getNextDepartmentId,
  mergeStoredData,
  parseHashToDepartment,
  validateServiceItem,
} from './charter';

const defaultData = rawData as BadapatraData;

test('parseHashToDepartment resolves valid hashes and falls back safely', () => {
  assert.equal(parseHashToDepartment('#lab'), 'lab');
  assert.equal(parseHashToDepartment('#/XRAY'), 'xray');
  assert.equal(parseHashToDepartment('#usg'), 'usg');
  assert.equal(parseHashToDepartment('#unknown'), 'opd');
  assert.equal(parseHashToDepartment(''), 'opd');
});

test('getNextDepartmentId wraps around forward and backward', () => {
  assert.equal(getNextDepartmentId('opd', undefined, 1), 'lab');
  assert.equal(getNextDepartmentId('usg', undefined, 1), 'opd');
  assert.equal(getNextDepartmentId('opd', undefined, -1), 'usg');
  assert.equal(getNextDepartmentId('lab', undefined, -1), 'opd');
});

test('filterServices scopes by department when search is empty and searches across all when query is provided', () => {
  const opdOnly = filterServices(defaultData.departments, 'opd', '', false);
  assert.equal(opdOnly.length, defaultData.departments[0].services.length);
  assert.ok(opdOnly.every((r) => r.departmentId === 'opd'));

  const thyroidResults = filterServices(defaultData.departments, 'opd', 'Thyroid', false);
  assert.ok(thyroidResults.length >= 2);
  assert.ok(thyroidResults.some((r) => r.departmentId === 'lab'));
  assert.ok(thyroidResults.some((r) => r.departmentId === 'usg'));

  const nepaliQuery = filterServices(defaultData.departments, 'opd', 'पिसाब', false);
  assert.ok(nepaliQuery.some((r) => r.service.id === 'lab-urine'));
});

test('mergeStoredData restores valid overrides and ignores corrupt JSON', () => {
  assert.deepEqual(mergeStoredData(defaultData, '{invalid'), defaultData);
  assert.deepEqual(mergeStoredData(defaultData, null), defaultData);

  const modified = structuredClone(defaultData);
  modified.departments[1].services[0].room.en = 'Room 209 (Updated)';
  const merged = mergeStoredData(defaultData, JSON.stringify(modified));
  assert.equal(merged.departments[1].services[0].room.en, 'Room 209 (Updated)');
});

test('validateServiceItem flags missing required fields', () => {
  const validItem = defaultData.departments[0].services[0];
  assert.equal(validateServiceItem(validItem).valid, true);

  const invalidItem = {
    ...validItem,
    name: { ne: '', en: '' },
    room: { ne: '   ', en: '' },
    turnaroundTime: { ne: '', en: '  ' },
  };
  const result = validateServiceItem(invalidItem);
  assert.equal(result.valid, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.room);
  assert.ok(result.errors.turnaroundTime);
});
