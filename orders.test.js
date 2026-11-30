import test from 'node:test';import assert from 'node:assert/strict';import {validate} from './api/orders.js';
const sample={name:'Demo',phone:'9999999999',pincode:'400057',address:'Demo address',items:{'qqt-chr-7011':2},total:1};
test('server calculates price',()=>assert.equal(validate(sample).total,11000));
test('invalid quantities rejected',()=>assert.throws(()=>validate({...sample,items:{'qqt-chr-7011':-1}})));
test('unknown product rejected',()=>assert.throws(()=>validate({...sample,items:{fake:1}})));
